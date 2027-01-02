// Automatic redaction and chain-of-thought stripping prior to event persistence.

const STRIPPED_KEYS = new Set([
  'chain_of_thought',
  'chainofthought',
  'private_thought',
  'internal_monologue',
  'raw_reasoning',
  'thinking',
  'reasoning_content',
]);

const SENSITIVE_KEY_PATTERN =
  /(api[_-]?key|apikey|secret|token|password|passwd|authorization|bearer|cookie|service[_-]?role|sb_secret|private[_-]?key|client[_-]?secret|access[_-]?key|ssn|credit[_-]?card|card[_-]?number|cvv|routing[_-]?number|iban|account[_-]?number)/i;

const SECRET_VALUE_PATTERNS: Array<[RegExp, string]> = [
  [/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]'],
  [/\bap_(live|stg|test)_[A-Za-z0-9_-]{8,}\b/g, '[REDACTED_AGENTPILOT_KEY]'],
  [/\b(sk|pk|rk)_[A-Za-z0-9_-]{12,}\b/g, '[REDACTED_KEY]'],
  [/\bsb_(secret|publishable)_[A-Za-z0-9_-]{12,}\b/g, '[REDACTED_SUPABASE_KEY]'],
  [/\bAIza[0-9A-Za-z\-_]{20,}\b/g, '[REDACTED_API_KEY]'],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}\b/g, '[REDACTED_TOKEN]'],
  [/\beyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[REDACTED_JWT]'],
  [/\b\d{3}-\d{2}-\d{4}\b/g, '[REDACTED_SSN]'],
  [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[REDACTED_EMAIL]'],
  [/\b(?:\d[ -]*?){13,16}\b/g, '[REDACTED_NUMBER]'],
];

const MAX_DEPTH = 4;
const MAX_STRING_LEN = 320;
const MAX_ARRAY_LEN = 20;

export function redactString(input: string): string {
  let result = input;
  for (const [pattern, replacement] of SECRET_VALUE_PATTERNS) {
    result = result.replace(pattern, replacement);
  }
  if (result.length > MAX_STRING_LEN) {
    return `${result.slice(0, MAX_STRING_LEN)}…`;
  }
  return result;
}

function sanitizeValue(value: unknown, depth: number): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'boolean' || typeof value === 'number') return value;
  if (typeof value === 'string') return redactString(value);
  if (depth >= MAX_DEPTH) return '[TRUNCATED]';

  if (Array.isArray(value)) {
    return value.slice(0, MAX_ARRAY_LEN).map((item) => sanitizeValue(item, depth + 1));
  }

  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const normalized = k.toLowerCase();
      // Never persist private model chain-of-thought.
      if (STRIPPED_KEYS.has(normalized)) {
        continue;
      }
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = sanitizeValue(v, depth + 1);
      }
    }
    return out;
  }

  return String(value);
}

export function sanitizeMetadata(
  input: Record<string, unknown> | undefined | null
): Record<string, unknown> {
  if (!input || typeof input !== 'object') return {};
  return sanitizeValue(input, 0) as Record<string, unknown>;
}
