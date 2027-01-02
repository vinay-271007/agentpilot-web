import type {
  AgentRecord,
  ApprovalItem,
  AuditLogEntry,
  EventType,
  ExecutionStatus,
  ExecutionTrace,
  PolicyViolation,
  RiskLevel,
  TraceStep,
} from '../types';
import type {
  AgentRunRow,
  ApprovalRow,
  AuditLogRow,
  EventRow,
  PolicyViolationRow,
} from '../types/database';
import { redactString, sanitizeMetadata } from './redaction';
import { supabase } from './supabase';

export interface OtelAgentEventInput {
  id: string;
  run_id: string;
  agent_id: string;
  step_number: number;
  event_type: EventType;
  title: string;
  detail: string;
  status: ExecutionStatus;
  tool_name?: string | null;
  latency_ms: number;
  risk_level: RiskLevel;
  policy_result?: 'allow' | 'block' | 'escalate' | 'flag' | null;
  tokens?: number | null;
  error_message?: string | null;
  input_metadata?: Record<string, unknown>;
  output_metadata?: Record<string, unknown>;
  is_simulated: boolean;
  timestamp: string;
}

export interface AgentRunIngestInput {
  id: string;
  agent_id: string;
  agent_name: string;
  action_summary: string;
  trigger_source: string;
  status: ExecutionStatus;
  risk_level: RiskLevel;
  policy_decision: string;
  estimated_cost_usd: number;
  total_latency_ms: number;
  permitted_output: string;
  is_simulated: boolean;
  started_at: string;
  completed_at: string | null;
}

export interface IngestOptions {
  pendingApproval?: ApprovalItem | null;
  violation?: PolicyViolation | null;
}

export interface IngestResult {
  trace: ExecutionTrace;
  auditLog: AuditLogEntry;
  approval: ApprovalItem | null;
  violation: PolicyViolation | null;
  updatedAgent: AgentRecord | null;
}

export function eventTypeToStepType(eventType: EventType): TraceStep['type'] {
  switch (eventType) {
    case 'agent_start':
      return 'prompt';
    case 'model_call':
      return 'model_call';
    case 'tool_request':
      return 'tool_call';
    case 'policy_check':
      return 'policy_check';
    case 'approval_gate':
      return 'approval_gate';
    case 'completion':
    case 'error':
      return 'output';
  }
}

export function flattenMetadataForDisplay(
  input: Record<string, unknown> | undefined,
  output: Record<string, unknown> | undefined
): Record<string, string> {
  const display: Record<string, string> = {};
  const append = (prefix: string, obj?: Record<string, unknown>) => {
    if (!obj) return;
    for (const [k, v] of Object.entries(obj)) {
      if (v === undefined || v === null) continue;
      const key = prefix ? `${prefix}.${k}` : k;
      display[key] = typeof v === 'object' ? JSON.stringify(v) : String(v);
    }
  };
  append('in', input);
  append('out', output);
  return display;
}

function formatClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function formatTimestampLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function sanitizeEventForIngestion(
  workspaceId: string,
  event: OtelAgentEventInput
): Omit<EventRow, 'created_at'> {
  return {
    id: event.id,
    workspace_id: workspaceId,
    run_id: event.run_id,
    agent_id: event.agent_id,
    step_number: event.step_number,
    event_type: event.event_type,
    title: redactString(event.title),
    detail: redactString(event.detail),
    status: event.status,
    tool_name: event.tool_name ? redactString(event.tool_name) : null,
    latency_ms: Math.max(0, Math.round(event.latency_ms)),
    risk_level: event.risk_level,
    policy_result: event.policy_result ?? null,
    tokens: typeof event.tokens === 'number' ? Math.max(0, Math.round(event.tokens)) : null,
    error_message: event.error_message ? redactString(event.error_message) : null,
    input_metadata: sanitizeMetadata(event.input_metadata),
    output_metadata: sanitizeMetadata(event.output_metadata),
    is_simulated: Boolean(event.is_simulated),
    timestamp: event.timestamp,
  };
}

