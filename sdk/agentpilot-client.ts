// Zero-dependency TypeScript SDK for integrating external agents with AgentPilot.
// Real governance happens strictly inside this integrated execution path via POST /api/v1/ingest.

export type GuardrailDecision = 'allow' | 'block' | 'require_approval';

export type AgentEventType =
  | 'agent_start'
  | 'model_call'
  | 'tool_request'
  | 'policy_check'
  | 'approval_gate'
  | 'completion'
  | 'error';

export type AgentEventStatus =
  | 'succeeded'
  | 'blocked'
  | 'awaiting_approval'
  | 'failed';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface AgentPilotClientConfig {
  baseUrl: string;
  apiKey: string;
  defaultEnvironment?: 'Production' | 'Staging' | 'Sandbox';
}

export interface IngestResponse {
  ok: boolean;
  run_id: string;
  event_id: string;
  step_number: number;
  decision: GuardrailDecision;
  approval_id: string | null;
  risk_level: RiskLevel;
  matched_policy_id: string | null;
  matched_policy_name: string | null;
  reason: string;
  redacted: boolean;
}

export interface ApprovalStatusResponse {
  id: string;
  run_id: string | null;
  agent_id: string;
  tool_name: string | null;
  requested_action: string;
  status: 'pending' | 'approved' | 'rejected';
  decision: 'pending' | 'approved' | 'rejected';
  risk_level: RiskLevel;
  reviewer: string | null;
  reviewer_note: string | null;
  decided_at: string | null;
  updated_at: string | null;
}

export interface StartRunInput {
  agentId: string;
  agentName?: string;
  runId?: string;
  title?: string;
  environment?: 'Production' | 'Staging' | 'Sandbox';
  metadata?: Record<string, unknown>;
}

export interface LogEventInput {
  runId: string;
  agentId: string;
  agentName?: string;
  eventType: AgentEventType;
  actionName: string;
  toolName?: string;
  status?: AgentEventStatus;
  latencyMs?: number;
  riskLevel?: RiskLevel;
  tokens?: number;
  estimatedCostUsd?: number;
  errorMessage?: string;
  detail?: string;
  metadata?: Record<string, unknown>;
}

export interface CheckAndLogActionInput {
  runId: string;
  agentId: string;
  agentName?: string;
  toolName: string;
  actionName?: string;
  riskLevel?: RiskLevel;
  latencyMs?: number;
  metadata?: Record<string, unknown>;
}

export class AgentPilotClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly defaultEnvironment: 'Production' | 'Staging' | 'Sandbox';

  constructor(config: AgentPilotClientConfig) {
    if (!config.baseUrl?.trim()) {
      throw new Error('AgentPilotClient requires baseUrl.');
    }
    if (!config.apiKey?.trim()) {
      throw new Error('AgentPilotClient requires apiKey.');
    }
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    this.apiKey = config.apiKey.trim();
    this.defaultEnvironment = config.defaultEnvironment ?? 'Production';
  }

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });

    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || `AgentPilot API error (HTTP ${res.status})`);
    }
    return data;
  }

  async startRun(input: StartRunInput): Promise<{ runId: string; event: IngestResponse }> {
    const runId =
      input.runId ??
      `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

    const event = await this.request<IngestResponse>('/api/v1/ingest', {
      method: 'POST',
      body: JSON.stringify({
        agent_id: input.agentId,
        agent_name: input.agentName ?? input.agentId,
        run_id: runId,
        environment: input.environment ?? this.defaultEnvironment,
        event_type: 'agent_start',
        action_name: input.title ?? 'Agent run started',
        title: input.title ?? 'Agent run started',
        status: 'succeeded',
        latency_ms: 0,
        metadata: input.metadata ?? {},
      }),
    });

    return { runId, event };
  }

  async logEvent(input: LogEventInput): Promise<IngestResponse> {
    return this.request<IngestResponse>('/api/v1/ingest', {
      method: 'POST',
      body: JSON.stringify({
        agent_id: input.agentId,
        agent_name: input.agentName ?? input.agentId,
        run_id: input.runId,
        environment: this.defaultEnvironment,
        event_type: input.eventType,
        tool_name: input.toolName,
        action_name: input.actionName,
        status: input.status ?? 'succeeded',
        latency_ms: input.latencyMs ?? 0,
        risk_level: input.riskLevel ?? 'low',
        tokens: input.tokens,
        estimated_cost_usd: input.estimatedCostUsd,
        error_message: input.errorMessage,
        detail: input.detail,
        metadata: input.metadata ?? {},
      }),
    });
  }

  /**
   * Sends a tool/action event to AgentPilot BEFORE executing a sensitive side effect.
   * Returns the deterministic guardrail decision (`allow` | `block` | `require_approval`).
   */
  async checkAndLogAction(input: CheckAndLogActionInput): Promise<{
    decision: GuardrailDecision;
    approvalId: string | null;
    reason: string;
    event: IngestResponse;
  }> {
    const event = await this.logEvent({
      runId: input.runId,
      agentId: input.agentId,
      agentName: input.agentName,
      eventType: 'tool_request',
      toolName: input.toolName,
      actionName: input.actionName ?? input.toolName,
      riskLevel: input.riskLevel ?? 'medium',
      latencyMs: input.latencyMs ?? 0,
      metadata: input.metadata ?? {},
    });

    return {
      decision: event.decision,
      approvalId: event.approval_id,
      reason: event.reason,
      event,
    };
  }

  async getApprovalStatus(approvalId: string): Promise<ApprovalStatusResponse> {
    return this.request<ApprovalStatusResponse>(
      `/api/v1/approvals/${encodeURIComponent(approvalId)}`,
      { method: 'GET' }
    );
  }

  /**
   * Polls GET /api/v1/approvals/:id until a human approves or rejects, or timeout expires.
   */
  async waitForApproval(
    approvalId: string,
    options?: { pollIntervalMs?: number; timeoutMs?: number }
  ): Promise<ApprovalStatusResponse> {
    const intervalMs = options?.pollIntervalMs ?? 3000;
    const timeoutMs = options?.timeoutMs ?? 120_000;
    const deadline = Date.now() + timeoutMs;

    while (Date.now() < deadline) {
      const current = await this.getApprovalStatus(approvalId);
      if (current.status === 'approved' || current.status === 'rejected') {
        return current;
      }
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    throw new Error(`Timed out waiting for approval decision on ${approvalId}`);
  }
}
