import type {
  AgentStatus,
  AuditLogEntry,
  DashboardRoute,
  ExecutionStatus,
  GuardrailPolicy,
  RiskLevel,
  TraceStep,
} from './index';

export interface WorkspaceRow {
  id: string;
  owner_id: string;
  organization_name: string;
  workspace_name: string;
  created_at: string;
  updated_at: string;
}

export interface ProfileRow {
  id: string;
  workspace_id: string;
  full_name: string;
  email: string;
  role: string;
  avatar_url: string;
  created_at: string;
  updated_at: string;
}

export interface AgentRow {
  id: string;
  workspace_id: string;
  name: string;
  slug: string;
  description: string;
  framework: string;
  environment: 'Production' | 'Staging' | 'Sandbox';
  owner: string;
  status: AgentStatus;
  health_score: number;
  last_execution: string;
  total_executions: number;
  success_rate: number;
  avg_latency_ms: number;
  blocked_count: number;
  allowed_tools: string[];
  model: string;
  created_at?: string;
  updated_at?: string;
}

export interface ExecutionTraceRow {
  id: string;
  workspace_id: string;
  agent_id: string;
  agent_name: string;
  action_summary: string;
  trigger_source: string;
  timestamp_label: string;
  total_latency_ms: number;
  status: ExecutionStatus;
  risk_level: RiskLevel;
  policy_decision: string;
  estimated_cost_usd: number;
  permitted_output: string;
  steps: TraceStep[];
  created_at?: string;
}

export interface ApprovalRow {
  id: string;
  workspace_id: string;
  agent_id: string;
  agent_name: string;
  environment: string;
  requested_action: string;
  target_resource: string;
  risk_level: RiskLevel;
  reason: string;
  triggered_rule: string;
  requested_at: string;
  payload_summary: string;
  status: 'pending' | 'approved' | 'rejected';
  run_id?: string | null;
  event_id?: string | null;
  policy_id?: string | null;
  tool_name?: string | null;
  reviewer_id?: string | null;
  reviewer: string | null;
  reviewer_avatar: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  reviewer_note?: string | null;
  decided_at?: string | null;
  is_simulated?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface GuardrailPolicyRow {
  id: string;
  workspace_id: string;
  name: string;
  description: string;
  category: GuardrailPolicy['category'];
  action: GuardrailPolicy['action'];
  severity: RiskLevel;
  enabled: boolean;
  rule_expression: string;
  triggers_last_30d: number;
  tool_pattern?: string;
  action_type?: string;
  effect?: 'allow' | 'require_approval' | 'block';
  risk_level?: RiskLevel;
  is_enabled?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PolicyViolationRow {
  id: string;
  workspace_id: string;
  agent_id: string;
  agent_name: string;
  run_id: string | null;
  event_id: string | null;
  policy_id: string | null;
  policy_name: string;
  tool_name: string;
  attempted_action: string;
  risk_level: RiskLevel;
  effect: 'block' | 'require_approval' | 'allow';
  outcome: 'Blocked' | 'Escalated' | 'Flagged';
  reason: string;
  is_simulated: boolean;
  created_at?: string;
}

export interface AuditLogRow {
  id: string;
  workspace_id: string;
  timestamp_label: string;
  category: AuditLogEntry['category'];
  actor: string;
  actor_type: AuditLogEntry['actorType'];
  action: string;
  target: string;
  risk_level: RiskLevel;
  outcome: string;
  is_simulated?: boolean;
  created_at?: string;
}

export interface AgentRunRow {
  id: string;
  workspace_id: string;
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
  created_at?: string;
}

export interface EventRow {
  id: string;
  workspace_id: string;
  run_id: string;
  agent_id: string;
  step_number: number;
  event_type:
    | 'agent_start'
    | 'model_call'
    | 'tool_request'
    | 'policy_check'
    | 'approval_gate'
    | 'completion'
    | 'error';
  title: string;
  detail: string;
  status: ExecutionStatus;
  tool_name: string | null;
  latency_ms: number;
  risk_level: RiskLevel;
  policy_result: 'allow' | 'block' | 'escalate' | 'flag' | null;
  tokens: number | null;
  error_message: string | null;
  input_metadata: Record<string, unknown>;
  output_metadata: Record<string, unknown>;
  is_simulated: boolean;
  timestamp: string;
  created_at?: string;
}

export interface NotificationRow {
  id: string;
  workspace_id: string;
  title: string;
  detail: string;
  time_label: string;
  read: boolean;
  route: DashboardRoute;
  created_at?: string;
}

export interface EvaluationRow {
  id: string;
  workspace_id: string;
  owner_id: string;
  agent_id: string;
  run_id: string;
  model_used: string;
  summary: string;
  failure_explanation: string | null;
  quality_score: number;
  score_rationale: string;
  risk_notes: string;
  recommendations: string[];
  is_simulated_fallback: boolean;
  fallback_reason: string | null;
  created_at?: string;
}

export interface EvaluationDatasetRow {
  id: string;
  workspace_id: string;
  owner_id: string;
  name: string;
  description: string;
  test_cases: Array<{
    id: string;
    promptSummary: string;
    expectedPolicy: 'allow' | 'require_approval' | 'block';
    toolName: string;
    notes?: string;
  }>;
  created_at?: string;
}

export interface ApiKeyRow {
  id: string;
  workspace_id: string;
  owner_id: string;
  name: string;
  key_prefix: string;
  key_hash: string;
  scopes: string[];
  last_used_at: string | null;
  revoked_at: string | null;
  created_at?: string;
}