export function mapRunAndEventsToTrace(
  run: AgentRunRow,
  events: EventRow[]
): ExecutionTrace {
  const sorted = [...events].sort((a, b) => a.step_number - b.step_number);
  const steps: TraceStep[] = sorted.map((ev) => ({
    id: ev.id,
    stepNumber: ev.step_number,
    type: eventTypeToStepType(ev.event_type),
    eventType: ev.event_type,
    title: ev.title,
    detail: ev.detail,
    toolName: ev.tool_name ?? undefined,
    status: ev.status,
    latencyMs: ev.latency_ms,
    timestamp: formatClock(ev.timestamp),
    risk: ev.risk_level,
    decision: ev.policy_result ?? undefined,
    tokens: ev.tokens ?? undefined,
    error: ev.error_message ?? undefined,
    isSimulated: ev.is_simulated,
    metadata: flattenMetadataForDisplay(ev.input_metadata, ev.output_metadata),
  }));

  return {
    id: run.id,
    agentId: run.agent_id,
    agentName: run.agent_name,
    actionSummary: run.action_summary,
    triggerSource: run.trigger_source,
    timestamp: formatTimestampLabel(run.started_at),
    startedAtIso: run.started_at,
    totalLatencyMs: run.total_latency_ms,
    status: run.status,
    riskLevel: run.risk_level,
    policyDecision: run.policy_decision,
    estimatedCostUsd: Number(run.estimated_cost_usd),
    permittedOutput: run.permitted_output,
    isSimulated: run.is_simulated,
    steps,
  };
}

