import type {
  AgentRecord,
  ApiKeyRecord,
  ApprovalItem,
  AuditLogEntry,
  DemoUser,
  EvaluationDataset,
  EvaluationRecord,
  ExecutionTrace,
  GuardrailPolicy,
  NotificationItem,
  PolicyViolation,
} from '../types';
import type {
  AgentRow,
  AgentRunRow,
  ApiKeyRow,
  ApprovalRow,
  AuditLogRow,
  EvaluationDatasetRow,
  EvaluationRow,
  EventRow,
  GuardrailPolicyRow,
  NotificationRow,
  PolicyViolationRow,
  ProfileRow,
  WorkspaceRow,
} from '../types/database';
import { mapRunAndEventsToTrace } from './eventIngestion';
import { effectToLegacyAction, inferPolicyEffect } from './guardrailEngine';
import { supabase } from './supabase';

export interface LoadedWorkspaceData {
  workspaceId: string;
  authUserId: string;
  user: DemoUser;
  agents: AgentRecord[];
  traces: ExecutionTrace[];
  approvals: ApprovalItem[];
  policies: GuardrailPolicy[];
  violations: PolicyViolation[];
  auditLogs: AuditLogEntry[];
  notifications: NotificationItem[];
  evaluations: EvaluationRecord[];
  evaluationDatasets: EvaluationDataset[];
  phase5Ready: boolean;
  apiKeys: ApiKeyRecord[];
  phase6Ready: boolean;
}

function mapAgentRow(row: AgentRow): AgentRecord {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    framework: row.framework,
    environment: row.environment,
    owner: row.owner,
    status: row.status,
    healthScore: row.health_score,
    lastExecution: row.last_execution,
    totalExecutions: row.total_executions,
    successRate: Number(row.success_rate),
    avgLatencyMs: row.avg_latency_ms,
    blockedCount: row.blocked_count,
    allowedTools: row.allowed_tools ?? [],
    model: row.model,
  };
}

function mapApprovalRow(row: ApprovalRow): ApprovalItem {
  return {
    id: row.id,
    agentId: row.agent_id,
    agentName: row.agent_name,
    environment: row.environment,
    requestedAction: row.requested_action,
    targetResource: row.target_resource,
    riskLevel: row.risk_level,
    reason: row.reason,
    triggeredRule: row.triggered_rule,
    requestedAt: row.requested_at,
    payloadSummary: row.payload_summary,
    status: row.status,
    runId: row.run_id ?? undefined,
    eventId: row.event_id ?? undefined,
    policyId: row.policy_id ?? undefined,
    toolName: row.tool_name ?? undefined,
    reviewerId: row.reviewer_id ?? undefined,
    reviewer: row.reviewer ?? undefined,
    reviewerAvatar: row.reviewer_avatar ?? undefined,
    reviewedAt: row.reviewed_at ?? undefined,
    decidedAt: row.decided_at ?? undefined,
    reviewNote: row.reviewer_note ?? row.review_note ?? undefined,
    isSimulated: Boolean(row.is_simulated),
  };
}

function mapPolicyRow(row: GuardrailPolicyRow): GuardrailPolicy {
  const effect =
    row.effect === 'block' || row.effect === 'require_approval' || row.effect === 'allow'
      ? row.effect
      : row.action === 'Block'
        ? 'block'
        : row.action === 'Require Approval'
          ? 'require_approval'
          : 'allow';
  const severity = row.risk_level ?? row.severity;
  const enabled = typeof row.is_enabled === 'boolean' ? row.is_enabled : row.enabled;

  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    action: row.action,
    severity,
    enabled,
    ruleExpression:
      row.rule_expression ||
      `effect=${effect} WHERE tool_name MATCHES "${row.tool_pattern || '*'}"`,
    triggersLast30d: row.triggers_last_30d,
    toolPattern: row.tool_pattern ?? '*',
    actionType: row.action_type ?? 'tool_call',
    effect,
  };
}

