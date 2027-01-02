import { describe, expect, it } from 'vitest';
import { redactString, sanitizeMetadata } from '../src/lib/redaction.ts';

describe('redactString', () => {
  it('redacts AgentPilot API keys (ap_live_, ap_stg_, ap_test_)', () => {
    expect(redactString('using ap_live_0123456789abcdef01234567')).toBe(
      'using [REDACTED_AGENTPILOT_KEY]'
    );
    expect(redactString('staging ap_stg_abcdef1234567890')).toBe(
      'staging [REDACTED_AGENTPILOT_KEY]'
    );
    expect(redactString('test ap_test_1234567890abcdef')).toBe(
      'test [REDACTED_AGENTPILOT_KEY]'
    );
  });

  it('redacts Bearer tokens and common API key formats', () => {
    expect(redactString('Authorization: Bearer super_secret_token_value')).toBe(
      'Authorization: Bearer [REDACTED]'
    );
    expect(redactString('key=sk_live_1234567890abcdef')).toBe('key=[REDACTED_KEY]');
    expect(redactString('sb=sb_secret_abcdefghijklmnop1234')).toBe(
      'sb=[REDACTED_SUPABASE_KEY]'
    );
    expect(redactString('google=AIzaSyDummyKey123456789012345')).toBe(
      'google=[REDACTED_API_KEY]'
    );
  });

  it('redacts JWTs, emails, and SSNs', () => {
    const fakeJwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.signaturePart';
    expect(redactString(`token ${fakeJwt}`)).toBe('token [REDACTED_JWT]');
    expect(redactString('sent to alice@example.com')).toBe('sent to [REDACTED_EMAIL]');
    expect(redactString('ssn 123-45-6789')).toBe('ssn [REDACTED_SSN]');
  });

  it('truncates excessively long strings', () => {
    const long = 'a'.repeat(500);
    const out = redactString(long);
    expect(out.length).toBeLessThanOrEqual(321);
    expect(out.endsWith('…')).toBe(true);
  });
});

describe('sanitizeMetadata', () => {
  it('strips private chain-of-thought keys completely', () => {
    const cleaned = sanitizeMetadata({
      order_id: '1042',
      chain_of_thought: 'internal reasoning',
      thinking: 'private scratchpad',
      reasoning_content: 'hidden tokens',
      internal_monologue: 'do not store',
    });

    expect(cleaned).toEqual({ order_id: '1042' });
    expect('chain_of_thought' in cleaned).toBe(false);
    expect('thinking' in cleaned).toBe(false);
    expect('reasoning_content' in cleaned).toBe(false);
    expect('internal_monologue' in cleaned).toBe(false);
  });

  it('masks sensitive key names and nested secret values', () => {
    const cleaned = sanitizeMetadata({
      api_key: 'should-be-masked',
      authorization: 'Bearer abcdef',
      nested: {
        password: 'hunter2',
        note: 'leaked ap_live_abcdef0123456789',
        safe: 42,
      },
    });

    expect(cleaned.api_key).toBe('[REDACTED]');
    expect(cleaned.authorization).toBe('[REDACTED]');
    expect(cleaned.nested).toEqual({
      password: '[REDACTED]',
      note: 'leaked [REDACTED_AGENTPILOT_KEY]',
      safe: 42,
    });
  });

  it('handles null/undefined input safely', () => {
    expect(sanitizeMetadata(null)).toEqual({});
    expect(sanitizeMetadata(undefined)).toEqual({});
  });
});