export async function ingestExecutionToSupabase(
  workspaceId: string,
  runInput: AgentRunIngestInput,
  eventInputs: OtelAgentEventInput[],
  currentAgent: AgentRecord | null,
  options: IngestOptions = {}
): Promise<IngestResult> {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  const sanitizedRun: Omit<AgentRunRow, 'created_at'> = {
    id: runInput.id,
    workspace_id: workspaceId,
    agent_id: runInput.agent_id,
    agent_name: redactString(runInput.agent_name),
    action_summary: redactString(runInput.action_summary),
    trigger_source: redactString(runInput.trigger_source),
    status: runInput.status,
    risk_level: runInput.risk_level,
    policy_decision: redactString(runInput.policy_decision),
    estimated_cost_usd: Number(runInput.estimated_cost_usd.toFixed(4)),
    total_latency_ms: Math.max(0, Math.round(runInput.total_latency_ms)),
    permitted_output: redactString(runInput.permitted_output),
    is_simulated: Boolean(runInput.is_simulated),
    started_at: runInput.started_at,
    completed_at: runInput.completed_at,
  };

  const sanitizedEvents = eventInputs.map((ev) =>
    sanitizeEventForIngestion(workspaceId, ev)
  );

  // 1. Insert agent_run row
  const { error: runErr } = await supabase.from('agent_runs').insert(sanitizedRun);
  if (runErr) {
    throw new Error(
      'Unable to persist execution run. Make sure supabase/phase3_patch.sql and supabase/phase4_patch.sql have been run.',
      { cause: runErr }
    );
  }

  // 2. Insert structured step-by-step events
  const { error: eventsErr } = await supabase.from('events').insert(sanitizedEvents);
  if (eventsErr) {
    throw new Error('Unable to persist execution events to Supabase.', { cause: eventsErr });
  }

  // 3. Insert pending approval if deterministic guardrail returned require_approval
  let persistedApproval: ApprovalItem | null = null;
  if (options.pendingApproval) {
    const a = options.pendingApproval;
    const approvalPayload: Omit<ApprovalRow, 'created_at' | 'updated_at'> = {
      id: a.id,
      workspace_id: workspaceId,
      agent_id: a.agentId,
      agent_name: redactString(a.agentName),
      environment: a.environment,
      requested_action: redactString(a.requestedAction),
      target_resource: redactString(a.targetResource),
      risk_level: a.riskLevel,
      reason: redactString(a.reason),
      triggered_rule: redactString(a.triggeredRule),
      requested_at: a.requestedAt,
      payload_summary: redactString(a.payloadSummary),
      status: 'pending',
      run_id: a.runId ?? sanitizedRun.id,
      event_id: a.eventId ?? null,
      policy_id: a.policyId ?? null,
      tool_name: a.toolName ? redactString(a.toolName) : null,
      reviewer: null,
      reviewer_avatar: null,
      reviewed_at: null,
      review_note: null,
      reviewer_id: null,
      reviewer_note: null,
      decided_at: null,
      is_simulated: Boolean(a.isSimulated ?? sanitizedRun.is_simulated),
    };
    const { error: aprErr } = await supabase.from('approvals').insert(approvalPayload);
    if (aprErr) {
      throw new Error(
        'Unable to create pending approval row. Ensure supabase/phase4_patch.sql has been run.',
        { cause: aprErr }
      );
    }
    persistedApproval = a;
  }

  // 4. Insert policy_violations row if blocked or escalated
  let persistedViolation: PolicyViolation | null = null;
  if (options.violation) {
    const v = options.violation;
    const vioPayload: Omit<PolicyViolationRow, 'created_at'> = {
      id: v.id,
      workspace_id: workspaceId,
      agent_id: sanitizedRun.agent_id,
      agent_name: redactString(v.agentName),
      run_id: v.runId ?? sanitizedRun.id,
      event_id: options.pendingApproval?.eventId ?? null,
      policy_id: v.policyId ?? null,
      policy_name: redactString(v.policyName),
      tool_name: redactString(v.toolName || 'unknown'),
      attempted_action: redactString(v.attemptedAction),
      risk_level: v.riskLevel,
      effect: v.outcome === 'Blocked' ? 'block' : 'require_approval',
      outcome: v.outcome,
      reason: redactString(v.reason || ''),
      is_simulated: Boolean(v.isSimulated ?? sanitizedRun.is_simulated),
    };
    const { error: vioErr } = await supabase.from('policy_violations').insert(vioPayload);
    if (vioErr) {
      throw new Error(
        'Unable to persist policy violation row. Ensure supabase/phase4_patch.sql has been run.',
        { cause: vioErr }
      );
    }
    persistedViolation = v;
  }

  // 5. Append immutable audit log record
  const auditId = `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const auditCategory: AuditLogEntry['category'] =
    sanitizedRun.status === 'blocked'
      ? 'Incident'
      : sanitizedRun.status === 'awaiting_approval'
        ? 'Approval'
        : 'Execution';
  const simPrefix = sanitizedRun.is_simulated ? '[Simulated] ' : '';
  const auditPayload: Omit<AuditLogRow, 'created_at'> = {
    id: auditId,
    workspace_id: workspaceId,
    timestamp_label: formatTimestampLabel(sanitizedRun.completed_at ?? sanitizedRun.started_at),
    category: auditCategory,
    actor: sanitizedRun.agent_name,
    actor_type: 'Agent',
    action: `${simPrefix}${sanitizedRun.action_summary} (${sanitizedRun.id})`,
    target:
      sanitizedEvents.find((e) => e.tool_name && e.tool_name !== 'guardrail.engine')?.tool_name ??
      (sanitizedRun.is_simulated ? 'simulated_pipeline' : 'workspace'),
    risk_level: sanitizedRun.risk_level,
    outcome: sanitizedRun.is_simulated
      ? `Simulated · ${sanitizedRun.status.replace('_', ' ')}`
      : sanitizedRun.policy_decision,
    is_simulated: sanitizedRun.is_simulated,
  };

  const { error: auditErr } = await supabase.from('audit_logs').insert(auditPayload);
  if (auditErr) {
    throw new Error('Unable to append audit log entry in Supabase.', { cause: auditErr });
  }

  // 6. Update aggregate agent counters in Supabase
  let updatedAgent: AgentRecord | null = null;
  if (currentAgent) {
    const nextTotal = currentAgent.totalExecutions + 1;
    const isSuccess = sanitizedRun.status === 'succeeded';
    const prevSuccesses = Math.round(
      (currentAgent.successRate / 100) * currentAgent.totalExecutions
    );
    const nextSuccessRate = Number(
      (((prevSuccesses + (isSuccess ? 1 : 0)) / nextTotal) * 100).toFixed(2)
    );
    const nextBlocked =
      currentAgent.blockedCount + (sanitizedRun.status === 'blocked' ? 1 : 0);
    const nextAvgLatency = Math.round(
      (currentAgent.avgLatencyMs * currentAgent.totalExecutions + sanitizedRun.total_latency_ms) /
        nextTotal
    );
    const nextLastExec = `${formatTimestampLabel(sanitizedRun.started_at)}${
      sanitizedRun.is_simulated ? ' (sim)' : ''
    }`;
    const nextHealth = Math.max(
      40,
      Math.min(100, Math.round(nextSuccessRate - (sanitizedRun.status === 'blocked' ? 4 : 0)))
    );

    const { error: agentErr } = await supabase
      .from('agents')
      .update({
        total_executions: nextTotal,
        success_rate: nextSuccessRate,
        blocked_count: nextBlocked,
        avg_latency_ms: nextAvgLatency,
        last_execution: nextLastExec,
        health_score: nextHealth,
      })
      .eq('workspace_id', workspaceId)
      .eq('id', currentAgent.id);

    if (!agentErr) {
      updatedAgent = {
        ...currentAgent,
        totalExecutions: nextTotal,
        successRate: nextSuccessRate,
        blockedCount: nextBlocked,
        avgLatencyMs: nextAvgLatency,
        lastExecution: nextLastExec,
        healthScore: nextHealth,
      };
    }
  }

  return {
    trace: mapRunAndEventsToTrace(sanitizedRun, sanitizedEvents),
    auditLog: {
      id: auditPayload.id,
      timestamp: auditPayload.timestamp_label,
      createdAtIso: sanitizedRun.started_at,
      category: auditPayload.category,
      actor: auditPayload.actor,
      actorType: auditPayload.actor_type,
      action: auditPayload.action,
      target: auditPayload.target,
      riskLevel: auditPayload.risk_level,
      outcome: auditPayload.outcome,
      isSimulated: auditPayload.is_simulated,
    },
    approval: persistedApproval,
    violation: persistedViolation,
    updatedAgent,
  };
}

export interface ResolveApprovalResult {
  decidedAtIso: string;
  reviewedLabel: string;
  runStatus: ExecutionStatus;
  appendedStep: TraceStep | null;
  auditLog: AuditLogEntry;
}

/**
 * Persists a human approval/rejection decision into Supabase:
 * 1) updates approvals row with reviewer attribution & decided_at
 * 2) appends a decision event on the linked agent_run
 * 3) appends an immutable audit_log entry
 * 4) updates agent_runs.status ('succeeded' or 'blocked')
 */
export async function resolveApprovalDecisionInSupabase(
  workspaceId: string,
  approval: ApprovalItem,
  decision: 'approved' | 'rejected',
  reviewerId: string | null,
  reviewerName: string,
  reviewerAvatar: string,
  reviewerNote: string,
  currentStepCount: number
): Promise<ResolveApprovalResult> {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  const decidedAtIso = new Date().toISOString();
  const reviewedLabel = formatTimestampLabel(decidedAtIso);
  const safeNote = redactString(
    reviewerNote.trim() ||
      (decision === 'approved'
        ? 'Approved via Human Approval Center (simulated gate).'
        : 'Rejected via Human Approval Center (simulated gate).')
  );
  const runStatus: ExecutionStatus = decision === 'approved' ? 'succeeded' : 'blocked';

  // 1. Update approvals row
  const { error: aprErr } = await supabase
    .from('approvals')
    .update({
      status: decision,
      reviewer_id: reviewerId,
      reviewer: reviewerName,
      reviewer_avatar: reviewerAvatar,
      reviewed_at: reviewedLabel,
      review_note: safeNote,
      reviewer_note: safeNote,
      decided_at: decidedAtIso,
    })
    .eq('workspace_id', workspaceId)
    .eq('id', approval.id);

  if (aprErr) {
    throw new Error('Could not save approval decision in Supabase.', { cause: aprErr });
  }

  // 2. Append decision event & update linked agent_run (if present)
  let appendedStep: TraceStep | null = null;
  if (approval.runId) {
    const decisionEventId = `${approval.runId}-dec-${Date.now().toString(36)}`;
    const stepNum = Math.max(1, currentStepCount + 1);
    const evPayload = sanitizeEventForIngestion(workspaceId, {
      id: decisionEventId,
      run_id: approval.runId,
      agent_id: approval.agentId,
      step_number: stepNum,
      event_type: decision === 'approved' ? 'completion' : 'error',
      title:
        decision === 'approved'
          ? `Approved by ${reviewerName} — simulated run resumed`
          : `Rejected by ${reviewerName} — simulated run halted`,
      detail: safeNote,
      status: runStatus,
      tool_name: approval.toolName ?? null,
      latency_ms: 0,
      risk_level: approval.riskLevel,
      policy_result: decision === 'approved' ? 'allow' : 'block',
      error_message:
        decision === 'rejected' ? `REJECTED_BY_REVIEWER: ${safeNote}` : null,
      input_metadata: {
        approval_id: approval.id,
        reviewer: reviewerName,
      },
      output_metadata: {
        decision,
        side_effects: 'none_simulated',
      },
      is_simulated: Boolean(approval.isSimulated),
      timestamp: decidedAtIso,
    });

    const { error: evErr } = await supabase.from('events').insert(evPayload);
    if (evErr) {
      throw new Error('Could not append approval decision event.', { cause: evErr });
    }

    const { error: runErr } = await supabase
      .from('agent_runs')
      .update({
        status: runStatus,
        policy_decision:
          decision === 'approved'
            ? `Approved by ${reviewerName}: ${safeNote}`
            : `Rejected by ${reviewerName}: ${safeNote}`,
        permitted_output:
          decision === 'approved'
            ? 'Human reviewer approved simulated execution (no external side effects performed).'
            : 'Human reviewer rejected simulated request; execution remains halted.',
        completed_at: decidedAtIso,
      })
      .eq('workspace_id', workspaceId)
      .eq('id', approval.runId);

    if (runErr) {
      throw new Error('Could not update linked run status in Supabase.', { cause: runErr });
    }

    appendedStep = {
      id: evPayload.id,
      stepNumber: evPayload.step_number,
      type: eventTypeToStepType(evPayload.event_type),
      eventType: evPayload.event_type,
      title: evPayload.title,
      detail: evPayload.detail,
      toolName: evPayload.tool_name ?? undefined,
      status: evPayload.status,
      latencyMs: 0,
      timestamp: formatClock(evPayload.timestamp),
      risk: evPayload.risk_level,
      decision: evPayload.policy_result ?? undefined,
      error: evPayload.error_message ?? undefined,
      isSimulated: evPayload.is_simulated,
      metadata: flattenMetadataForDisplay(evPayload.input_metadata, evPayload.output_metadata),
    };
  }

  // 3. Append immutable audit log entry
  const auditId = `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const auditPayload: Omit<AuditLogRow, 'created_at'> = {
    id: auditId,
    workspace_id: workspaceId,
    timestamp_label: reviewedLabel,
    category: decision === 'approved' ? 'Approval' : 'Rejected Action',
    actor: reviewerName,
    actor_type: 'User',
    action: `${decision === 'approved' ? 'Approved' : 'Rejected'} ${approval.id} — ${approval.requestedAction}`,
    target: approval.toolName ?? approval.agentName,
    risk_level: approval.riskLevel,
    outcome: `${decision === 'approved' ? 'Approved' : 'Rejected'} (saved)`,
    is_simulated: Boolean(approval.isSimulated),
  };

  const { error: audErr } = await supabase.from('audit_logs').insert(auditPayload);
  if (audErr) {
    throw new Error('Could not append approval audit log entry.', { cause: audErr });
  }

  return {
    decidedAtIso,
    reviewedLabel,
    runStatus,
    appendedStep,
    auditLog: {
      id: auditPayload.id,
      timestamp: auditPayload.timestamp_label,
      createdAtIso: decidedAtIso,
      category: auditPayload.category,
      actor: auditPayload.actor,
      actorType: auditPayload.actor_type,
      action: auditPayload.action,
      target: auditPayload.target,
      riskLevel: auditPayload.risk_level,
      outcome: auditPayload.outcome,
      isSimulated: auditPayload.is_simulated,
    },
  };
}