function mapViolationRow(row: PolicyViolationRow): PolicyViolation {
  return {
    id: row.id,
    timestamp: row.created_at
      ? new Date(row.created_at).toLocaleString([], {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : 'Just now',
    agentName: row.agent_name,
    policyId: row.policy_id ?? undefined,
    policyName: row.policy_name,
    toolName: row.tool_name,
    runId: row.run_id ?? undefined,
    attemptedAction: row.attempted_action,
    riskLevel: row.risk_level,
    outcome: row.outcome,
    reason: row.reason,
    isSimulated: row.is_simulated,
  };
}

function mapAuditRow(row: AuditLogRow): AuditLogEntry {
  return {
    id: row.id,
    timestamp: row.timestamp_label,
    createdAtIso: row.created_at,
    category: row.category,
    actor: row.actor,
    actorType: row.actor_type,
    action: row.action,
    target: row.target,
    riskLevel: row.risk_level,
    outcome: row.outcome,
    isSimulated: Boolean(row.is_simulated),
  };
}

function mapNotificationRow(row: NotificationRow): NotificationItem {
  return {
    id: row.id,
    title: row.title,
    detail: row.detail,
    time: row.time_label,
    read: row.read,
    route: row.route,
  };
}

function mapApiKeyRow(
  row: Omit<ApiKeyRow, 'key_hash'>
): ApiKeyRecord {
  const createdIso = row.created_at ?? new Date().toISOString();
  const createdDate = new Date(createdIso);
  const lastUsedDate = row.last_used_at ? new Date(row.last_used_at) : null;
  const revokedDate = row.revoked_at ? new Date(row.revoked_at) : null;
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    ownerId: row.owner_id,
    name: row.name,
    keyPrefix: row.key_prefix,
    scopes: Array.isArray(row.scopes) ? row.scopes : [],
    lastUsedAt:
      lastUsedDate && !Number.isNaN(lastUsedDate.getTime())
        ? lastUsedDate.toLocaleString()
        : null,
    revokedAt:
      revokedDate && !Number.isNaN(revokedDate.getTime())
        ? revokedDate.toLocaleString()
        : null,
    createdAt: Number.isNaN(createdDate.getTime())
      ? createdIso
      : createdDate.toLocaleDateString(),
    createdAtIso: createdIso,
  };
}

function mapEvaluationRow(row: EvaluationRow): EvaluationRecord {
  const createdIso = row.created_at || new Date().toISOString();
  return {
    id: row.id,
    agentId: row.agent_id,
    runId: row.run_id,
    modelUsed: row.model_used,
    summary: row.summary,
    failureExplanation: row.failure_explanation ?? null,
    qualityScore: Number(row.quality_score),
    scoreRationale: row.score_rationale || '',
    riskNotes: row.risk_notes || '',
    recommendations: Array.isArray(row.recommendations) ? row.recommendations : [],
    isSimulatedFallback: Boolean(row.is_simulated_fallback),
    fallbackReason: row.fallback_reason ?? null,
    createdAtIso: createdIso,
    createdAt: new Date(createdIso).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

function mapEvaluationDatasetRow(row: EvaluationDatasetRow): EvaluationDataset {
  const createdIso = row.created_at || new Date().toISOString();
  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    testCases: Array.isArray(row.test_cases) ? row.test_cases : [],
    createdAt: new Date(createdIso).toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
  };
}

export interface AuthUserMeta {
  email?: string;
  user_metadata?: Record<string, unknown>;
}

function logSupabaseError(
  context: string,
  error: { code?: string; message?: string; details?: string; hint?: string } | null | undefined
) {
  if (!error) return;
  console.error(`[AgentPilot Supabase] ${context}`, {
    code: error.code ?? 'unknown',
    message: error.message ?? 'Unknown error',
    details: error.details ?? null,
    hint: error.hint ?? null,
  });
}

function stringMeta(meta: Record<string, unknown> | undefined, key: string): string {
  const value = meta?.[key];
  return typeof value === 'string' ? value.trim() : '';
}

function isGeneratedPortraitAsset(url: string): boolean {
  return url.includes('/src/assets/images/avatar_');
}

function isSafePhotoUrl(url: string): boolean {
  if (!url || isGeneratedPortraitAsset(url)) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function resolveUserPhotoUrl(
  profileAvatarUrl: string | null | undefined,
  authUserMeta: AuthUserMeta | undefined,
  fallbackAvatarUrl: string
): string {
  const cleanProfileUrl = (profileAvatarUrl ?? '').trim();
  if (isSafePhotoUrl(cleanProfileUrl)) {
    return cleanProfileUrl;
  }
  const metaAvatar =
    stringMeta(authUserMeta?.user_metadata, 'avatar_url') ||
    stringMeta(authUserMeta?.user_metadata, 'picture');
  if (isSafePhotoUrl(metaAvatar)) {
    return metaAvatar;
  }
  const cleanFallback = fallbackAvatarUrl.trim();
  if (cleanFallback && !isGeneratedPortraitAsset(cleanFallback)) {
    return cleanFallback;
  }
  return '';
}

/**
 * Idempotently ensures the signed-in auth user has both a workspace row and a profile row.
 * If the auth trigger did not run (e.g., user signed up before schema.sql was applied),
 * creates the missing rows scoped strictly to authUserId using their Auth metadata.
 */
export async function ensureWorkspaceProfile(
  authUserId: string,
  authUserMeta: AuthUserMeta | undefined,
  fallbackAvatarUrl: string
): Promise<ProfileRow> {
  if (!supabase) {
    throw new Error('Database client is not configured.');
  }

  // 1. Check for existing profile row (maybeSingle avoids PGRST116 when 0 rows exist)
  const { data: existingProfile, error: selectErr } = await supabase
    .from('profiles')
    .select('id, workspace_id, full_name, email, role, avatar_url, created_at, updated_at')
    .eq('id', authUserId)
    .maybeSingle();

  if (selectErr) {
    logSupabaseError('profiles.select (ensureWorkspaceProfile)', selectErr);
    throw new Error(
      `Unable to load your workspace profile (${selectErr.code || 'error'}: ${selectErr.message}).`,
      { cause: selectErr }
    );
  }

  if (existingProfile) {
    return existingProfile as ProfileRow;
  }

  console.warn(
    '[AgentPilot Supabase] No profile row found for authenticated user; attempting idempotent workspace/profile setup.',
    { userId: authUserId }
  );

  const email = (authUserMeta?.email ?? '').trim();
  const meta = authUserMeta?.user_metadata;
  const displayName =
    stringMeta(meta, 'full_name') ||
    stringMeta(meta, 'name') ||
    (email.includes('@') ? email.split('@')[0] : '') ||
    'Member';
  const organizationName =
    stringMeta(meta, 'organization_name') || `${displayName}'s Org`;
  const workspaceName =
    stringMeta(meta, 'workspace_name') || 'Production Governance';

  // 2. Reuse an existing workspace owned by this user if one already exists
  const { data: existingWorkspace, error: wsSelectErr } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', authUserId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (wsSelectErr) {
    logSupabaseError('workspaces.select (ensureWorkspaceProfile)', wsSelectErr);
    throw new Error(
      `Unable to check your workspace (${wsSelectErr.code || 'error'}: ${wsSelectErr.message}).`,
      { cause: wsSelectErr }
    );
  }

  let workspaceId: string;
  if (existingWorkspace?.id) {
    workspaceId = existingWorkspace.id as string;
  } else {
    const { data: createdWorkspace, error: wsInsertErr } = await supabase
      .from('workspaces')
      .insert({
        owner_id: authUserId,
        organization_name: organizationName,
        workspace_name: workspaceName,
      })
      .select('id')
      .single();

    if (wsInsertErr || !createdWorkspace?.id) {
      logSupabaseError('workspaces.insert (ensureWorkspaceProfile)', wsInsertErr);
      throw new Error(
        `Unable to create your workspace (${wsInsertErr?.code || 'error'}: ${wsInsertErr?.message || 'Unknown error'}). Run supabase/fix_profile_trigger.sql in Supabase SQL Editor.`,
        { cause: wsInsertErr }
      );
    }
    workspaceId = createdWorkspace.id as string;
  }

  const resolvedAvatarUrl = resolveUserPhotoUrl('', authUserMeta, fallbackAvatarUrl);

  // 3. Insert the missing profile row for this auth user
  const { data: createdProfile, error: profInsertErr } = await supabase
    .from('profiles')
    .insert({
      id: authUserId,
      workspace_id: workspaceId,
      full_name: displayName,
      email,
      role: 'Workspace Admin',
      avatar_url: resolvedAvatarUrl,
    })
    .select('id, workspace_id, full_name, email, role, avatar_url, created_at, updated_at')
    .single();

  if (profInsertErr || !createdProfile) {
    // Handle concurrent trigger/tab race cleanly by re-reading the profile row
    if (profInsertErr?.code === '23505') {
      const { data: retryProfile, error: retryErr } = await supabase
        .from('profiles')
        .select('id, workspace_id, full_name, email, role, avatar_url, created_at, updated_at')
        .eq('id', authUserId)
        .single();
      if (!retryErr && retryProfile) {
        return retryProfile as ProfileRow;
      }
      logSupabaseError('profiles.select retry after 23505', retryErr);
    }

    logSupabaseError('profiles.insert (ensureWorkspaceProfile)', profInsertErr);
    const isRlsDenied =
      profInsertErr?.code === '42501' ||
      /row-level security/i.test(profInsertErr?.message ?? '');
    throw new Error(
      isRlsDenied
        ? `Missing profile row and RLS blocked auto-creation (${profInsertErr?.code}: ${profInsertErr?.message}). Run supabase/fix_profile_trigger.sql in your Supabase SQL Editor.`
        : `Unable to create your workspace profile (${profInsertErr?.code || 'error'}: ${profInsertErr?.message || 'Unknown error'}). Run supabase/fix_profile_trigger.sql in your Supabase SQL Editor.`,
      { cause: profInsertErr }
    );
  }

  return createdProfile as ProfileRow;
}

export async function loadWorkspaceFromSupabase(
  authUserId: string,
  fallbackAvatarUrl: string,
  authUserMeta?: AuthUserMeta
): Promise<LoadedWorkspaceData> {
  if (!supabase) {
    throw new Error('Database client is not configured.');
  }

  const profile = await ensureWorkspaceProfile(authUserId, authUserMeta, fallbackAvatarUrl);
  const workspaceId = profile.workspace_id;

  const [
    wsRes,
    agentsRes,
    runsRes,
    eventsRes,
    approvalsRes,
    policiesRes,
    violationsRes,
    auditRes,
    notifRes,
    evaluationsRes,
    datasetsRes,
    apiKeysRes,
  ] = await Promise.all([
    supabase
      .from('workspaces')
      .select('id, owner_id, organization_name, workspace_name, created_at, updated_at')
      .eq('id', workspaceId)
      .single(),
    supabase
      .from('agents')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false }),
    supabase
      .from('agent_runs')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('started_at', { ascending: false })
      .limit(200),
    supabase
      .from('events')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('step_number', { ascending: true })
      .limit(1000),
    supabase
      .from('approvals')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })
      .limit(200),
    supabase
      .from('guardrail_policies')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false }),
    supabase
      .from('policy_violations')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })
      .limit(250),
    supabase
      .from('audit_logs')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })
      .limit(250),
    supabase
      .from('notifications')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false }),
    supabase
      .from('evaluations')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('evaluation_datasets')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('api_keys')
      .select('id, workspace_id, owner_id, name, key_prefix, scopes, last_used_at, revoked_at, created_at')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  const workspace = wsRes.data as WorkspaceRow | null;
  if (wsRes.error || !workspace) {
    logSupabaseError('workspaces.select (loadWorkspaceFromSupabase)', wsRes.error);
    throw new Error(
      `Unable to load workspace settings (${wsRes.error?.code || 'error'}: ${wsRes.error?.message || 'Workspace not found'}).`,
      { cause: wsRes.error }
    );
  }

  if (runsRes.error || eventsRes.error) {
    logSupabaseError('agent_runs/events.select', runsRes.error ?? eventsRes.error);
    throw new Error(
      `Missing Phase 3 observability tables (${(runsRes.error ?? eventsRes.error)?.code || 'error'}). Run supabase/phase3_patch.sql in your Supabase SQL Editor.`,
      { cause: runsRes.error ?? eventsRes.error }
    );
  }

  if (violationsRes.error) {
    logSupabaseError('policy_violations.select', violationsRes.error);
    throw new Error(
      `Missing Phase 4 governance columns/tables (${violationsRes.error.code || 'error'}). Run supabase/phase4_patch.sql in your Supabase SQL Editor.`,
      { cause: violationsRes.error }
    );
  }

  // Phase 5 tables are loaded gracefully so Phases 1–4 keep working until phase5_patch.sql is run
  const phase5Ready = !evaluationsRes.error && !datasetsRes.error;
  if (!phase5Ready) {
    logSupabaseError('evaluations/evaluation_datasets.select', evaluationsRes.error ?? datasetsRes.error);
  }

  // Phase 6 api_keys table is loaded gracefully so Phases 1–5 keep working until phase6_patch.sql is run
  const phase6Ready = !apiKeysRes.error;
  if (!phase6Ready) {
    logSupabaseError('api_keys.select', apiKeysRes.error);
  }

  const eventsByRun = new Map<string, EventRow[]>();
  for (const ev of (eventsRes.data ?? []) as EventRow[]) {
    const existing = eventsByRun.get(ev.run_id);
    if (existing) {
      existing.push(ev);
    } else {
      eventsByRun.set(ev.run_id, [ev]);
    }
  }

  const traces = ((runsRes.data ?? []) as AgentRunRow[]).map((run) =>
    mapRunAndEventsToTrace(run, eventsByRun.get(run.id) ?? [])
  );

  const violations = ((violationsRes.data ?? []) as PolicyViolationRow[]).map(mapViolationRow);

  // Tally real violation counts per policy ID
  const triggerCounts = new Map<string, number>();
  for (const v of violations) {
    if (v.policyId) {
      triggerCounts.set(v.policyId, (triggerCounts.get(v.policyId) ?? 0) + 1);
    }
  }

  const policies = ((policiesRes.data ?? []) as GuardrailPolicyRow[]).map((row) => {
    const mapped = mapPolicyRow(row);
    return {
      ...mapped,
      triggersLast30d: triggerCounts.get(mapped.id) ?? mapped.triggersLast30d,
    };
  });

  const agents = ((agentsRes.data ?? []) as AgentRow[]).map(mapAgentRow);
  const agentNameById = new Map(agents.map((a) => [a.id, a.name]));

  const evaluations = phase5Ready
    ? ((evaluationsRes.data ?? []) as EvaluationRow[]).map((row) => {
        const mapped = mapEvaluationRow(row);
        return {
          ...mapped,
          agentName: agentNameById.get(mapped.agentId) ?? mapped.agentId,
        };
      })
    : [];

  const evaluationDatasets = phase5Ready
    ? ((datasetsRes.data ?? []) as EvaluationDatasetRow[]).map(mapEvaluationDatasetRow)
    : [];

  const apiKeys = phase6Ready
    ? ((apiKeysRes.data ?? []) as Array<Omit<ApiKeyRow, 'key_hash'>>).map(mapApiKeyRow)
    : [];

  return {
    workspaceId,
    authUserId,
    user: {
      name: profile.full_name || profile.email.split('@')[0] || 'Member',
      email: profile.email,
      role: profile.role || 'Workspace Admin',
      organization: workspace.organization_name,
      workspace: workspace.workspace_name,
      avatarUrl: resolveUserPhotoUrl(profile.avatar_url, authUserMeta, fallbackAvatarUrl),
    },
    agents,
    traces,
    approvals: ((approvalsRes.data ?? []) as ApprovalRow[]).map(mapApprovalRow),
    policies,
    violations,
    auditLogs: ((auditRes.data ?? []) as AuditLogRow[]).map(mapAuditRow),
    notifications: ((notifRes.data ?? []) as NotificationRow[]).map(mapNotificationRow),
    evaluations,
    evaluationDatasets,
    phase5Ready,
    apiKeys,
    phase6Ready,
  };
}

