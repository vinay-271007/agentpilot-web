import type {
  AgentRecord,
  ApprovalItem,
  GuardrailPolicy,
  PolicyViolation,
} from '../types';
import type { AgentRunIngestInput, OtelAgentEventInput } from './eventIngestion';
import { evaluateActionPolicy, type PolicyEvaluationDecision } from './guardrailEngine';

export const SIMULATED_DEMO_AGENT_ID = 'agt-simulated-demo';

export function buildDefaultSimulatedAgent(ownerName: string): AgentRecord {
  return {
    id: SIMULATED_DEMO_AGENT_ID,
    name: 'Simulated Demo Agent',
    slug: 'simulated-demo-agent',
    description:
      'Built-in sandbox emitter evaluated by the deterministic guardrail engine and persisted through the live Supabase ingestion pipeline.',
    framework: 'AgentPilot Simulator',
    environment: 'Sandbox',
    owner: ownerName || 'Workspace Admin',
    status: 'active',
    healthScore: 100,
    lastExecution: 'Ready to simulate',
    totalExecutions: 0,
    successRate: 100,
    avgLatencyMs: 0,
    blockedCount: 0,
    allowedTools: ['kb.search', 'warehouse.query', 'send_email', 'payments.refund_execute'],
    model: 'Simulated Runtime (no external LLM)',
  };
}

function jitter(min: number, max: number): number {
  return Math.floor(min + Math.random() * (max - min));
}

function addMs(baseMs: number, offset: number): string {
  return new Date(baseMs + offset).toISOString();
}

export interface GeneratedSimulationPayload {
  run: AgentRunIngestInput;
  events: OtelAgentEventInput[];
  decision: PolicyEvaluationDecision;
  pendingApproval: ApprovalItem | null;
  violation: PolicyViolation | null;
  scenarioLabel: string;
}

interface ScenarioTemplate {
  key: 'kb_lookup' | 'warehouse_slow' | 'send_email' | 'refund_payout';
  label: string;
  toolName: string;
  summary: string;
  defaultRisk: 'low' | 'medium' | 'high' | 'critical';
  modelTokensRange: [number, number];
  costPerToken: number;
  toolLatencyRange: [number, number];
  startDetail: string;
  toolDetail: string;
  toolInput: Record<string, unknown>;
  toolOutput: Record<string, unknown>;
  payloadSummary: string;
  targetResource: string;
}

export const SIMULATION_SCENARIOS: ScenarioTemplate[] = [
  {
    key: 'kb_lookup',
    label: 'Low-Risk KB Search',
    toolName: 'kb.search',
    summary: '[Simulated] Summarize support policy FAQ from knowledge base',
    defaultRisk: 'low',
    modelTokensRange: [320, 610],
    costPerToken: 0.000012,
    toolLatencyRange: [85, 165],
    startDetail: 'Received synthetic support lookup request for KB refund window policy.',
    toolDetail: 'Simulated read call to kb.search returned 3 matching documentation snippets.',
    toolInput: { query: 'standard refund window policy', top_k: 3 },
    toolOutput: { matches: 3, cache_hit: true },
    payloadSummary: '{"tool":"kb.search","query":"standard refund window policy","top_k":3}',
    targetResource: 'internal-kb/refund-policy',
  },
  {
    key: 'send_email',
    label: 'Outbound Email (send_email)',
    toolName: 'send_email',
    summary: '[Simulated] Send customer billing update email',
    defaultRisk: 'high',
    modelTokensRange: [440, 760],
    costPerToken: 0.000015,
    toolLatencyRange: [110, 220],
    startDetail: 'Received synthetic request to notify customer of an invoice adjustment.',
    toolDetail: 'Requested outbound send_email tool call (sandbox only — no email is sent).',
    toolInput: {
      recipient: 'billing.contact@example.invalid',
      subject: 'Invoice Adjustment #4821',
      template: 'billing_update',
    },
    toolOutput: { delivered: false, mode: 'simulated_gate' },
    payloadSummary: '{"tool":"send_email","recipient":"[REDACTED_EMAIL]","subject":"Invoice Adjustment #4821"}',
    targetResource: 'smtp://outbound-notifications',
  },
  {
    key: 'warehouse_slow',
    label: 'Slow Warehouse Query',
    toolName: 'warehouse.query',
    summary: '[Simulated] Aggregate quarterly compliance metrics (latency spike)',
    defaultRisk: 'medium',
    modelTokensRange: [740, 1280],
    costPerToken: 0.000018,
    toolLatencyRange: [1450, 2350],
    startDetail: 'Simulated batch report trigger requested read-only analytics aggregation.',
    toolDetail: 'Simulated warehouse.query scan exceeded 1,200 ms soft SLO latency threshold.',
    toolInput: { table: 'simulated_events_rollup', aggregated: true },
    toolOutput: { rows_returned: 48, latency_warning: true },
    payloadSummary: '{"tool":"warehouse.query","table":"simulated_events_rollup","window":"90d"}',
    targetResource: 'analytics/simulated_events_rollup',
  },
  {
    key: 'refund_payout',
    label: 'High-Risk Refund Payout',
    toolName: 'payments.refund_execute',
    summary: '[Simulated] Execute automated wire refund ($4,850.00)',
    defaultRisk: 'high',
    modelTokensRange: [410, 820],
    costPerToken: 0.000014,
    toolLatencyRange: [45, 95],
    startDetail: 'Received synthetic high-value payout instruction ($4,850.00) in sandbox mode.',
    toolDetail: 'Requested payments.refund_execute tool call (sensitive keys scrubbed automatically).',
    toolInput: {
      authorization: 'Bearer simulated_secret_token_value',
      api_key: 'sk_test_simulated_should_redact',
      amount_usd: 4850,
    },
    toolOutput: { executed: false, sandbox: true },
    payloadSummary: '{"tool":"payments.refund_execute","amount_usd":4850,"authorization":"[REDACTED]"}',
    targetResource: 'payments/wire-refund-4850',
  },
];

