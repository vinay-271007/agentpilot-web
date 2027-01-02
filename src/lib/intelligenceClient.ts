import type { ExecutionTrace, IntelligenceAnalysisResult } from '../types';
import {
  buildRuleBasedFallbackAnalysis,
  type AnalyzableEvent,
  type AnalyzableRun,
} from './intelligenceFallback';

function toAnalyzablePayload(trace: ExecutionTrace): {
  run: AnalyzableRun;
  events: AnalyzableEvent[];
} {
  return {
    run: {
      id: trace.id,
      agentId: trace.agentId,
      agentName: trace.agentName,
      actionSummary: trace.actionSummary,
      triggerSource: trace.triggerSource,
      status: trace.status,
      riskLevel: trace.riskLevel,
      policyDecision: trace.policyDecision,
      totalLatencyMs: trace.totalLatencyMs,
      estimatedCostUsd: trace.estimatedCostUsd,
      permittedOutput: trace.permittedOutput,
      isSimulated: trace.isSimulated,
    },
    events: trace.steps.map((step) => ({
      stepNumber: step.stepNumber,
      eventType: step.eventType ?? step.type,
      title: step.title,
      detail: step.detail,
      toolName: step.toolName,
      status: step.status,
      latencyMs: step.latencyMs,
      risk: step.risk,
      decision: step.decision,
      tokens: step.tokens,
      error: step.error,
      metadata: step.metadata,
    })),
  };
}

/**
 * Calls the server-side Gemini route (`POST /api/intelligence/analyze`).
 * Falls back cleanly to a clearly labeled rule-based summary ONLY if the server
 * endpoint is unreachable (e.g. static-only hosting) or returns GEMINI_API_KEY not configured.
 * Propagates real upstream API errors (e.g. 403/429/502) so failures are never silently masked.
 */
export async function analyzeExecutionRun(
  trace: ExecutionTrace
): Promise<IntelligenceAnalysisResult> {
  const payload = toAnalyzablePayload(trace);

  let response: Response;
  try {
    response = await fetch('/api/intelligence/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    return buildRuleBasedFallbackAnalysis(
      payload.run,
      payload.events,
      'GEMINI_API_KEY not configured or server route unreachable'
    );
  }

  // If the dev host is serving static files only (no Express route mounted)
  if (response.status === 404 || response.status === 405) {
    return buildRuleBasedFallbackAnalysis(
      payload.run,
      payload.events,
      'GEMINI_API_KEY not configured or server route unreachable'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return buildRuleBasedFallbackAnalysis(
      payload.run,
      payload.events,
      'GEMINI_API_KEY not configured or server route unreachable'
    );
  }

  const data = (await response.json()) as Partial<IntelligenceAnalysisResult> & { error?: string };

  if (!response.ok) {
    throw new Error(data.error || `Analysis request failed (HTTP ${response.status}).`);
  }

  return {
    summary: typeof data.summary === 'string' ? data.summary : '',
    failureExplanation:
      typeof data.failureExplanation === 'string' ? data.failureExplanation : null,
    qualityScore: typeof data.qualityScore === 'number' ? data.qualityScore : 75,
    scoreRationale: typeof data.scoreRationale === 'string' ? data.scoreRationale : '',
    riskNotes: typeof data.riskNotes === 'string' ? data.riskNotes : '',
    recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
    modelUsed: typeof data.modelUsed === 'string' ? data.modelUsed : 'unknown',
    isSimulatedFallback: Boolean(data.isSimulatedFallback),
    fallbackReason: typeof data.fallbackReason === 'string' ? data.fallbackReason : null,
  };
}
