import crypto from 'crypto';
import type { Request, Response, Router } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  EventType,
  ExecutionStatus,
  GuardrailPolicy,
  RiskLevel,
} from '../src/types/index.ts';
import type { GuardrailPolicyRow } from '../src/types/database.ts';
import { evaluateActionPolicy } from '../src/lib/guardrailEngine.ts';
import { redactString, sanitizeMetadata } from '../src/lib/redaction.ts';

interface ApiKeyAuthRow {
  id: string;
  workspace_id: string;
  owner_id: string;
  name: string;
  key_prefix: string;
  key_hash: string;
  scopes: string[];
  revoked_at: string | null;
}

interface RateLimitBucket {
  count: number;
  resetAtMs: number;
}

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 60;
const rateBuckets = new Map<string, RateLimitBucket>();

function checkRateLimit(keyHash: string): { allowed: boolean; retryAfterSec: number; remaining: number } {
  const now = Date.now();
  const current = rateBuckets.get(keyHash);

  if (!current || now >= current.resetAtMs) {
    rateBuckets.set(keyHash, { count: 1, resetAtMs: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0, remaining: RATE_LIMIT_MAX_REQUESTS - 1 };
  }

  if (current.count >= RATE_LIMIT_MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((current.resetAtMs - now) / 1000)),
      remaining: 0,
    };
  }

  current.count += 1;
  return {
    allowed: true,
    retryAfterSec: 0,
    remaining: Math.max(0, RATE_LIMIT_MAX_REQUESTS - current.count),
  };
}

// Periodically evict stale rate-limit buckets so memory stays bounded
setInterval(() => {
  const now = Date.now();
  for (const [k, bucket] of rateBuckets.entries()) {
    if (now >= bucket.resetAtMs) {
      rateBuckets.delete(k);
    }
  }
}, 5 * 60_000).unref();

let cachedAdminClient: SupabaseClient | null = null;
let cachedConfigKey = '';

export function isServerIngestionConfigured(): boolean {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return Boolean(url && serviceKey && !serviceKey.startsWith('sb_publishable_'));
}

function sanitizeSupabaseConfigError(message: string): string {
  return message
    .replace(/\b(sb_(secret|publishable)_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9._-]+|ap_(live|stg|test)_[A-Za-z0-9_-]+)\b/g, '[REDACTED]')
    .slice(0, 220);
}

function getSupabaseAdminClient(): SupabaseClient | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceKey || serviceKey.startsWith('sb_publishable_')) {
    return null;
  }
  const configKey = `${url}::${serviceKey.slice(0, 12)}`;
  if (cachedAdminClient && cachedConfigKey === configKey) {
    return cachedAdminClient;
  }
  cachedAdminClient = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  cachedConfigKey = configKey;
  return cachedAdminClient;
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

export function parseBearerAuthorizationHeader(header: unknown): string | null {
  if (!header || typeof header !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match) return null;
  const token = match[1].trim();
  if (!token || token.length < 16 || token.length > 200) return null;
  return token;
}

function extractBearerToken(req: Request): string | null {
  return parseBearerAuthorizationHeader(req.headers.authorization);
}

function mapPolicyRowForEngine(row: GuardrailPolicyRow): GuardrailPolicy {
  const effect =
    row.effect === 'block' || row.effect === 'require_approval' || row.effect === 'allow'
      ? row.effect
      : row.action === 'Block'
        ? 'block'
        : row.action === 'Require Approval'
          ? 'require_approval'
          : 'allow';
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    action: row.action,
    severity: row.risk_level ?? row.severity,
    enabled: typeof row.is_enabled === 'boolean' ? row.is_enabled : row.enabled,
    ruleExpression: row.rule_expression || '',
    triggersLast30d: row.triggers_last_30d ?? 0,
    toolPattern: row.tool_pattern ?? '*',
    actionType: row.action_type ?? 'tool_call',
    effect,
  };
}

function normalizeEventType(raw: unknown): EventType {
  const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  switch (value) {
    case 'agent_start':
    case 'run_start':
      return 'agent_start';
    case 'model_call':
    case 'llm_call':
      return 'model_call';
    case 'tool_request':
    case 'tool_call':
    case 'action':
      return 'tool_request';
    case 'policy_check':
      return 'policy_check';
    case 'approval_gate':
      return 'approval_gate';
    case 'error':
      return 'error';
    case 'completion':
    case 'run_end':
    default:
      return 'completion';
  }
}