export async function createEvaluationInSupabase(
  workspaceId: string,
  ownerId: string,
  evaluation: EvaluationRecord
): Promise<void> {
  if (!supabase) return;
  const payload: Omit<EvaluationRow, 'created_at'> = {
    id: evaluation.id,
    workspace_id: workspaceId,
    owner_id: ownerId,
    agent_id: evaluation.agentId,
    run_id: evaluation.runId,
    model_used: evaluation.modelUsed,
    summary: evaluation.summary,
    failure_explanation: evaluation.failureExplanation,
    quality_score: Math.max(0, Math.min(100, Math.round(evaluation.qualityScore))),
    score_rationale: evaluation.scoreRationale,
    risk_notes: evaluation.riskNotes,
    recommendations: evaluation.recommendations,
    is_simulated_fallback: evaluation.isSimulatedFallback,
    fallback_reason: evaluation.fallbackReason ?? null,
  };
  const { error } = await supabase.from('evaluations').insert(payload);
  if (error) {
    logSupabaseError('evaluations.insert', error);
    throw new Error(
      `Could not save evaluation to Supabase (${error.code || 'error'}). Run supabase/phase5_patch.sql in your Supabase SQL Editor.`,
      { cause: error }
    );
  }
}

export async function deleteEvaluationInSupabase(
  workspaceId: string,
  evaluationId: string
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('evaluations')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('id', evaluationId);
  if (error) {
    logSupabaseError('evaluations.delete', error);
    throw new Error('Could not delete evaluation from Supabase.', { cause: error });
  }
}

