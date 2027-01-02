import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

function isValidSupabaseUrl(value: string): boolean {
  if (!value || value.includes('YOUR_SUPABASE') || value.includes('MY_SUPABASE')) {
    return false;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:') {
      return true;
    }
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

function isValidAnonKey(value: string): boolean {
  return (
    value.length > 20 &&
    !value.startsWith('sb_secret_') &&
    !value.includes('YOUR_SUPABASE') &&
    !value.includes('MY_SUPABASE')
  );
}

export const isSecretKeyMisconfigured = rawAnonKey.startsWith('sb_secret_');

export const isSupabaseConfigured =
  isValidSupabaseUrl(rawUrl) && isValidAnonKey(rawAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function formatSupabaseAuthError(message: string | undefined, fallback: string): string {
  const msg = (message ?? '').trim();
  if (!msg) return fallback;
  if (/invalid api key/i.test(msg)) {
    return 'Supabase rejected VITE_SUPABASE_ANON_KEY as invalid. Copy the exact Publishable key (sb_publishable_...) or legacy anon public key (eyJ...) from Supabase Dashboard → Project Settings → API Keys for the same project as VITE_SUPABASE_URL, update the secret in AI Studio, and refresh.';
  }
  if (/token has expired|otp_expired|token is invalid|invalid token|invalid otp|code.*invalid|code.*expired/i.test(msg)) {
    return 'That 6-digit code is invalid or has expired. Check the latest email or request a new code.';
  }
  if (/rate limit|over_email_send_rate_limit|too many requests|for security purposes|429/i.test(msg)) {
    return 'Too many code requests in a short time. Please wait a minute before trying again.';
  }
  if (/signups not allowed for otp|user not found/i.test(msg)) {
    return 'No account was found for that email address. Double-check for typos or create an account first.';
  }
  if (/email not confirmed/i.test(msg)) {
    return 'Your email is not verified yet. Enter the 6-digit code sent to your inbox (or request a new one) to activate your account.';
  }
  if (/user already registered/i.test(msg)) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (/signups not allowed/i.test(msg)) {
    return 'New sign-ups are disabled in your Supabase Auth settings. Enable Email Sign-Ups in Supabase Dashboard → Authentication → Providers.';
  }
  if (/failed to fetch|networkerror|network request failed|load failed/i.test(msg)) {
    return 'Network error while contacting authentication servers. Check your connection and try again.';
  }
  return msg;
}