function normalizeStatus(raw: unknown): ExecutionStatus {
  const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  switch (value) {
    case 'blocked':
      return 'blocked';
    case 'awaiting_approval':
    case 'pending_approval':
      return 'awaiting_approval';
    case 'failed':
    case 'error':
      return 'failed';
    case 'succeeded':
    case 'success':
    case 'completed':
    default:
      return 'succeeded';
  }
}

function normalizeRisk(raw: unknown): RiskLevel {
  const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (value === 'critical' || value === 'high' || value === 'medium' || value === 'low') {
    return value;
  }
  return 'low';
}

function cleanIdentifier(raw: unknown, maxLen = 120): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > maxLen) return null;
  if (!/^[A-Za-z0-9._:/-]+$/.test(trimmed)) return null;
  return trimmed;
}

async function authenticateApiKey(
  req: Request,
  res: Response,
  requiredScope: string
): Promise<{ admin: SupabaseClient; keyRow: ApiKeyAuthRow } | null> {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({
      error: 'Missing or malformed Authorization header. Expected: Authorization: Bearer ap_live_...',
    });
    return null;
  }

  let admin: SupabaseClient | null = null;
  try {
    admin = getSupabaseAdminClient();
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Invalid Supabase server configuration.';
    const safeMsg = sanitizeSupabaseConfigError(rawMsg);
    console.error('[AgentPilot v1 Auth] createClient error:', safeMsg);
    res.status(503).json({
      error: `Invalid server-side SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY configuration: ${safeMsg}`,
    });
    return null;
  }

  if (!admin) {
    res.status(503).json({
      error:
        'External ingestion API requires server-side SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Settings > Secrets.',
    });
    return null;
  }

  const incomingHash = sha256Hex(token);

  const rl = checkRateLimit(incomingHash);
  res.setHeader('X-RateLimit-Limit', String(RATE_LIMIT_MAX_REQUESTS));
  res.setHeader('X-RateLimit-Remaining', String(rl.remaining));
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.retryAfterSec));
    res.status(429).json({
      error: `Rate limit exceeded (${RATE_LIMIT_MAX_REQUESTS} requests/minute per API key).`,
      retry_after_seconds: rl.retryAfterSec,
    });
    return null;
  }

  let data: unknown = null;
  let error: { code?: string; message?: string } | null = null;
  try {
    const result = await admin
      .from('api_keys')
      .select('id, workspace_id, owner_id, name, key_prefix, key_hash, scopes, revoked_at')
      .eq('key_hash', incomingHash)
      .maybeSingle();
    data = result.data;
    error = result.error;
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Failed to query api_keys.';
    const safeMsg = sanitizeSupabaseConfigError(rawMsg);
    console.error('[AgentPilot v1 Auth] api_keys exception:', safeMsg);
    res.status(502).json({
      error: `Unable to reach Supabase to verify API key: ${safeMsg}`,
    });
    return null;
  }

  if (error) {
    console.error('[AgentPilot v1 Auth] api_keys lookup error:', error.code, error.message);
    res.status(500).json({
      error: 'Unable to verify API key right now.',
      code: error.code ?? null,
      detail: error.message ? sanitizeSupabaseConfigError(error.message) : null,
    });
    return null;
  }

  const keyRow = data as ApiKeyAuthRow | null;
  if (!keyRow || !safeEqualHex(incomingHash, keyRow.key_hash)) {
    res.status(401).json({ error: 'Invalid API key.' });
    return null;
  }

  if (keyRow.revoked_at) {
    res.status(401).json({ error: 'This API key has been revoked.' });
    return null;
  }

  const scopes = Array.isArray(keyRow.scopes) ? keyRow.scopes : [];
  if (requiredScope && !scopes.includes(requiredScope) && !scopes.includes('*')) {
    res.status(403).json({ error: `API key is missing required scope: ${requiredScope}` });
    return null;
  }

  return { admin, keyRow };
}

export interface ValidatedIngestPayload {
  agentId: string;
  runId: string;
  eventType: EventType;
  toolName: string | null;
  actionName: string;
  rawAgentName: string;
  environment: 'Production' | 'Staging' | 'Sandbox';
  incomingStatus: ExecutionStatus;
  defaultRisk: RiskLevel;
  latencyMs: number;
  estimatedCostUsd: number;
  tokens: number | null;
  errorMessage: string | null;
  safeMetadata: Record<string, unknown>;
}