export async function createEvaluationDatasetInSupabase(
  workspaceId: string,
  ownerId: string,
  dataset: EvaluationDataset
): Promise<void> {
  if (!supabase) return;
  const payload: Omit<EvaluationDatasetRow, 'created_at'> = {
    id: dataset.id,
    workspace_id: workspaceId,
    owner_id: ownerId,
    name: dataset.name.trim(),
    description: dataset.description.trim(),
    test_cases: dataset.testCases,
  };
  const { error } = await supabase.from('evaluation_datasets').insert(payload);
  if (error) {
    logSupabaseError('evaluation_datasets.insert', error);
    throw new Error(
      `Could not save evaluation dataset (${error.code || 'error'}). Run supabase/phase5_patch.sql in your Supabase SQL Editor.`,
      { cause: error }
    );
  }
}

export async function deleteEvaluationDatasetInSupabase(
  workspaceId: string,
  datasetId: string
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('evaluation_datasets')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('id', datasetId);
  if (error) {
    logSupabaseError('evaluation_datasets.delete', error);
    throw new Error('Could not delete evaluation dataset from Supabase.', { cause: error });
  }
}

export async function createApiKeyInSupabase(
  workspaceId: string,
  ownerId: string,
  input: {
    id: string;
    name: string;
    keyPrefix: string;
    keyHash: string;
    scopes: string[];
  }
): Promise<ApiKeyRecord> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  const payload: Omit<ApiKeyRow, 'created_at'> = {
    id: input.id,
    workspace_id: workspaceId,
    owner_id: ownerId,
    name: input.name.trim(),
    key_prefix: input.keyPrefix,
    key_hash: input.keyHash,
    scopes: input.scopes,
    last_used_at: null,
    revoked_at: null,
  };
  const { data, error } = await supabase
    .from('api_keys')
    .insert(payload)
    .select('id, workspace_id, owner_id, name, key_prefix, scopes, last_used_at, revoked_at, created_at')
    .single();
  if (error || !data) {
    logSupabaseError('api_keys.insert', error);
    throw new Error(
      `Could not create API key (${error?.code || 'error'}). Run supabase/phase6_patch.sql in your Supabase SQL Editor.`,
      { cause: error }
    );
  }
  return mapApiKeyRow(data as Omit<ApiKeyRow, 'key_hash'>);
}

