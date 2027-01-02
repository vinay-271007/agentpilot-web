import { describe, expect, it } from 'vitest';
import { generateScopedApiKey, sha256HexBrowser } from '../src/lib/apiKeys.ts';
import {
  parseBearerAuthorizationHeader,
  sha256Hex,
  validateIngestPayload,
} from '../server/ingestRoutes.ts';

describe('API key generation and SHA-256 hashing', () => {
  it('generates ap_live_ keys with masked prefix and matching SHA-256 hash', async () => {
    const key = await generateScopedApiKey();

    expect(key.plaintextKey.startsWith('ap_live_')).toBe(true);
    expect(key.plaintextKey.length).toBe('ap_live_'.length + 48);
    expect(key.keyPrefix.startsWith('ap_live_')).toBe(true);
    expect(key.keyPrefix.includes('…')).toBe(true);
    expect(key.keyPrefix).not.toBe(key.plaintextKey);
    expect(key.keyHash).toMatch(/^[0-9a-f]{64}$/);

    // Browser Web Crypto hash must match Node crypto hash exactly
    const browserDigest = await sha256HexBrowser(key.plaintextKey);
    const serverDigest = sha256Hex(key.plaintextKey);
    expect(browserDigest).toBe(key.keyHash);
    expect(serverDigest).toBe(key.keyHash);
  });

  it('produces unique keys on successive calls', async () => {
    const a = await generateScopedApiKey();
    const b = await generateScopedApiKey();
    expect(a.plaintextKey).not.toBe(b.plaintextKey);
    expect(a.keyHash).not.toBe(b.keyHash);
  });
});

describe('parseBearerAuthorizationHeader', () => {
  it('accepts valid Bearer headers case-insensitively', () => {
    const token = 'ap_live_0123456789abcdef0123456789abcdef';
    expect(parseBearerAuthorizationHeader(`Bearer ${token}`)).toBe(token);
    expect(parseBearerAuthorizationHeader(`bearer   ${token} `)).toBe(token);
  });

  it('rejects missing, malformed, or too-short headers', () => {
    expect(parseBearerAuthorizationHeader(undefined)).toBeNull();
    expect(parseBearerAuthorizationHeader('')).toBeNull();
    expect(parseBearerAuthorizationHeader('Basic abc1234567890123456')).toBeNull();
    expect(parseBearerAuthorizationHeader('Bearer short')).toBeNull();
  });
});

describe('validateIngestPayload', () => {
  it('accepts valid structured telemetry and redacts metadata secrets', () => {
    const result = validateIngestPayload({
      agent_id: 'billing-agent-prod',
      agent_name: 'Billing Support Agent',
      run_id: 'run-ext-001',
      event_type: 'tool_call',
      tool_name: 'payments.refund',
      action_name: 'Refund order #1042',
      status: 'completed',
      risk_level: 'high',
      latency_ms: 145.6,
      estimated_cost_usd: 0.004,
      tokens: 210,
      metadata: {
        order_id: '1042',
        chain_of_thought: 'must be stripped',
        api_key: 'ap_live_secretvalue12345678',
      },
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.agentId).toBe('billing-agent-prod');
    expect(result.data.runId).toBe('run-ext-001');
    expect(result.data.eventType).toBe('tool_request');
    expect(result.data.incomingStatus).toBe('succeeded');
    expect(result.data.defaultRisk).toBe('high');
    expect(result.data.latencyMs).toBe(146);
    expect(result.data.safeMetadata).toEqual({
      order_id: '1042',
      api_key: '[REDACTED]',
    });
  });

  it('rejects missing or unsafe agent_id / run_id values', () => {
    expect(validateIngestPayload({}).ok).toBe(false);
    expect(validateIngestPayload({ agent_id: 'ok-agent' }).ok).toBe(false);
    expect(
      validateIngestPayload({ agent_id: 'bad agent; DROP TABLE', run_id: 'r-1' }).ok
    ).toBe(false);
  });

  it('clamps invalid or out-of-range numeric fields safely', () => {
    const result = validateIngestPayload({
      agent_id: 'agent-1',
      run_id: 'run-1',
      latency_ms: -50,
      estimated_cost_usd: 999999,
      tokens: -10,
      environment: 'InvalidEnv',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.latencyMs).toBe(0);
    expect(result.data.estimatedCostUsd).toBe(10_000);
    expect(result.data.tokens).toBe(0);
    expect(result.data.environment).toBe('Production');
  });
});