export function validateIngestPayload(
  rawBody: unknown
): { ok: true; data: ValidatedIngestPayload } | { ok: false; error: string } {
  const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as Record<string, unknown>;
  const agentId = cleanIdentifier(body.agent_id);
  const runId = cleanIdentifier(body.run_id);

  if (!agentId || !runId) {
    return {
      ok: false,
      error: 'Invalid payload: agent_id and run_id are required (alphanumeric, ., _, :, /, -).',
    };
  }

  const eventType = normalizeEventType(body.event_type);
  const toolName =
    typeof body.tool_name === 'string' && body.tool_name.trim()
      ? redactString(body.tool_name.trim().slice(0, 120))
      : null;
  const actionName =
    typeof body.action_name === 'string' && body.action_name.trim()
      ? redactString(body.action_name.trim().slice(0, 200))
      : toolName || eventType;
  const rawAgentName =
    typeof body.agent_name === 'string' && body.agent_name.trim()
      ? redactString(body.agent_name.trim().slice(0, 140))
      : agentId;
  const environment =
    body.environment === 'Production' ||
    body.environment === 'Staging' ||
    body.environment === 'Sandbox'
      ? body.environment
      : 'Production';
  const incomingStatus = normalizeStatus(body.status);
  const defaultRisk = normalizeRisk(body.risk_level);
  const latencyMs = Math.max(0, Math.min(600_000, Math.round(Number(body.latency_ms) || 0)));
  const estimatedCostUsd = Math.max(0, Math.min(10_000, Number(body.estimated_cost_usd) || 0));
  const tokens =
    typeof body.tokens === 'number' && Number.isFinite(body.tokens)
      ? Math.max(0, Math.round(body.tokens))
      : null;
  const errorMessage =
    typeof body.error_message === 'string' && body.error_message.trim()
      ? redactString(body.error_message.trim().slice(0, 320))
      : null;
  const rawMetadata =
    body.metadata && typeof body.metadata === 'object' && !Array.isArray(body.metadata)
      ? (body.metadata as Record<string, unknown>)
      : {};
  const safeMetadata = sanitizeMetadata(rawMetadata);

  return {
    ok: true,
    data: {
      agentId,
      runId,
      eventType,
      toolName,
      actionName,
      rawAgentName,
      environment,
      incomingStatus,
      defaultRisk,
      latencyMs,
      estimatedCostUsd,
      tokens,
      errorMessage,
      safeMetadata,
    },
  };
}