export async function revokeApiKeyInSupabase(
  workspaceId: string,
  keyId: string
): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  const revokedIso = new Date().toISOString();
  const { error } = await supabase
    .from('api_keys')
    .update({ revoked_at: revokedIso })
    .eq('workspace_id', workspaceId)
    .eq('id', keyId);
  if (error) {
    logSupabaseError('api_keys.revoke', error);
    throw new Error('Could not revoke API key in Supabase.', { cause: error });
  }
  return new Date(revokedIso).toLocaleString();
}

export async function createAgentInSupabase(
  workspaceId: string,
  agent: AgentRecord
): Promise<void> {
  if (!supabase) return;
  const payload: Omit<AgentRow, 'created_at' | 'updated_at'> = {
    id: agent.id,
    workspace_id: workspaceId,
    name: agent.name,
    slug: agent.slug,
    description: agent.description,
    framework: agent.framework,
    environment: agent.environment,
    owner: agent.owner,
    status: agent.status,
    health_score: agent.healthScore,
    last_execution: agent.lastExecution,
    total_executions: agent.totalExecutions,
    success_rate: agent.successRate,
    avg_latency_ms: agent.avgLatencyMs,
    blocked_count: agent.blockedCount,
    allowed_tools: agent.allowedTools,
    model: agent.model,
  };
  const { error } = await supabase.from('agents').insert(payload);
  if (error) {
    throw new Error('Could not save the new agent to Supabase.', { cause: error });
  }
}

