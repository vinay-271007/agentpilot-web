// Pure, deterministic guardrail policy evaluator (NO LLM calls).
// Priority order: block > require_approval > allow.

import type { GuardrailPolicy, PolicyEffect, RiskLevel } from '../types';

export interface PolicyEvaluationRequest {
  toolName: string;
  actionType?: string;
  defaultRisk?: RiskLevel;
}

export interface PolicyEvaluationDecision {
  decision: PolicyEffect;
  risk_level: RiskLevel;
  matched_policy_id: string | null;
  matched_policy_name: string | null;
  reason: string;
}

const EFFECT_PRIORITY: Record<PolicyEffect, number> = {
  allow: 1,
  require_approval: 2,
  block: 3,
};

const RISK_PRIORITY: Record<RiskLevel, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

export function inferPolicyEffect(policy: GuardrailPolicy): PolicyEffect {
  if (policy.effect === 'block' || policy.effect === 'require_approval' || policy.effect === 'allow') {
    return policy.effect;
  }
  if (policy.action === 'Block') return 'block';
  if (policy.action === 'Require Approval') return 'require_approval';
  return 'allow';
}

export function effectToLegacyAction(effect: PolicyEffect): GuardrailPolicy['action'] {
  switch (effect) {
    case 'block':
      return 'Block';
    case 'require_approval':
      return 'Require Approval';
    case 'allow':
      return 'Flag & Log';
  }
}

/**
 * ReDoS-safe wildcard pattern matcher supporting `*` (any sequence) and `?` (single char).
 * Case-insensitive exact/glob matching only — never executes arbitrary regexes from user input.
 */
export function matchesToolPattern(toolName: string, rawPattern: string): boolean {
  const tool = toolName.trim().toLowerCase();
  const pattern = rawPattern.trim().toLowerCase();
  if (!pattern || pattern === '*') return true;
  if (!pattern.includes('*') && !pattern.includes('?')) {
    return tool === pattern;
  }
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  const globRegex = new RegExp(`^${escaped.replace(/\*/g, '.*').replace(/\?/g, '.')}$`, 'i');
  return globRegex.test(tool);
}

/**
 * Deterministically evaluates an incoming agent tool request against active policies.
 * Conflict resolution: block > require_approval > allow, breaking ties by highest risk level.
 */
export function evaluateActionPolicy(
  request: PolicyEvaluationRequest,
  policies: GuardrailPolicy[]
): PolicyEvaluationDecision {
  const reqTool = request.toolName.trim();
  const reqActionType = (request.actionType ?? 'tool_call').trim().toLowerCase();

  const matching = policies
    .filter((p) => p.enabled)
    .filter((p) => {
      const pattern = p.toolPattern?.trim() || '*';
      if (!matchesToolPattern(reqTool, pattern)) return false;
      const pAction = (p.actionType ?? '*').trim().toLowerCase();
      if (pAction && pAction !== '*' && pAction !== reqActionType) return false;
      return true;
    })
    .map((policy) => ({
      policy,
      effect: inferPolicyEffect(policy),
      risk: policy.severity,
    }));

  if (matching.length === 0) {
    return {
      decision: 'allow',
      risk_level: request.defaultRisk ?? 'low',
      matched_policy_id: null,
      matched_policy_name: null,
      reason: `No active guardrail policy matched "${reqTool}". Defaulted to allow (simulated evaluation).`,
    };
  }

  matching.sort((a, b) => {
    const effDiff = EFFECT_PRIORITY[b.effect] - EFFECT_PRIORITY[a.effect];
    if (effDiff !== 0) return effDiff;
    return RISK_PRIORITY[b.risk] - RISK_PRIORITY[a.risk];
  });

  const winner = matching[0];
  const decisionVerb =
    winner.effect === 'block'
      ? 'Blocked'
      : winner.effect === 'require_approval'
        ? 'Paused for human approval'
        : 'Allowed';

  return {
    decision: winner.effect,
    risk_level: winner.risk,
    matched_policy_id: winner.policy.id,
    matched_policy_name: winner.policy.name,
    reason: `${decisionVerb} by policy "${winner.policy.name}" matching tool pattern "${
      winner.policy.toolPattern || '*'
    }".`,
  };
}

export function buildStarterPolicies(): GuardrailPolicy[] {
  return [
    {
      id: 'pol-starter-refund-block',
      name: 'Block Autonomous Wire Refunds',
      description: 'Prevents agents from autonomously executing refund payouts without explicit backend authorization.',
      category: 'Financial Controls',
      action: 'Block',
      effect: 'block',
      severity: 'critical',
      enabled: true,
      toolPattern: 'payments.refund*',
      actionType: 'tool_call',
      ruleExpression: 'effect=block WHERE tool_name MATCHES "payments.refund*"',
      triggersLast30d: 0,
    },
    {
      id: 'pol-starter-send-email',
      name: 'Require Approval for Outbound Email',
      description: 'Pauses outbound email tool calls inside the simulated pipeline until a human reviewer approves or rejects.',
      category: 'External Comms',
      action: 'Require Approval',
      effect: 'require_approval',
      severity: 'high',
      enabled: true,
      toolPattern: 'send_email',
      actionType: 'tool_call',
      ruleExpression: 'effect=require_approval WHERE tool_name MATCHES "send_email"',
      triggersLast30d: 0,
    },
    {
      id: 'pol-starter-db-drop',
      name: 'Require Approval for Schema Drops',
      description: 'Gates destructive database schema operations behind human review.',
      category: 'Infrastructure',
      action: 'Require Approval',
      effect: 'require_approval',
      severity: 'critical',
      enabled: true,
      toolPattern: 'db.drop*',
      actionType: 'tool_call',
      ruleExpression: 'effect=require_approval WHERE tool_name MATCHES "db.drop*"',
      triggersLast30d: 0,
    },
    {
      id: 'pol-starter-kb-read',
      name: 'Allow Read-Only Knowledge Base Search',
      description: 'Permits low-risk internal knowledge base lookups without human friction.',
      category: 'Data Protection',
      action: 'Flag & Log',
      effect: 'allow',
      severity: 'low',
      enabled: true,
      toolPattern: 'kb.search',
      actionType: 'tool_call',
      ruleExpression: 'effect=allow WHERE tool_name MATCHES "kb.search"',
      triggersLast30d: 0,
    },
  ];
}
