import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Info } from 'lucide-react';
import { AuthRoute } from '../../types';
import { BrandLogo } from '../../components/brand/BrandLogo';
import { DemoNotice } from '../../components/ui/DemoNotice';

interface AuthPagesProps {
  page: AuthRoute;
  onNavigateAuth: (page: AuthRoute) => void;
  onBackToPublic: () => void;
  onEnterDashboard: (orgName?: string, workspaceName?: string) => void;
}

export const AuthPages: React.FC<AuthPagesProps> = ({
  page,
  onNavigateAuth,
  onBackToPublic,
  onEnterDashboard,
}) => {
  const [email, setEmail] = useState('maya.patel@northstar.example');
  const [fullName, setFullName] = useState('Maya Patel');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [orgName, setOrgName] = useState('Northstar Financial');
  const [workspaceName, setWorkspaceName] = useState('Production Governance');
  const [primaryGoal, setPrimaryGoal] = useState('Governance & approvals');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const resetMessages = () => {
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!email.includes('@')) {
      setErrorMsg('Enter a valid email address to continue to the demo workspace.');
      return;
    }
    onEnterDashboard(orgName, workspaceName);
  };

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!fullName.trim() || !email.includes('@')) {
      setErrorMsg('Provide your name and a valid work email for this demo walkthrough.');
      return;
    }
    onNavigateAuth('onboarding');
  };

  const handleForgot = (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!email.includes('@')) {
      setErrorMsg('Enter a valid email address.');
      return;
    }
    setInfoMsg(
      'Demo preview only: no email was actually dispatched because authentication servers are not connected in Phase 1. You can preview the reset screen below.'
    );
  };

  const handleReset = (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (password.length < 8) {
      setErrorMsg('Use at least 8 characters to preview form validation.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Password fields do not match.');
      return;
    }
    setInfoMsg(
      'Demo preview only: no credentials were updated. Real password reset flows will connect to Supabase Auth in Phase 2.'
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
            'Client-side Phase 1 authentication UI preview',
            'No real accounts or credentials are stored',
            'Structured for future Supabase Auth integration',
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
          key={page}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-md"
        >
          <DemoNotice
            compact={false}
            text="Demo Navigation Only — Real authentication, email delivery, and session storage are deferred to Phase 2 (Supabase Auth)."
            className="mb-6"
          />

          {/* Quick view switcher for reviewing all auth screens */}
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

          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 p-3 rounded-lg bg-[#22B8CF]/10 border border-[#22B8CF]/30 text-xs text-slate-700 dark:text-slate-200 flex items-start gap-2">
              <Info className="w-4 h-4 text-[#22B8CF] shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {page === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#151A2B] dark:text-white">Sign in to AgentPilot</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Preview the governance dashboard using demo state.</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Work Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                  placeholder="you@company.com"
                />
              </div>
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                  placeholder="Enter any value for demo navigation"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Open Demo Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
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
                  Preview Sign Up
                </button>
              </p>
            </form>
          )}

          {page === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#151A2B] dark:text-white">Create your demo workspace</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Step through workspace creation and onboarding locally.</p>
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
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Password (placeholder only)</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Not transmitted or saved"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Continue to Onboarding</span>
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

          {page === 'forgot-password' && (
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
                className="w-full py-2.5 px-4 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Preview Recovery Request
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

          {page === 'reset-password' && (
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
                className="w-full py-2.5 px-4 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Validate Reset Form (Demo)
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

          {page === 'onboarding' && (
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