export async function updateAgentStatusInSupabase(
  workspaceId: string,
  agentId: string,
  status: AgentRecord['status']
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('agents')
    .update({ status })
    .eq('workspace_id', workspaceId)
    .eq('id', agentId);
  if (error) {
    throw new Error('Could not update agent status in Supabase.', { cause: error });
  }
}

export async function createPolicyInSupabase(
  workspaceId: string,
  policy: GuardrailPolicy
): Promise<void> {
  if (!supabase) return;
  const effect = inferPolicyEffect(policy);
  const payload: Omit<GuardrailPolicyRow, 'created_at' | 'updated_at'> = {
    id: policy.id,
    workspace_id: workspaceId,
    name: policy.name.trim(),
    description: policy.description.trim(),
    category: policy.category,
    action: effectToLegacyAction(effect),
    severity: policy.severity,
    enabled: policy.enabled,
    is_enabled: policy.enabled,
    rule_expression: policy.ruleExpression,
    triggers_last_30d: 0,
    tool_pattern: (policy.toolPattern || '*').trim(),
    action_type: (policy.actionType || 'tool_call').trim(),
    effect,
    risk_level: policy.severity,
  };
  const { error } = await supabase.from('guardrail_policies').insert(payload);
  if (error) {
    throw new Error(
      'Could not create guardrail policy. Ensure supabase/phase4_patch.sql has been run.',
      { cause: error }
    );
  }
}