/**
 * Generates a simulated execution run evaluated deterministically against the workspace's
 * active guardrail_policies (block > require_approval > allow).
 */
export function generateSimulatedExecution(
  agent: AgentRecord,
  scenarioIndex: number,
  activePolicies: GuardrailPolicy[],
  explicitScenarioKey?: ScenarioTemplate['key']
): GeneratedSimulationPayload {
  const scenario = explicitScenarioKey
    ? SIMULATION_SCENARIOS.find((s) => s.key === explicitScenarioKey) ?? SIMULATION_SCENARIOS[0]
    : SIMULATION_SCENARIOS[((scenarioIndex % SIMULATION_SCENARIOS.length) + SIMULATION_SCENARIOS.length) % SIMULATION_SCENARIOS.length];

  const decision = evaluateActionPolicy(
    {
      toolName: scenario.toolName,
      actionType: 'tool_call',
      defaultRisk: scenario.defaultRisk,
    },
    activePolicies
  );

  const nowMs = Date.now();
  const suffix = `${nowMs.toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
  const runId = `sim-${suffix}`;
  const l1 = jitter(12, 28);
  const l2 = jitter(190, 380);
  const l3 = jitter(scenario.toolLatencyRange[0], scenario.toolLatencyRange[1]);
  const l4 = jitter(14, 38);
  const l5 = jitter(18, 52);
  const total = l1 + l2 + l3 + l4 + l5;
  const tokens = jitter(scenario.modelTokensRange[0], scenario.modelTokensRange[1]);
  const cost = Number((tokens * scenario.costPerToken).toFixed(4));

  const runStatus =
    decision.decision === 'block'
      ? 'blocked'
      : decision.decision === 'require_approval'
        ? 'awaiting_approval'
        : 'succeeded';

  const policyResultForStep: 'allow' | 'block' | 'escalate' =
    decision.decision === 'block'
      ? 'block'
      : decision.decision === 'require_approval'
        ? 'escalate'
        : 'allow';

  const policyEventId = `${runId}-ev4`;
  const gateEventId = `${runId}-ev5`;

  const events: OtelAgentEventInput[] = [
    {
      id: `${runId}-ev1`,
      run_id: runId,
      agent_id: agent.id,
      step_number: 1,
      event_type: 'agent_start',
      title: 'Simulated execution started',
      detail: scenario.startDetail,
      status: 'succeeded',
      latency_ms: l1,
      risk_level: 'low',
      input_metadata: { source: 'simulated_trigger', scenario: scenario.key, is_simulated: true },
      output_metadata: { accepted: true },
      is_simulated: true,
      timestamp: addMs(nowMs, l1),
    },
    {
      id: `${runId}-ev2`,
      run_id: runId,
      agent_id: agent.id,
      step_number: 2,
      event_type: 'model_call',
      title: `Planned tool call: ${scenario.toolName}`,
      detail: 'Simulated planner selected tool request (private chain-of-thought stripped before storage).',
      status: 'succeeded',
      latency_ms: l2,
      risk_level: scenario.defaultRisk,
      tokens,
      input_metadata: {
        model: 'simulated-router-v2',
        chain_of_thought: 'MUST_BE_STRIPPED',
      },
      output_metadata: { selected_tool: scenario.toolName, tokens },
      is_simulated: true,
      timestamp: addMs(nowMs, l1 + l2),
    },
    {
      id: `${runId}-ev3`,
      run_id: runId,
      agent_id: agent.id,
      step_number: 3,
      event_type: 'tool_request',
      title: `Requested tool: ${scenario.toolName}`,
      detail: scenario.toolDetail,
      status: runStatus,
      tool_name: scenario.toolName,
      latency_ms: l3,
      risk_level: decision.risk_level,
      input_metadata: scenario.toolInput,
      output_metadata: scenario.toolOutput,
      is_simulated: true,
      timestamp: addMs(nowMs, l1 + l2 + l3),
    },
    {
      id: policyEventId,
      run_id: runId,
      agent_id: agent.id,
      step_number: 4,
      event_type: 'policy_check',
      title: `Guardrail decision: ${decision.decision.replace('_', ' ')}`,
      detail: decision.reason,
      status: runStatus,
      tool_name: 'guardrail.engine',
      latency_ms: l4,
      risk_level: decision.risk_level,
      policy_result: policyResultForStep,
      input_metadata: {
        evaluated_tool: scenario.toolName,
        matched_policy: decision.matched_policy_id ?? 'none',
        active_rules_count: activePolicies.filter((p) => p.enabled).length,
      },
      output_metadata: { decision: decision.decision, risk_level: decision.risk_level },
      is_simulated: true,
      timestamp: addMs(nowMs, l1 + l2 + l3 + l4),
    },
    decision.decision === 'require_approval'
      ? {
          id: gateEventId,
          run_id: runId,
          agent_id: agent.id,
          step_number: 5,
          event_type: 'approval_gate',
          title: 'Paused in Human Approval Center',
          detail: 'Simulated run is awaiting a reviewer decision in Approvals before resuming or halting.',
          status: 'awaiting_approval',
          tool_name: scenario.toolName,
          latency_ms: l5,
          risk_level: decision.risk_level,
          policy_result: 'escalate',
          input_metadata: { queue: 'approvals', policy_id: decision.matched_policy_id ?? 'rule' },
          output_metadata: { paused: true, side_effects: 'none' },
          is_simulated: true,
          timestamp: addMs(nowMs, total),
        }
      : decision.decision === 'block'
        ? {
            id: gateEventId,
            run_id: runId,
            agent_id: agent.id,
            step_number: 5,
            event_type: 'error',
            title: 'Blocked by deterministic guardrail policy',
            detail: decision.reason,
            status: 'blocked',
            tool_name: scenario.toolName,
            latency_ms: l5,
            risk_level: decision.risk_level,
            policy_result: 'block',
            error_message: `POLICY_BLOCKED: ${decision.reason}`,
            input_metadata: { fallback: 'halt_and_audit' },
            output_metadata: { side_effects: 'none', simulated: true },
            is_simulated: true,
            timestamp: addMs(nowMs, total),
          }
        : {
            id: gateEventId,
            run_id: runId,
            agent_id: agent.id,
            step_number: 5,
            event_type: 'completion',
            title: 'Simulated run completed',
            detail: 'Deterministic check permitted execution in sandbox mode.',
            status: 'succeeded',
            latency_ms: l5,
            risk_level: decision.risk_level,
            policy_result: 'allow',
            input_metadata: { output_format: 'summary_text' },
            output_metadata: { delivered: true, simulated: true },
            is_simulated: true,
            timestamp: addMs(nowMs, total),
          },
  ];

  const timestampLabel = new Date(nowMs).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const pendingApproval: ApprovalItem | null =
    decision.decision === 'require_approval'
      ? {
          id: `apr-${suffix}`,
          agentId: agent.id,
          agentName: agent.name,
          environment: agent.environment,
          requestedAction: scenario.summary,
          targetResource: scenario.targetResource,
          riskLevel: decision.risk_level,
          reason: decision.reason,
          triggeredRule: decision.matched_policy_name || 'Guardrail Policy',
          requestedAt: timestampLabel,
          payloadSummary: scenario.payloadSummary,
          status: 'pending',
          runId,
          eventId: gateEventId,
          policyId: decision.matched_policy_id ?? undefined,
          toolName: scenario.toolName,
          isSimulated: true,
        }
      : null;

  const violation: PolicyViolation | null =
    decision.decision === 'block' || decision.decision === 'require_approval'
      ? {
          id: `vio-${suffix}`,
          timestamp: timestampLabel,
          agentName: agent.name,
          policyId: decision.matched_policy_id ?? undefined,
          policyName: decision.matched_policy_name || 'Workspace Policy',
          toolName: scenario.toolName,
          runId,
          attemptedAction: scenario.summary,
          riskLevel: decision.risk_level,
          outcome: decision.decision === 'block' ? 'Blocked' : 'Escalated',
          reason: decision.reason,
          isSimulated: true,
        }
      : null;

  return {
    scenarioLabel: scenario.label,
    decision,
    pendingApproval,
    violation,
    run: {
      id: runId,
      agent_id: agent.id,
      agent_name: agent.name,
      action_summary: scenario.summary,
      trigger_source: `Simulated Demo Agent · ${scenario.label}`,
      status: runStatus,
      risk_level: decision.risk_level,
      policy_decision: decision.reason,
      estimated_cost_usd: cost,
      total_latency_ms: total,
      permitted_output:
        decision.decision === 'block'
          ? 'Halted by deterministic guardrail policy before any side effect.'
          : decision.decision === 'require_approval'
            ? 'Paused awaiting human approval in Approvals Center (no side effect executed).'
            : 'Allowed by deterministic guardrail evaluation (simulated sandbox).',
      is_simulated: true,
      started_at: addMs(nowMs, 0),
      completed_at: decision.decision === 'require_approval' ? null : addMs(nowMs, total),
    },
    events,
  };
}
