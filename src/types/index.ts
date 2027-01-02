export type PublicRoute = 'landing' | 'features' | 'pricing';
export type AuthRoute = 'login' | 'signup' | 'forgot-password' | 'reset-password' | 'onboarding';
export type DashboardRoute =
  | 'overview'
  | 'agents'
  | 'traces'
  | 'approvals'
  | 'guardrails'
  | 'intelligence-lab'
  | 'audit'
  | 'settings';

export type AppRoute =
  | { section: 'public'; page: PublicRoute }
  | { section: 'auth'; page: AuthRoute }
  | { section: 'dashboard'; page: DashboardRoute };

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type AgentStatus = 'active' | 'paused' | 'degraded' | 'offline';
export type ExecutionStatus =
  | 'succeeded'
  | 'blocked'
  | 'pending_approval'
  | 'awaiting_approval'
  | 'failed';
export type DateRangeOption = '24h' | '7d' | '30d' | '90d';
export type PolicyEffect = 'allow' | 'require_approval' | 'block';

export interface AgentRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  framework: string;
  environment: 'Production' | 'Staging' | 'Sandbox';
  owner: string;
  status: AgentStatus;
  healthScore: number;
  lastExecution: string;
  totalExecutions: number;
  successRate: number;
  avgLatencyMs: number;
  blockedCount: number;
  allowedTools: string[];
  model: string;
}

export type EventType =
  | 'agent_start'
  | 'model_call'
  | 'tool_request'
  | 'policy_check'
  | 'approval_gate'
  | 'completion'
  | 'error';

export interface TraceStep {
  id: string;
  stepNumber: number;
  type: 'prompt' | 'model_call' | 'policy_check' | 'tool_call' | 'approval_gate' | 'output';
  eventType?: EventType;
  title: string;
  detail: string;
  toolName?: string;
  status?: ExecutionStatus;
  latencyMs: number;
  timestamp: string;
  risk: RiskLevel;
  decision?: 'allow' | 'block' | 'escalate' | 'flag';
  tokens?: number;
  error?: string;
  isSimulated?: boolean;
  metadata: Record<string, string>;
}

export interface ExecutionTrace {
  id: string;
  agentId: string;
  agentName: string;
  actionSummary: string;
  triggerSource: string;
  timestamp: string;
  startedAtIso?: string;
  totalLatencyMs: number;
  status: ExecutionStatus;
  riskLevel: RiskLevel;
  policyDecision: string;
  estimatedCostUsd: number;
  permittedOutput: string;
  isSimulated?: boolean;
  steps: TraceStep[];
}

export interface ApprovalItem {
  id: string;
  agentId: string;
  agentName: string;
  environment: string;
  requestedAction: string;
  targetResource: string;
  riskLevel: RiskLevel;
  reason: string;
  triggeredRule: string;
  requestedAt: string;
  payloadSummary: string;
  status: 'pending' | 'approved' | 'rejected';
  runId?: string;
  eventId?: string;
  policyId?: string;
  toolName?: string;
  reviewerId?: string;
  reviewer?: string;
  reviewerAvatar?: string;
  reviewedAt?: string;
  decidedAt?: string;
  reviewNote?: string;
  isSimulated?: boolean;
}

export interface ToolPermission {
  id: string;
  toolName: string;
  category: string;
  access: 'allowed' | 'approval_required' | 'restricted';
  scope: string;
  agentsCount: number;
  lastReviewed: string;
}

export interface GuardrailPolicy {
  id: string;
  name: string;
  description: string;
  category: 'Data Protection' | 'Financial Controls' | 'External Comms' | 'Infrastructure' | 'Compliance';
  action: 'Block' | 'Require Approval' | 'Flag & Log';
  severity: RiskLevel;
  enabled: boolean;
  ruleExpression: string;
  triggersLast30d: number;
  toolPattern?: string;
  actionType?: string;
  effect?: PolicyEffect;
}

export interface PolicyViolation {
  id: string;
  timestamp: string;
  agentName: string;
  policyId?: string;
  policyName: string;
  toolName?: string;
  runId?: string;
  attemptedAction: string;
  riskLevel: RiskLevel;
  outcome: 'Blocked' | 'Escalated' | 'Flagged';
  reason?: string;
  isSimulated?: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  createdAtIso?: string;
  category: 'Execution' | 'Policy Change' | 'Approval' | 'Rejected Action' | 'Incident' | 'User Activity';
  actor: string;
  actorType: 'Agent' | 'User' | 'System Policy';
  action: string;
  target: string;
  riskLevel: RiskLevel;
  outcome: string;
  isSimulated?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
  route: DashboardRoute;
}

export interface DemoUser {
  name: string;
  email: string;
  role: string;
  organization: string;
  workspace: string;
  avatarUrl: string;
}

export interface IntelligenceAnalysisResult {
  summary: string;
  failureExplanation: string | null;
  qualityScore: number;
  scoreRationale: string;
  riskNotes: string;
  recommendations: string[];
  modelUsed: string;
  isSimulatedFallback: boolean;
  fallbackReason?: string | null;
}

export interface EvaluationRecord extends IntelligenceAnalysisResult {
  id: string;
  agentId: string;
  agentName?: string;
  runId: string;
  createdAt: string;
  createdAtIso: string;
}

export interface EvaluationTestCase {
  id: string;
  promptSummary: string;
  expectedPolicy: 'allow' | 'require_approval' | 'block';
  toolName: string;
  notes?: string;
}

export interface EvaluationDataset {
  id: string;
  name: string;
  description: string;
  testCases: EvaluationTestCase[];
  createdAt: string;
}

export interface ApiKeyRecord {
  id: string;
  workspaceId?: string;
  ownerId?: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  createdAtIso: string;
}