export async function updatePolicyInSupabase(
  workspaceId: string,
  policy: GuardrailPolicy
): Promise<void> {
  if (!supabase) return;
  const effect = inferPolicyEffect(policy);
  const { error } = await supabase
    .from('guardrail_policies')
    .update({
      name: policy.name.trim(),
      description: policy.description.trim(),
      category: policy.category,
      action: effectToLegacyAction(effect),
      severity: policy.severity,
      enabled: policy.enabled,
      is_enabled: policy.enabled,
      rule_expression: policy.ruleExpression,
      tool_pattern: (policy.toolPattern || '*').trim(),
      action_type: (policy.actionType || 'tool_call').trim(),
      effect,
      risk_level: policy.severity,
    })
    .eq('workspace_id', workspaceId)
    .eq('id', policy.id);
  if (error) {
    throw new Error('Could not update guardrail policy in Supabase.', { cause: error });
  }
}

export async function togglePolicyInSupabase(
  workspaceId: string,
  policyId: string,
  enabled: boolean
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('guardrail_policies')
    .update({ enabled, is_enabled: enabled })
    .eq('workspace_id', workspaceId)
    .eq('id', policyId);
  if (error) {
    throw new Error('Could not update guardrail policy in Supabase.', { cause: error });
  }
}

export async function deletePolicyInSupabase(
  workspaceId: string,
  policyId: string
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('guardrail_policies')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('id', policyId);
  if (error) {
    throw new Error('Could not delete guardrail policy in Supabase.', { cause: error });
  }
}

