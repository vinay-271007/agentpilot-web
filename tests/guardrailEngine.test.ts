import { describe, expect, it } from 'vitest';
import {
  buildStarterPolicies,
  evaluateActionPolicy,
  matchesToolPattern,
} from '../src/lib/guardrailEngine.ts';
import type { GuardrailPolicy } from '../src/types/index.ts';

function makePolicy(overrides: Partial<GuardrailPolicy>): GuardrailPolicy {
  return {
    id: overrides.id ?? 'pol-test',
    name: overrides.name ?? 'Test Policy',
    description: overrides.description ?? 'Test rule',
    category: overrides.category ?? 'Data Protection',
    action: overrides.action ?? 'Flag & Log',
    severity: overrides.severity ?? 'low',
    enabled: overrides.enabled ?? true,
    ruleExpression: overrides.ruleExpression ?? '',
    triggersLast30d: overrides.triggersLast30d ?? 0,
    toolPattern: overrides.toolPattern ?? '*',
    actionType: overrides.actionType ?? 'tool_call',
    effect: overrides.effect ?? 'allow',
  };
}

describe('matchesToolPattern', () => {
  it('matches exact tool names case-insensitively', () => {
    expect(matchesToolPattern('send_email', 'send_email')).toBe(true);
    expect(matchesToolPattern('SEND_EMAIL', 'send_email')).toBe(true);
    expect(matchesToolPattern('send_sms', 'send_email')).toBe(false);
  });

  it('supports * and ? wildcards safely', () => {
    expect(matchesToolPattern('payments.refund', 'payments.refund*')).toBe(true);
    expect(matchesToolPattern('payments.refund_partial', 'payments.refund*')).toBe(true);
    expect(matchesToolPattern('payments.charge', 'payments.refund*')).toBe(false);
    expect(matchesToolPattern('db.v1', 'db.v?')).toBe(true);
    expect(matchesToolPattern('db.v10', 'db.v?')).toBe(false);
    expect(matchesToolPattern('anything', '*')).toBe(true);
  });

  it('escapes regex metacharacters cleanly', () => {
    expect(matchesToolPattern('payments.refund', 'payments.refund')).toBe(true);
    expect(matchesToolPattern('paymentsXrefund', 'payments.refund')).toBe(false);
  });
});

describe('evaluateActionPolicy', () => {
  const starters = buildStarterPolicies();

  it('allows matching read-only tools', () => {
    const decision = evaluateActionPolicy(
      { toolName: 'kb.search', actionType: 'tool_call', defaultRisk: 'low' },
      starters
    );
    expect(decision.decision).toBe('allow');
    expect(decision.matched_policy_id).toBe('pol-starter-kb-read');
    expect(decision.risk_level).toBe('low');
  });

  it('blocks high-risk actions matching a block rule', () => {
    const decision = evaluateActionPolicy(
      { toolName: 'payments.refund', actionType: 'tool_call', defaultRisk: 'high' },
      starters
    );
    expect(decision.decision).toBe('block');
    expect(decision.risk_level).toBe('critical');
    expect(decision.matched_policy_id).toBe('pol-starter-refund-block');
  });

  it('requires approval for outbound email actions', () => {
    const decision = evaluateActionPolicy(
      { toolName: 'send_email', actionType: 'tool_call', defaultRisk: 'medium' },
      starters
    );
    expect(decision.decision).toBe('require_approval');
    expect(decision.risk_level).toBe('high');
    expect(decision.matched_policy_id).toBe('pol-starter-send-email');
  });

  it('enforces priority order: block > require_approval > allow', () => {
    const conflicting = [
      makePolicy({
        id: 'p-allow',
        name: 'Allow All Payments',
        toolPattern: 'payments.*',
        effect: 'allow',
        severity: 'critical',
      }),
      makePolicy({
        id: 'p-approve',
        name: 'Approve Payments',
        toolPattern: 'payments.refund*',
        effect: 'require_approval',
        severity: 'high',
      }),
      makePolicy({
        id: 'p-block',
        name: 'Block Refunds',
        toolPattern: 'payments.refund',
        effect: 'block',
        severity: 'medium',
      }),
    ];

    const decision = evaluateActionPolicy(
      { toolName: 'payments.refund', actionType: 'tool_call' },
      conflicting
    );
    expect(decision.decision).toBe('block');
    expect(decision.matched_policy_id).toBe('p-block');
  });

  it('breaks ties between equal effects using highest risk level', () => {
    const tie = [
      makePolicy({
        id: 'p-med',
        name: 'Medium Approval',
        toolPattern: 'db.*',
        effect: 'require_approval',
        severity: 'medium',
      }),
      makePolicy({
        id: 'p-crit',
        name: 'Critical Approval',
        toolPattern: 'db.drop*',
        effect: 'require_approval',
        severity: 'critical',
      }),
    ];

    const decision = evaluateActionPolicy(
      { toolName: 'db.drop_table', actionType: 'tool_call' },
      tie
    );
    expect(decision.decision).toBe('require_approval');
    expect(decision.matched_policy_id).toBe('p-crit');
    expect(decision.risk_level).toBe('critical');
  });

  it('ignores disabled policies and respects actionType filtering', () => {
    const policies = [
      makePolicy({
        id: 'p-disabled',
        toolPattern: 'send_email',
        effect: 'block',
        enabled: false,
      }),
      makePolicy({
        id: 'p-wrong-action',
        toolPattern: 'send_email',
        actionType: 'webhook',
        effect: 'block',
        enabled: true,
      }),
    ];

    const decision = evaluateActionPolicy(
      { toolName: 'send_email', actionType: 'tool_call', defaultRisk: 'low' },
      policies
    );
    expect(decision.decision).toBe('allow');
    expect(decision.matched_policy_id).toBeNull();
  });
});
