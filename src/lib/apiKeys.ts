// Browser-safe API key generation and SHA-256 hashing using Web Crypto.
// Only the SHA-256 hash and short display prefix are ever stored in Postgres.

const PREFIX_TAG = 'ap_live_';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export interface GeneratedApiKey {
  plaintextKey: string;
  keyPrefix: string;
  keyHash: string;
}

export async function sha256HexBrowser(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  return bytesToHex(new Uint8Array(digest));
}

export async function generateScopedApiKey(): Promise<GeneratedApiKey> {
  const entropy = new Uint8Array(24);
  globalThis.crypto.getRandomValues(entropy);
  const secretPart = bytesToHex(entropy);
  const plaintextKey = `${PREFIX_TAG}${secretPart}`;
  const keyPrefix = `${PREFIX_TAG}${secretPart.slice(0, 4)}…${secretPart.slice(-4)}`;
  const keyHash = await sha256HexBrowser(plaintextKey);
  return { plaintextKey, keyPrefix, keyHash };
}