export async function seedStarterPoliciesInSupabase(
  workspaceId: string,
  starterPolicies: GuardrailPolicy[],
  existingIds: Set<string>
): Promise<GuardrailPolicy[]> {
  if (!supabase) return [];
  const toInsert = starterPolicies
    .filter((p) => !existingIds.has(p.id))
    .map((p) => {
      const effect = inferPolicyEffect(p);
      return {
        id: `${p.id}-${workspaceId.slice(0, 6)}`,
        workspace_id: workspaceId,
        name: p.name,
        description: p.description,
        category: p.category,
        action: effectToLegacyAction(effect),
        severity: p.severity,
        enabled: p.enabled,
        is_enabled: p.enabled,
        rule_expression: p.ruleExpression,
        triggers_last_30d: 0,
        tool_pattern: p.toolPattern || '*',
        action_type: p.actionType || 'tool_call',
        effect,
        risk_level: p.severity,
      };
    });

  if (toInsert.length === 0) return [];

  const { error } = await supabase
    .from('guardrail_policies')
    .upsert(toInsert, { onConflict: 'id', ignoreDuplicates: true });

  if (error) {
    throw new Error(
      'Could not load starter policies. Ensure supabase/phase4_patch.sql has been run.',
      { cause: error }
    );
  }

  return toInsert.map((row) => mapPolicyRow(row as GuardrailPolicyRow));
}

export async function insertAuditLogInSupabase(
  workspaceId: string,
  entry: AuditLogEntry
): Promise<void> {
  if (!supabase) return;
  const payload: Omit<AuditLogRow, 'created_at'> = {
    id: entry.id,
    workspace_id: workspaceId,
    timestamp_label: entry.timestamp,
    category: entry.category,
    actor: entry.actor,
    actor_type: entry.actorType,
    action: entry.action,
    target: entry.target,
    risk_level: entry.riskLevel,
    outcome: entry.outcome,
    is_simulated: Boolean(entry.isSimulated),
  };
  const { error } = await supabase.from('audit_logs').insert(payload);
  if (error) {
    throw new Error('Could not append audit log entry in Supabase.', { cause: error });
  }
}

export async function updateWorkspaceInSupabase(
  workspaceId: string,
  organizationName: string,
  workspaceName: string
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('workspaces')
    .update({
      organization_name: organizationName,
      workspace_name: workspaceName,
    })
    .eq('id', workspaceId);
  if (error) {
    throw new Error('Could not update workspace identity in Supabase.', { cause: error });
  }
}

export async function markAllNotificationsReadInSupabase(
  workspaceId: string
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('workspace_id', workspaceId)
    .eq('read', false);
  if (error) {
    throw new Error('Could not mark notifications as read in Supabase.', { cause: error });
  }
}