export function registerV1Routes(router: Router): void {
  /**
   * POST /api/v1/ingest
   * Authenticates via Bearer API key (SHA-256 hash verified against public.api_keys),
   * redacts secrets & chain-of-thought, evaluates deterministic Phase 4 guardrail policies,
   * persists telemetry into Supabase, and returns the enforceable decision.
   */
  router.post('/api/v1/ingest', async (req: Request, res: Response) => {
    const auth = await authenticateApiKey(req, res, 'ingest:events');
    if (!auth) return;
    const { admin, keyRow } = auth;
    const workspaceId = keyRow.workspace_id;

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const validated = validateIngestPayload(body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const {
      agentId,
      runId,
      eventType,
      toolName,
      actionName,
      rawAgentName,
      environment,
      incomingStatus,
      defaultRisk,
      latencyMs,
      estimatedCostUsd,
      tokens,
      errorMessage,
      safeMetadata,
    } = validated.data;

    const nowIso = new Date().toISOString();
    const eventId = `evt-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;

    try {
      // 1. Ensure external agent exists in this workspace
      const { data: existingAgent } = await admin
        .from('agents')
        .select('id, name, total_executions, blocked_count')
        .eq('workspace_id', workspaceId)
        .eq('id', agentId)
        .maybeSingle();

      const resolvedAgentName =
        (existingAgent?.name as string | undefined) || rawAgentName;

      if (!existingAgent) {
        const slug = agentId.toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 60) || 'external-agent';
        await admin.from('agents').insert({
          id: agentId,
          workspace_id: workspaceId,
          name: resolvedAgentName,
          slug,
          description: `External agent integrated via API key ${keyRow.key_prefix}.`,
          framework: 'REST / TypeScript SDK',
          environment,
          owner: 'External Integration',
          status: 'active',
          health_score: 100,
          last_execution: 'Just now',
          total_executions: 0,
          success_rate: 100,
          avg_latency_ms: latencyMs,
          blocked_count: 0,
          allowed_tools: toolName ? [toolName] : [],
          model: 'External',
        });
      }

      // 2. Evaluate deterministic Phase 4 Guardrail Engine for tool/action events
      const shouldEvaluatePolicy =
        eventType === 'tool_request' || Boolean(toolName);

      let decision: 'allow' | 'block' | 'require_approval' = 'allow';
      let riskLevel: RiskLevel = defaultRisk;
      let matchedPolicyId: string | null = null;
      let matchedPolicyName: string | null = null;
      let policyReason = 'No guardrail policy check required for this lifecycle event.';

      if (shouldEvaluatePolicy) {
        const { data: policyRows, error: policyErr } = await admin
          .from('guardrail_policies')
          .select('*')
          .eq('workspace_id', workspaceId);

        if (policyErr) {
          console.error('[AgentPilot v1 Ingest] policy fetch error:', policyErr.code, policyErr.message);
          res.status(500).json({
            error: 'Failed to load workspace guardrail policies.',
            code: policyErr.code ?? null,
            detail: policyErr.message ? sanitizeSupabaseConfigError(policyErr.message) : null,
          });
          return;
        }

        const policies = ((policyRows ?? []) as GuardrailPolicyRow[]).map(mapPolicyRowForEngine);
        const evaluation = evaluateActionPolicy(
          {
            toolName: toolName || actionName,
            actionType: 'tool_call',
            defaultRisk,
          },
          policies
        );
        decision = evaluation.decision;
        riskLevel = evaluation.risk_level;
        matchedPolicyId = evaluation.matched_policy_id;
        matchedPolicyName = evaluation.matched_policy_name;
        policyReason = evaluation.reason.replace(' (simulated evaluation)', '');
      }

      // 3. Determine effective status from deterministic policy result
      let effectiveStatus: ExecutionStatus = incomingStatus;
      let policyResult: 'allow' | 'block' | 'escalate' | 'flag' = 'allow';
      let runPolicyDecision = 'Allowed';

      if (decision === 'block') {
        effectiveStatus = 'blocked';
        policyResult = 'block';
        runPolicyDecision = `Blocked by "${matchedPolicyName || 'Guardrail'}"`;
      } else if (decision === 'require_approval') {
        effectiveStatus = 'awaiting_approval';
        policyResult = 'escalate';
        runPolicyDecision = `Awaiting approval ("${matchedPolicyName || 'Guardrail'}")`;
      } else if (matchedPolicyName) {
        policyResult = 'allow';
        runPolicyDecision = `Allowed by "${matchedPolicyName}"`;
      }

      // 4. Upsert parent agent_runs row & determine next step_number
      const { data: existingRun } = await admin
        .from('agent_runs')
        .select('id, total_latency_ms, estimated_cost_usd, status, risk_level')
        .eq('workspace_id', workspaceId)
        .eq('id', runId)
        .maybeSingle();

      const { count: existingStepCount } = await admin
        .from('events')
        .select('id', { count: 'exact', head: true })
        .eq('workspace_id', workspaceId)
        .eq('run_id', runId);

      const nextStepNumber = (existingStepCount ?? 0) + 1;

      const summaryTitle =
        typeof body.title === 'string' && body.title.trim()
          ? redactString(body.title.trim().slice(0, 180))
          : actionName;
      const detailText =
        typeof body.detail === 'string' && body.detail.trim()
          ? redactString(body.detail.trim().slice(0, 320))
          : shouldEvaluatePolicy
            ? policyReason
            : `Received ${eventType} event from ${resolvedAgentName}.`;

      if (!existingRun) {
        const { error: runErr } = await admin.from('agent_runs').insert({
          id: runId,
          workspace_id: workspaceId,
          agent_id: agentId,
          agent_name: resolvedAgentName,
          action_summary: summaryTitle,
          trigger_source: `External API (${keyRow.key_prefix})`,
          status: effectiveStatus,
          risk_level: riskLevel,
          policy_decision: runPolicyDecision,
          estimated_cost_usd: estimatedCostUsd,
          total_latency_ms: latencyMs,
          permitted_output:
            typeof body.permitted_output === 'string'
              ? redactString(body.permitted_output.slice(0, 300))
              : decision === 'allow'
                ? 'Event ingested'
                : decision === 'block'
                  ? 'Execution blocked by policy'
                  : 'Paused pending human approval',
          is_simulated: false,
          started_at: nowIso,
          completed_at:
            effectiveStatus === 'awaiting_approval' ? null : nowIso,
        });
        if (runErr) {
          console.error('[AgentPilot v1 Ingest] agent_runs insert error:', runErr.code, runErr.message);
          res.status(500).json({
            error: 'Failed to persist execution run.',
            code: runErr.code ?? null,
            detail: runErr.message ? sanitizeSupabaseConfigError(runErr.message) : null,
          });
          return;
        }
      } else {
        const nextTotalLatency = (Number(existingRun.total_latency_ms) || 0) + latencyMs;
        const nextTotalCost = (Number(existingRun.estimated_cost_usd) || 0) + estimatedCostUsd;
        const preserveStatus =
          existingRun.status === 'blocked' && decision === 'allow'
            ? 'blocked'
            : effectiveStatus;

        await admin
          .from('agent_runs')
          .update({
            status: preserveStatus,
            risk_level: riskLevel,
            policy_decision: runPolicyDecision,
            total_latency_ms: nextTotalLatency,
            estimated_cost_usd: nextTotalCost,
            completed_at: preserveStatus === 'awaiting_approval' ? null : nowIso,
          })
          .eq('workspace_id', workspaceId)
          .eq('id', runId);
      }

      // 5. Insert redacted event row
      const { error: eventErr } = await admin.from('events').insert({
        id: eventId,
        workspace_id: workspaceId,
        run_id: runId,
        agent_id: agentId,
        step_number: nextStepNumber,
        event_type: eventType,
        title: summaryTitle,
        detail: detailText,
        status: effectiveStatus,
        tool_name: toolName,
        latency_ms: latencyMs,
        risk_level: riskLevel,
        policy_result: shouldEvaluatePolicy ? policyResult : null,
        tokens,
        error_message: errorMessage,
        input_metadata: {
          ...safeMetadata,
          action_name: actionName,
          source: 'external_api',
          api_key_prefix: keyRow.key_prefix,
        },
        output_metadata: shouldEvaluatePolicy
          ? {
              decision,
              matched_policy_id: matchedPolicyId,
              matched_policy_name: matchedPolicyName,
            }
          : {},
        is_simulated: false,
        timestamp: nowIso,
      });

      if (eventErr) {
        console.error('[AgentPilot v1 Ingest] events insert error:', eventErr.code, eventErr.message);
        res.status(500).json({
          error: 'Failed to persist execution event.',
          code: eventErr.code ?? null,
          detail: eventErr.message ? sanitizeSupabaseConfigError(eventErr.message) : null,
        });
        return;
      }

      // 6. Create approval request or policy violation when required
      let approvalId: string | null = null;
      if (decision === 'require_approval') {
        approvalId = `apr-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
        const { error: aprErr } = await admin.from('approvals').insert({
          id: approvalId,
          workspace_id: workspaceId,
          agent_id: agentId,
          agent_name: resolvedAgentName,
          environment,
          requested_action: actionName,
          target_resource: toolName || actionName,
          risk_level: riskLevel,
          reason: policyReason,
          triggered_rule: matchedPolicyName || matchedPolicyId || 'Guardrail Policy',
          requested_at: 'Just now',
          payload_summary: JSON.stringify(safeMetadata).slice(0, 260),
          status: 'pending',
          run_id: runId,
          event_id: eventId,
          policy_id: matchedPolicyId,
          tool_name: toolName || actionName,
          is_simulated: false,
        });
        if (aprErr) {
          console.error('[AgentPilot v1 Ingest] approvals insert error:', aprErr.message);
        }
      }

      if (decision === 'block' || decision === 'require_approval') {
        const violationId = `vio-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
        const { error: vioErr } = await admin.from('policy_violations').insert({
          id: violationId,
          workspace_id: workspaceId,
          agent_id: agentId,
          agent_name: resolvedAgentName,
          run_id: runId,
          event_id: eventId,
          policy_id: matchedPolicyId,
          policy_name: matchedPolicyName || 'Guardrail Policy',
          tool_name: toolName || actionName,
          attempted_action: actionName,
          risk_level: riskLevel,
          effect: decision,
          outcome: decision === 'block' ? 'Blocked' : 'Escalated',
          reason: policyReason,
          is_simulated: false,
        });
        if (vioErr) {
          console.error('[AgentPilot v1 Ingest] policy_violations insert error:', vioErr.message);
        }
      }

      // 7. Append immutable audit log & update agent counters + key last_used_at
      const auditId = `aud-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
      await admin.from('audit_logs').insert({
        id: auditId,
        workspace_id: workspaceId,
        timestamp_label: new Date(nowIso).toLocaleString(),
        category:
          decision === 'block'
            ? 'Blocked Action'
            : decision === 'require_approval'
              ? 'Approval'
              : 'Agent Event',
        actor: resolvedAgentName,
        actor_type: 'Agent',
        action: `${actionName} (via API key ${keyRow.key_prefix})`,
        target: toolName || runId,
        risk_level: riskLevel,
        outcome:
          decision === 'block'
            ? 'Blocked by Guardrail'
            : decision === 'require_approval'
              ? `Pending Approval (${approvalId})`
              : 'Allowed & Logged',
        is_simulated: false,
      });

      if (existingAgent) {
        await admin
          .from('agents')
          .update({
            last_execution: 'Just now',
            total_executions: (Number(existingAgent.total_executions) || 0) + (existingRun ? 0 : 1),
            blocked_count:
              (Number(existingAgent.blocked_count) || 0) + (decision === 'block' ? 1 : 0),
          })
          .eq('workspace_id', workspaceId)
          .eq('id', agentId);
      }

      await admin
        .from('api_keys')
        .update({ last_used_at: nowIso })
        .eq('id', keyRow.id)
        .eq('workspace_id', workspaceId);

      res.status(200).json({
        ok: true,
        run_id: runId,
        event_id: eventId,
        step_number: nextStepNumber,
        decision,
        approval_id: approvalId,
        risk_level: riskLevel,
        matched_policy_id: matchedPolicyId,
        matched_policy_name: matchedPolicyName,
        reason: policyReason,
        redacted: true,
      });
    } catch (err) {
      console.error('[AgentPilot v1 Ingest] unexpected error:', err);
      res.status(500).json({ error: 'Internal error while ingesting event.' });
    }
  });

  /**
   * GET /api/v1/approvals/:id
   * Allows an integrated external agent to poll human approval decisions for its own workspace.
   */
  router.get('/api/v1/approvals/:id', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateApiKey(req, res, 'approvals:read');
      if (!auth) return;
      const { admin, keyRow } = auth;

      const approvalId = cleanIdentifier(req.params.id);
      if (!approvalId) {
        res.status(400).json({ error: 'Invalid approval ID.' });
        return;
      }

      const { data, error } = await admin
        .from('approvals')
        .select(
          'id, run_id, agent_id, tool_name, requested_action, status, risk_level, reviewer, reviewer_note, review_note, decided_at, updated_at'
        )
        .eq('workspace_id', keyRow.workspace_id)
        .eq('id', approvalId)
        .maybeSingle();

      if (error) {
        console.error('[AgentPilot v1 Approvals] lookup error:', error.message);
        res.status(500).json({ error: 'Failed to look up approval status.' });
        return;
      }

      if (!data) {
        res.status(404).json({ error: 'Approval request not found in this workspace.' });
        return;
      }

      await admin
        .from('api_keys')
        .update({ last_used_at: new Date().toISOString() })
        .eq('id', keyRow.id)
        .eq('workspace_id', keyRow.workspace_id);

      res.json({
        id: data.id,
        run_id: data.run_id,
        agent_id: data.agent_id,
        tool_name: data.tool_name,
        requested_action: data.requested_action,
        status: data.status,
        decision: data.status,
        risk_level: data.risk_level,
        reviewer: data.reviewer,
        reviewer_note: data.reviewer_note ?? data.review_note ?? null,
        decided_at: data.decided_at,
        updated_at: data.updated_at,
      });
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Unexpected error.';
      console.error('[AgentPilot v1 Approvals] unexpected error:', sanitizeSupabaseConfigError(rawMsg));
      res.status(500).json({ error: 'Internal error while looking up approval status.' });
    }
  });
}
