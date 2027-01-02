// Pure rule-based fallback analyzer used ONLY when GEMINI_API_KEY is missing
// or the server-side /api/intelligence/analyze route is unreachable.
// Always labeled with isSimulatedFallback: true — never presented as live Gemini output.

import type {
  ExecutionStatus,
  IntelligenceAnalysisResult,
  RiskLevel,
} from '../types';

export interface AnalyzableRun {
  id: string;
  agentId: string;
  agentName: string;
  actionSummary: string;
  triggerSource: string;
  status: ExecutionStatus;
  riskLevel: RiskLevel;
  policyDecision: string;
  totalLatencyMs: number;
  estimatedCostUsd: number;
  permittedOutput: string;
  isSimulated?: boolean;
}

export interface AnalyzableEvent {
  stepNumber: number;
  eventType?: string;
  title: string;
  detail: string;
  toolName?: string;
  status?: ExecutionStatus;
  latencyMs: number;
  risk: RiskLevel;
  decision?: 'allow' | 'block' | 'escalate' | 'flag';
  tokens?: number;
  error?: string;
  metadata?: Record<string, string>;
}

export function buildRuleBasedFallbackAnalysis(
  run: AnalyzableRun,
  events: AnalyzableEvent[],
  reason = 'GEMINI_API_KEY not configured'
): IntelligenceAnalysisResult {
  const slowSteps = events.filter((ev) => ev.latencyMs >= 1000);
  const errorSteps = events.filter((ev) => Boolean(ev.error) || ev.status === 'failed' || ev.status === 'blocked');
  const toolSteps = events.filter((ev) => ev.toolName && ev.toolName !== 'guardrail.engine');
  const totalTokens = events.reduce((acc, ev) => acc + (typeof ev.tokens === 'number' ? ev.tokens : 0), 0);

  let score = 88;
  if (run.status === 'succeeded') score += 6;
  if (run.status === 'awaiting_approval' || run.status === 'pending_approval') score -= 12;
  if (run.status === 'blocked') score -= 24;
  if (run.status === 'failed') score -= 38;
  if (slowSteps.length > 0) score -= Math.min(20, slowSteps.length * 10);
  if (run.riskLevel === 'high') score -= 5;
  if (run.riskLevel === 'critical') score -= 10;
  const qualityScore = Math.max(0, Math.min(100, Math.round(score)));

  const statusLabel = run.status.replace(/_/g, ' ');
  const summary = `${run.agentName} executed "${run.actionSummary}" across ${events.length} recorded step${events.length === 1 ? '' : 's'} in ${run.totalLatencyMs} ms and ended with status "${statusLabel}" (estimated cost $${run.estimatedCostUsd.toFixed(4)}${totalTokens > 0 ? `, ${totalTokens} tokens` : ''}). ${
    slowSteps.length > 0
      ? `Latency spiked on ${slowSteps.map((s) => s.toolName || s.title).join(', ')}.`
      : 'No abnormal latency spikes were detected across step timings.'
  }`;

  let failureExplanation: string | null = null;
  if (run.status === 'blocked') {
    failureExplanation = `Execution was halted by deterministic policy evaluation: ${run.policyDecision}`;
  } else if (run.status === 'awaiting_approval' || run.status === 'pending_approval') {
    failureExplanation = `Execution paused at the Human Approval gate awaiting reviewer sign-off. ${run.policyDecision}`;
  } else if (run.status === 'failed') {
    const firstErr = errorSteps[0]?.error || errorSteps[0]?.detail || 'Step failure recorded.';
    failureExplanation = `Run failed during step execution: ${firstErr}`;
  } else if (slowSteps.length > 0) {
    const worst = [...slowSteps].sort((a, b) => b.latencyMs - a.latencyMs)[0];
    failureExplanation = `Soft latency slowdown detected on "${worst.toolName || worst.title}" (${worst.latencyMs} ms), contributing ${Math.round((worst.latencyMs / Math.max(run.totalLatencyMs, 1)) * 100)}% of total runtime.`;
  }

  const toolsMentioned = Array.from(new Set(toolSteps.map((t) => t.toolName).filter(Boolean)));
  const riskNotes = `Observed risk classification: ${run.riskLevel}. ${
    toolsMentioned.length > 0
      ? `Tools requested: ${toolsMentioned.join(', ')}. `
      : ''
  }Deterministic policy outcome: ${run.policyDecision}`;

  const recommendations: string[] = [];
  if (slowSteps.length > 0) {
    recommendations.push(
      `Profile or cache "${slowSteps[0].toolName || slowSteps[0].title}" (${slowSteps[0].latencyMs} ms) to keep end-to-end latency under 1,000 ms.`
    );
  }
  if (run.status === 'blocked') {
    recommendations.push(
      'Validate tool intent before dispatch so blocked requests fail fast with structured recovery guidance.'
    );
  }
  if (run.status === 'awaiting_approval' || run.status === 'pending_approval') {
    recommendations.push(
      'Confirm the reviewer note and narrow the guardrail policy scope if this workflow should be pre-authorized in Sandbox.'
    );
  }
  if (errorSteps.length > 0 && run.status === 'failed') {
    recommendations.push(
      'Add bounded retry logic with exponential backoff and explicit error classification on the failing step.'
    );
  }
  if (recommendations.length < 2) {
    recommendations.push(
      'Add this run scenario to an evaluation dataset to monitor latency and quality regressions across prompt revisions.'
    );
    recommendations.push(
      'Review redacted metadata fields periodically to confirm no sensitive identifiers appear in tool request payloads.'
    );
  }

  const scoreRationale = `Rule-based score starting at 88 adjusted for status (${statusLabel}), risk (${run.riskLevel}), and ${slowSteps.length} slow step${slowSteps.length === 1 ? '' : 's'}.`;

  return {
    summary,
    failureExplanation,
    qualityScore,
    scoreRationale,
    riskNotes,
    recommendations: recommendations.slice(0, 4),
    modelUsed: 'rule-based-fallback',
    isSimulatedFallback: true,
    fallbackReason: reason,
  };
}
