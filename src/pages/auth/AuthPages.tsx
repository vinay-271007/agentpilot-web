import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Info, Mail } from 'lucide-react';
import { AuthRoute } from '../../types';
import { BrandLogo } from '../../components/brand/BrandLogo';
import { DemoNotice } from '../../components/ui/DemoNotice';
import { OtpCodeInput } from '../../components/auth/OtpCodeInput';
import {
  formatSupabaseAuthError,
  isSecretKeyMisconfigured,
  isSupabaseConfigured,
  supabase,
} from '../../lib/supabase';

interface AuthPagesProps {
  page: AuthRoute;
  initialError?: string | null;
  onClearInitialError?: () => void;
  onNavigateAuth: (page: AuthRoute) => void;
  onBackToPublic: () => void;
  onEnterDashboard: (orgName?: string, workspaceName?: string) => void;
  onAuthenticatedSession?: (authUser: {
    id: string;
    email?: string;
    user_metadata?: Record<string, unknown>;
  }) => void;
}

const RESEND_COOLDOWN_SECONDS = 60;

export const AuthPages: React.FC<AuthPagesProps> = ({
  page,
  initialError = null,
  onClearInitialError,
  onNavigateAuth,
  onBackToPublic,
  onEnterDashboard,
  onAuthenticatedSession,
}) => {
  const [email, setEmail] = useState(
    isSupabaseConfigured ? '' : 'maya.patel@northstar.example'
  );
  const [fullName, setFullName] = useState(isSupabaseConfigured ? '' : 'Maya Patel');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [orgName, setOrgName] = useState('Northstar Financial');
  const [workspaceName, setWorkspaceName] = useState('Production Governance');
  const [primaryGoal, setPrimaryGoal] = useState('Governance & approvals');
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [showResendConfirmation, setShowResendConfirmation] = useState(
    Boolean(initialError && /resend|expired|verify/i.test(initialError))
  );
  const [loginWithOtp, setLoginWithOtp] = useState(false);
  const [otpMode, setOtpMode] = useState<'signup' | 'email' | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const resetMessages = () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setShowResendConfirmation(false);
    onClearInitialError?.();
  };

  const openOtpScreen = (mode: 'signup' | 'email', notice: string) => {
    setOtpMode(mode);
    setOtpCode('');
    setErrorMsg(null);
    setInfoMsg(notice);
    setShowResendConfirmation(false);
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    const trimmedEmail = email.trim();
    if (!trimmedEmail.includes('@')) {
      setErrorMsg('Enter a valid email address to continue.');
      return;
    }

    if (isSupabaseConfigured && supabase) {
      if (loginWithOtp) {
        setIsSubmitting(true);
        const { error } = await supabase.auth.signInWithOtp({
          email: trimmedEmail,
          options: {
            shouldCreateUser: false,
          },
        });
        setIsSubmitting(false);
        if (error) {
          setErrorMsg(
            formatSupabaseAuthError(error.message, 'Could not send a sign-in code.')
          );
          return;
        }
        openOtpScreen(
          'email',
          `We sent a 6-digit sign-in code to ${trimmedEmail}. Enter it below.`
        );
        return;
      }

      if (!password) {
        setErrorMsg('Enter your account password.');
        return;
      }
      setIsSubmitting(true);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      setIsSubmitting(false);
      if (error) {
        if (/email not confirmed/i.test(error.message ?? '')) {
          setShowResendConfirmation(true);
        }
        setErrorMsg(formatSupabaseAuthError(error.message, 'Sign in failed. Check your credentials.'));
        return;
      }
      if (data.session?.user) {
        onAuthenticatedSession?.(data.session.user);
      }
      onEnterDashboard();
      return;
    }
    onEnterDashboard(orgName, workspaceName);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName || !trimmedEmail.includes('@')) {
      setErrorMsg('Provide your name and a valid work email.');
      return;
    }
    if (isSupabaseConfigured && supabase) {
      if (password.length < 8) {
        setErrorMsg('Choose a password with at least 8 characters.');
        return;
      }
      setIsSubmitting(true);
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
            organization_name: orgName.trim() || `${trimmedName}'s Org`,
            workspace_name: workspaceName.trim() || 'Production Governance',
          },
        },
      });
      setIsSubmitting(false);
      if (error) {
        setErrorMsg(formatSupabaseAuthError(error.message, 'Could not create account.'));
        return;
      }
      if (!data.session) {
        openOtpScreen(
          'signup',
          `We sent a 6-digit verification code to ${trimmedEmail}. Enter it below to activate your workspace.`
        );
        return;
      }
      onAuthenticatedSession?.(data.session.user);
      onNavigateAuth('onboarding');
      return;
    }
    onNavigateAuth('onboarding');
  };

  const verifyOtpCode = async (rawToken?: string) => {
    if (!isSupabaseConfigured || !supabase || !otpMode) return;
    const token = (rawToken ?? otpCode).replace(/\D/g, '');
    const trimmedEmail = email.trim();
    if (token.length !== 6) {
      setErrorMsg('Enter all 6 digits from your email verification code.');
      return;
    }
    setErrorMsg(null);
    setIsSubmitting(true);
    const { data, error } = await supabase.auth.verifyOtp({
      email: trimmedEmail,
      token,
      type: otpMode,
    });
    setIsSubmitting(false);
    if (error) {
      setErrorMsg(
        formatSupabaseAuthError(error.message, 'Verification failed. Check your 6-digit code.')
      );
      return;
    }
    if (!data.session?.user) {
      setErrorMsg('Verification completed, but no active session was returned. Try signing in.');
      return;
    }
    onAuthenticatedSession?.(data.session.user);
    setOtpMode(null);
    setOtpCode('');
    setInfoMsg(null);
    onEnterDashboard();
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await verifyOtpCode();
  };

  const handleResendOtp = async (explicitMode?: 'signup' | 'email') => {
    if (!isSupabaseConfigured || !supabase) return;
    const mode = explicitMode ?? otpMode ?? 'signup';
    const trimmedEmail = email.trim();
    if (!trimmedEmail.includes('@')) {
      setErrorMsg('Enter a valid work email first.');
      return;
    }
    if (resendCooldown > 0) return;
    setErrorMsg(null);
    setIsSubmitting(true);
    const { error } =
      mode === 'signup'
        ? await supabase.auth.resend({
            type: 'signup',
            email: trimmedEmail,
          })
        : await supabase.auth.signInWithOtp({
            email: trimmedEmail,
            options: {
              shouldCreateUser: false,
            },
          });
    setIsSubmitting(false);
    if (error) {
      setErrorMsg(formatSupabaseAuthError(error.message, 'Could not resend verification code.'));
      return;
    }
    if (!otpMode) {
      openOtpScreen(
        mode,
        `A fresh 6-digit code was sent to ${trimmedEmail}. Enter it below.`
      );
      return;
    }
    setOtpCode('');
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
    setInfoMsg(`A fresh 6-digit code has been sent to ${trimmedEmail}.`);
  };

  const handleBackFromOtp = () => {
    const previousMode = otpMode;
    setOtpMode(null);
    setOtpCode('');
    resetMessages();
    if (previousMode === 'signup') {
      onNavigateAuth('signup');
    } else if (previousMode === 'email') {
      onNavigateAuth('login');
      setLoginWithOtp(true);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!email.includes('@')) {
      setErrorMsg('Enter a valid email address.');
      return;
    }
    if (isSupabaseConfigured && supabase) {
      setIsSubmitting(true);
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      });
      setIsSubmitting(false);
      if (error) {
        setErrorMsg(formatSupabaseAuthError(error.message, 'Could not send password reset email.'));
        return;
      }
      setInfoMsg('Password reset instructions have been sent if an account matches that email.');
      return;
    }
    setInfoMsg(
      'Demo preview only: add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable live Supabase Auth emails.'
    );
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (password.length < 8) {
      setErrorMsg('Use at least 8 characters for your password.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Password fields do not match.');
      return;
    }
    if (isSupabaseConfigured && supabase) {
      setIsSubmitting(true);
      const { error } = await supabase.auth.updateUser({ password });
      setIsSubmitting(false);
      if (error) {
        setErrorMsg(formatSupabaseAuthError(error.message, 'Unable to update password.'));
        return;
      }
      setInfoMsg('Your password has been updated. You can now sign in to your workspace.');
      return;
    }
    setInfoMsg(
      'Demo preview only: no credentials were updated because Supabase environment keys are not set yet.'
    );
  };

  const handleOnboarding = (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    onEnterDashboard(orgName.trim() || 'Northstar Financial', workspaceName.trim() || 'Production Governance');
  };

  return (
    <div className="min-h-screen bg-[#FCFBF8] dark:bg-[#14110F] flex flex-col lg:flex-row">
      {/* Left Narrative Panel */}
      <div className="lg:w-[44%] bg-[#2B2118] dark:bg-[#0F0C0A] text-[#FCFBF8] p-8 sm:p-12 lg:p-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#3D3129]">
        <div>
          <button
            type="button"
            onClick={onBackToPublic}
            className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-white mb-10 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to website</span>
          </button>
          <BrandLogo variant="light" size="lg" className="mb-8" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mb-4 max-w-md" style={{ textWrap: 'balance' }}>
            Your AI. Your Rules. Your Control.
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-md">
            AgentPilot unites execution observability, deterministic guardrails, human approvals, and audit records into one workspace for teams deploying AI agents.
          </p>
        </div>

        <div className="mt-10 pt-8 border-t border-white/10 space-y-3 text-sm text-slate-300">
          {[
            isSupabaseConfigured
              ? 'Protected by Supabase Auth & PostgreSQL RLS'
              : 'Ready for Supabase Auth via environment secrets',
            'Workspace-scoped agents, traces, approvals, and policies',
            'Seamless fallback to local demo preview',
          ].map((item) => (
            <div key={item} className="flex items-center gap-2.5">
              <Check className="w-4 h-4 text-[#A5E65A] shrink-0" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <motion.div
          key={otpMode ? `otp-${otpMode}` : page}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md"
        >
          {isSecretKeyMisconfigured && (
            <div className="mb-6 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              VITE_SUPABASE_ANON_KEY is set to a server-only secret key (sb_secret_...). Remove it immediately and replace it with your public Publishable key (sb_publishable_...) or legacy anon public key (eyJ...).
            </div>
          )}

          {!isSupabaseConfigured && !isSecretKeyMisconfigured && (
            <DemoNotice
              compact={false}
              text="Demo Navigation Only — Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect live Supabase Auth and database persistence."
              className="mb-6"
            />
          )}

          {/* Quick view switcher for reviewing all auth screens */}
          {!otpMode && (
            <div className="flex flex-wrap items-center gap-1.5 mb-7 text-xs">
              {([
                { id: 'login', label: 'Login' },
                { id: 'signup', label: 'Sign Up' },
                { id: 'forgot-password', label: 'Forgot' },
                { id: 'reset-password', label: 'Reset' },
                { id: 'onboarding', label: 'Onboarding' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    resetMessages();
                    onNavigateAuth(tab.id);
                  }}
                  className={`px-2.5 py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    page === tab.id
                      ? 'bg-[#7256E8] text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 p-3 rounded-lg bg-[#22B8CF]/10 border border-[#22B8CF]/30 text-xs text-slate-700 dark:text-slate-200 flex items-start gap-2">
              <Info className="w-4 h-4 text-[#22B8CF] shrink-0 mt-0.5" />
              <div className="space-y-2">
                <p>{infoMsg}</p>
                {!otpMode && showResendConfirmation && isSupabaseConfigured && (
                  <button
                    type="button"
                    disabled={isSubmitting || resendCooldown > 0}
                    onClick={() => {
                      void handleResendOtp('signup');
                    }}
                    className="font-semibold text-[#7256E8] hover:underline cursor-pointer disabled:opacity-60"
                  >
                    {resendCooldown > 0
                      ? `Resend code in ${resendCooldown}s`
                      : 'Send 6-digit verification code'}
                  </button>
                )}
              </div>
            </div>
          )}

          {!otpMode && !infoMsg && showResendConfirmation && isSupabaseConfigured && (
            <div className="mb-4 text-xs">
              <button
                type="button"
                disabled={isSubmitting || resendCooldown > 0}
                onClick={() => {
                  void handleResendOtp('signup');
                }}
                className="font-semibold text-[#7256E8] hover:underline cursor-pointer disabled:opacity-60"
              >
                {resendCooldown > 0
                  ? `Resend code in ${resendCooldown}s`
                  : 'Verify with a 6-digit email code'}
              </button>
            </div>
          )}

          {otpMode && (
            <form onSubmit={handleVerifyOtpSubmit} className="space-y-5">
              <div>
                <button
                  type="button"
                  onClick={handleBackFromOtp}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-[#151A2B] dark:hover:text-white mb-5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Change email</span>
                </button>
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#7256E8]/10 text-[#7256E8] mb-4">
                  <Mail className="w-5 h-5" />
                </div>
                <h2 className="font-display text-2xl font-bold text-[#151A2B] dark:text-white">
                  Verify your email
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
                  Enter the 6-digit code sent to{' '}
                  <span className="font-semibold text-[#151A2B] dark:text-white break-all">
                    {email.trim()}
                  </span>
                  .
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  6-Digit Verification Code
                </label>
                <OtpCodeInput
                  value={otpCode}
                  onChange={(val) => {
                    setOtpCode(val);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  disabled={isSubmitting}
                  hasError={Boolean(errorMsg)}
                  onComplete={(code) => {
                    if (!isSubmitting) {
                      void verifyOtpCode(code);
                    }
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting || otpCode.length !== 6}
                className="w-full py-2.5 px-4 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{isSubmitting ? 'Verifying...' : 'Verify Code'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-500 dark:text-slate-400">
                  Didn&apos;t receive a code?
                </span>
                <button
                  type="button"
                  disabled={isSubmitting || resendCooldown > 0}
                  onClick={() => {
                    void handleResendOtp(otpMode);
                  }}
                  className="font-semibold text-[#7256E8] hover:underline disabled:text-slate-400 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
                >
                  {resendCooldown > 0
                    ? `Resend code in ${resendCooldown}s`
                    : 'Resend code'}
                </button>
              </div>
            </form>
          )}

          {!otpMode && page === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#151A2B] dark:text-white">Sign in to AgentPilot</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  {isSupabaseConfigured
                    ? loginWithOtp
                      ? 'We will send a 6-digit one-time code to your work email.'
                      : 'Sign in with your Supabase account to access your workspace.'
                    : 'Preview the governance dashboard using demo state.'}
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Work Email</label>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                  placeholder="you@company.com"
                />
              </div>
              {!loginWithOtp && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        resetMessages();
                        onNavigateAuth('forgot-password');
                      }}
                      className="text-xs font-medium text-[#7256E8] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                    placeholder={isSupabaseConfigured ? 'Enter your password' : 'Enter any value for demo navigation'}
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>
                  {isSubmitting
                    ? loginWithOtp
                      ? 'Sending code...'
                      : 'Signing in...'
                    : isSupabaseConfigured
                    ? loginWithOtp
                      ? 'Send 6-Digit Code'
                      : 'Sign In'
                    : 'Open Demo Workspace'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {isSupabaseConfigured && (
                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      resetMessages();
                      setLoginWithOtp((prev) => !prev);
                    }}
                    className="text-xs font-medium text-[#7256E8] hover:underline cursor-pointer"
                  >
                    {loginWithOtp
                      ? 'Sign in with password instead'
                      : 'Sign in with a 6-digit email code'}
                  </button>
                </div>
              )}
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center pt-1">
                New to AgentPilot?{' '}
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    onNavigateAuth('signup');
                  }}
                  className="text-[#7256E8] font-semibold hover:underline cursor-pointer"
                >
                  {isSupabaseConfigured ? 'Create Account' : 'Preview Sign Up'}
                </button>
              </p>
            </form>
          )}

          {!otpMode && page === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#151A2B] dark:text-white">
                  {isSupabaseConfigured ? 'Create your workspace' : 'Create your demo workspace'}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  {isSupabaseConfigured
                    ? 'Sign up to provision a private workspace backed by Supabase.'
                    : 'Step through workspace creation and onboarding locally.'}
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Work Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {isSupabaseConfigured ? 'Password (min 8 characters)' : 'Password (placeholder only)'}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSupabaseConfigured ? 'Create a strong password' : 'Not transmitted or saved'}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>
                  {isSubmitting
                    ? 'Creating account...'
                    : isSupabaseConfigured
                    ? 'Create Account'
                    : 'Continue to Onboarding'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center pt-1">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    onNavigateAuth('login');
                  }}
                  className="text-[#7256E8] font-semibold hover:underline cursor-pointer"
                >
                  Sign In
                </button>
              </p>
            </form>
          )}

          {!otpMode && page === 'forgot-password' && (
            <form onSubmit={handleForgot} className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#151A2B] dark:text-white">Forgot password</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Preview the account recovery request screen.</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Work Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {isSubmitting
                  ? 'Sending...'
                  : isSupabaseConfigured
                  ? 'Send Reset Link'
                  : 'Preview Recovery Request'}
              </button>
              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    onNavigateAuth('login');
                  }}
                  className="text-slate-600 dark:text-slate-400 hover:underline cursor-pointer"
                >
                  Back to Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    onNavigateAuth('reset-password');
                  }}
                  className="text-[#7256E8] font-semibold hover:underline cursor-pointer"
                >
                  Open Password Reset UI
                </button>
              </div>
            </form>
          )}

          {!otpMode && page === 'reset-password' && (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#151A2B] dark:text-white">Reset password</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Client-side validation preview for setting a new password.</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">New Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {isSubmitting
                  ? 'Updating...'
                  : isSupabaseConfigured
                  ? 'Update Password'
                  : 'Validate Reset Form (Demo)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  onNavigateAuth('login');
                }}
                className="w-full text-xs text-slate-600 dark:text-slate-400 hover:underline cursor-pointer"
              >
                Return to Sign In
              </button>
            </form>
          )}

          {!otpMode && page === 'onboarding' && (
            <form onSubmit={handleOnboarding} className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#151A2B] dark:text-white">Configure your workspace</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Customize the labels shown inside this demo session.</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Organization Name</label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Workspace Name</label>
                <input
                  type="text"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Primary Governance Focus</label>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    'Governance & approvals',
                    'Trace observability & debugging',
                    'Compliance & audit reporting',
                  ].map((goal) => (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => setPrimaryGoal(goal)}
                      className={`text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${
                        primaryGoal === goal
                          ? 'border-[#7256E8] bg-[#7256E8]/8 text-[#151A2B] dark:text-white font-medium'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                      }`}
                    >
                      {goal}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Enter Demo Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
};
