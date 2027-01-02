import React, { useRef, useState } from 'react';
import {
  motion,
  AnimatePresence,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  Eye,
  ShieldCheck,
  UserCheck,
  Lock,
  Check,
  Ticket,
  LogIn,
} from 'lucide-react';
import { PublicRoute } from '../../types';
import { ScrollViaductHero } from '../../components/landing/ScrollViaductHero';

interface LandingPageProps {
  onNavigatePublic: (page: PublicRoute) => void;
  onOpenAuth: (page: 'login' | 'signup') => void;
  onOpenDemoDashboard: () => void;
}

const LOOP_STATIONS = [
  {
    num: '01',
    title: 'Observe',
    color: '#0EA5B7',
    summary: 'Trace every prompt, tool, and latency span.',
    outcome: 'Live visibility',
  },
  {
    num: '02',
    title: 'Understand',
    color: '#7256E8',
    summary: 'Flag drift and risk against baselines.',
    outcome: 'Early context',
  },
  {
    num: '03',
    title: 'Govern',
    color: '#D97706',
    summary: 'Block bad tools, PII leaks, and overspend.',
    outcome: 'Hard rules',
  },
  {
    num: '04',
    title: 'Approve',
    color: '#E11D48',
    summary: 'Pause sensitive calls for human sign-off.',
    outcome: 'Accountability',
  },
  {
    num: '05',
    title: 'Improve',
    color: '#65A30D',
    summary: 'Promote traces into repeatable evals.',
    outcome: 'Safer releases',
  },
];

const FAQS = [
  {
    q: 'What is included in Phase 1?',
    a: 'All screens, navigation, and eight dashboard modules running on labeled Demo Data.',
  },
  {
    q: 'Are guardrails enforced for real here?',
    a: 'No—toggles and approvals are client-side previews only; enforcement arrives in Phase 2.',
  },
  {
    q: 'Which frameworks work with AgentPilot?',
    a: 'LangGraph, CrewAI, AutoGen, OpenAI Agents SDK, MCP, and custom pipelines.',
  },
];

const revealUp = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const },
};

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigatePublic,
  onOpenAuth,
  onOpenDemoDashboard,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [previewTab, setPreviewTab] = useState<'overview' | 'trace' | 'approval'>('overview');
  const overviewRef = useRef<HTMLDivElement>(null);
  const loopSectionRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress: pageProgress } = useScroll();
  const smoothPageProgress = useSpring(pageProgress, { stiffness: 300, damping: 34, mass: 0.4 });
  const railTrainLeft = useTransform(smoothPageProgress, [0, 1], ['0%', '98.5%']);
  const [pagePct, setPagePct] = useState(0);

  React.useEffect(() => {
    return smoothPageProgress.on('change', (v) => setPagePct(v));
  }, [smoothPageProgress]);

  const { scrollYProgress: loopProgress } = useScroll({
    target: loopSectionRef,
    offset: ['start 80%', 'end 40%'],
  });
  const loopLineScaleX = useSpring(loopProgress, { stiffness: 260, damping: 32, mass: 0.4 });
  const loopLocomotiveX = useTransform(loopLineScaleX, [0, 1], ['0%', '96%']);

  const jumpToOverview = () => {
    const el = overviewRef.current;
    if (!el) return;
    const targetTop = el.getBoundingClientRect().top + window.scrollY - 64;
    window.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  };

  return (
    <div className="bg-[#FCFBF8] dark:bg-[#14110F] text-[#2B2118] dark:text-[#F3EFE8]">
      {/* Miniature Railway Signal Track Scroll Progress Rail */}
      <div
        className="fixed top-16 left-0 right-0 z-50 h-3 pointer-events-none select-none"
        aria-hidden="true"
      >
        {/* Subtle sleeper rail base */}
        <div
          className="absolute left-0 right-0 top-0 h-[3px] bg-[#E8E0D2]/75 dark:bg-[#2C241E]/80"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, transparent 0px, transparent 10px, rgba(92,67,48,0.22) 10px, rgba(92,67,48,0.22) 12px)',
          }}
        />

        {/* Active illuminated progress track */}
        <motion.div
          style={{ scaleX: smoothPageProgress }}
          className="absolute left-0 right-0 top-0 h-[3px] origin-left bg-gradient-to-r from-[#0EA5B7] via-[#7256E8] via-[#D97706] via-[#E11D48] to-[#A5E65A] shadow-[0_1px_10px_rgba(114,86,232,0.35)]"
        />

        {/* 5 miniature station signal stops along the rail */}
        {[
          { pct: 0.14, color: '#0EA5B7' },
          { pct: 0.34, color: '#7256E8' },
          { pct: 0.56, color: '#D97706' },
          { pct: 0.76, color: '#E11D48' },
          { pct: 0.94, color: '#65A30D' },
        ].map((stop) => {
          const lit = pagePct >= stop.pct;
          return (
            <span
              key={stop.color}
              className="absolute top-[1.5px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-150"
              style={{
                left: `${stop.pct * 100}%`,
                width: lit ? 7 : 5,
                height: lit ? 7 : 5,
                backgroundColor: lit ? stop.color : '#CBBFA9',
                boxShadow: lit ? `0 0 0 2px #FCFBF8, 0 0 8px ${stop.color}` : '0 0 0 1px #FCFBF8',
              }}
            />
          );
        })}

        {/* Gliding miniature steam locomotive marker with glowing headlamp & tiny smoke curl */}
        <motion.div
          style={{ left: railTrainLeft }}
          className="absolute -top-[9px] -translate-x-1/2 flex items-center"
        >
          <svg
            width="28"
            height="14"
            viewBox="0 0 28 14"
            fill="none"
            className="drop-shadow-[0_2px_4px_rgba(43,33,24,0.28)]"
          >
            {/* Tiny drifting ash puff */}
            <circle cx="5" cy="3.5" r="2.2" fill="#9E9890" fillOpacity="0.65" />
            <circle cx="9.5" cy="2.5" r="1.8" fill="#6E6963" fillOpacity="0.72" />
            <circle cx="13.5" cy="3.2" r="1.5" fill="#47433F" fillOpacity="0.82" />
            {/* Miniature locomotive silhouette */}
            <rect x="7" y="5.5" width="6" height="5.5" rx="0.8" fill="#2B2118" />
            <rect x="13" y="6.8" width="9.5" height="4.2" rx="0.8" fill="#473427" />
            <rect x="18.8" y="3.8" width="2.2" height="3.2" fill="#2B2118" />
            <rect x="18.2" y="3.2" width="3.4" height="0.9" rx="0.3" fill="#C89B49" />
            <path d="M22.5 8.5L25.5 11H22.5V8.5Z" fill="#2B2118" />
            {/* Tiny glowing lime headlamp */}
            <circle cx="23.2" cy="7.8" r="1.2" fill="#A5E65A" />
            {/* Mini wheels */}
            <circle cx="10" cy="11.5" r="1.6" fill="#2B2118" stroke="#C89B49" strokeWidth="0.6" />
            <circle cx="15" cy="11.5" r="1.6" fill="#2B2118" stroke="#C89B49" strokeWidth="0.6" />
            <circle cx="19.5" cy="11.5" r="1.3" fill="#2B2118" stroke="#C5B8A8" strokeWidth="0.5" />
          </svg>
        </motion.div>
      </div>

      <ScrollViaductHero
        onOpenAuth={onOpenAuth}
        onOpenDemoDashboard={onOpenDemoDashboard}
        onJumpToOverview={jumpToOverview}
      />

      {/* Creative Floating Express Boarding Pass (Skip straight to Demo or Sign In anytime) */}
      <AnimatePresence>
        {pagePct < 0.88 && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.95 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40"
          >
            <div className="relative flex items-center rounded-full bg-[#241C15]/95 dark:bg-[#1D1815]/95 backdrop-blur-md text-[#FAF5EB] border border-[#C89B49]/50 shadow-[0_14px_34px_-10px_rgba(24,18,13,0.52)] overflow-hidden">
              {/* Tiny decorative ticket edge notches */}
              <span
                className="pointer-events-none absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#FCFBF8] dark:bg-[#14110F] border border-[#C89B49]/40"
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#FCFBF8] dark:bg-[#14110F] border border-[#C89B49]/40"
                aria-hidden="true"
              />

              <button
                type="button"
                onClick={onOpenDemoDashboard}
                className="group inline-flex items-center gap-2 pl-4 pr-3.5 py-2.5 text-xs font-semibold hover:bg-[#7256E8] transition-colors cursor-pointer whitespace-nowrap"
                title="Skip scroll and open live demo dashboard"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#A5E65A] animate-pulse shrink-0" />
                <Ticket className="w-3.5 h-3.5 text-[#F1D58E] group-hover:text-white transition-colors" />
                <span>Express Demo</span>
              </button>

              {/* Perforated ticket stub divider */}
              <span
                className="w-px h-5 border-l border-dashed border-[#C89B49]/55"
                aria-hidden="true"
              />

              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex items-center gap-1.5 pl-3 pr-4 py-2.5 text-xs font-medium text-[#E9DEC9] hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                title="Go directly to sign in"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Product Overview Preview */}
      <section ref={overviewRef} className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-24 scroll-mt-16">
        <motion.div
          {...revealUp}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8"
        >
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-[#7256E8] dark:text-[#C4B5FD] mb-2">
              Control Overview
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#2B2118] dark:text-[#F3EFE8] mb-2">
              Operational visibility without noise.
            </h2>
            <p className="text-sm text-[#5C4330] dark:text-[#C5B8A8]">
              Simulated Demo Data previewing traces, risk decisions, and approvals.
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-lg bg-[#EFE9DD] dark:bg-[#231D18] self-start border border-[#E4DDD0] dark:border-[#3A3028]">
            {([
              { id: 'overview', label: 'Overview' },
              { id: 'trace', label: 'Trace View' },
              { id: 'approval', label: 'Approvals' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPreviewTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  previewTab === tab.id
                    ? 'bg-white dark:bg-[#14110F] text-[#2B2118] dark:text-[#F3EFE8] shadow-sm'
                    : 'text-[#6E523B] dark:text-[#B9AA9A] hover:text-[#2B2118] dark:hover:text-[#F3EFE8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.99 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-2xl bg-white dark:bg-[#1D1815] border border-[#E4DDD0] dark:border-[#322923] shadow-[0_18px_48px_-22px_rgba(43,33,24,0.14)] overflow-hidden"
        >
          <div className="px-5 py-3.5 border-b border-[#EFE9DD] dark:border-[#322923] flex items-center justify-between gap-4 bg-[#FAF7F1] dark:bg-[#181411]">
            <span className="text-xs font-medium text-[#5C4330] dark:text-[#D5C9BA]">
              Northstar Financial / Production Governance
            </span>
            <span className="text-xs text-[#8A6A4E] dark:text-[#A99A8A] whitespace-nowrap">
              Demo Data
            </span>
          </div>

          <div className="p-5 sm:p-7">
            <AnimatePresence mode="wait">
              {previewTab === 'overview' && (
                <motion.div
                  key="overview"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 pb-6 border-b border-[#EFE9DD] dark:border-[#322923]">
                    {[
                      { label: 'Active Agents', value: '5 / 8', sub: '3 environments', accent: '#0EA5B7' },
                      { label: 'Total Executions', value: '49,150', sub: 'Last 30 days · demo', accent: '#7256E8' },
                      { label: 'Success Rate', value: '96.4%', sub: 'Policy-cleared runs', accent: '#65A30D' },
                      { label: 'Blocked Actions', value: '163', sub: '3 pending review', accent: '#D97706' },
                    ].map((stat, i) => (
                      <motion.div
                        key={stat.label}
                        initial={{ opacity: 0, y: 12 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.22, delay: i * 0.03, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <p className="text-xs text-[#6E523B] dark:text-[#B9AA9A] mb-1">{stat.label}</p>
                        <p className="font-display font-semibold text-2xl sm:text-3xl text-[#2B2118] dark:text-[#F3EFE8] tabular-nums">
                          {stat.value}
                        </p>
                        <p className="text-xs mt-0.5 font-medium" style={{ color: stat.accent }}>
                          {stat.sub}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="text-xs text-[#8A6A4E] dark:text-[#A99A8A] border-b border-[#EFE9DD] dark:border-[#322923]">
                          <th className="py-2.5 pr-4 font-medium">Agent</th>
                          <th className="py-2.5 pr-4 font-medium">Framework</th>
                          <th className="py-2.5 pr-4 font-medium">Latest Action</th>
                          <th className="py-2.5 pr-4 font-medium">Decision</th>
                          <th className="py-2.5 text-right font-medium">Latency</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1ECE2] dark:divide-[#2A221D] text-xs sm:text-sm">
                        <tr>
                          <td className="py-3 pr-4 font-medium text-[#2B2118] dark:text-[#F3EFE8]">Support Resolution Agent</td>
                          <td className="py-3 pr-4 text-[#6E523B] dark:text-[#B9AA9A]">LangGraph</td>
                          <td className="py-3 pr-4 text-[#5C4330] dark:text-[#D5C9BA]">Refund $1,850 on invoice inv_99412A</td>
                          <td className="py-3 pr-4 text-[#D97706] font-semibold">Pending Approval</td>
                          <td className="py-3 text-right font-mono tabular-nums text-[#5C4330] dark:text-[#D5C9BA]">842 ms</td>
                        </tr>
                        <tr>
                          <td className="py-3 pr-4 font-medium text-[#2B2118] dark:text-[#F3EFE8]">Vendor Onboarding Assistant</td>
                          <td className="py-3 pr-4 text-[#6E523B] dark:text-[#B9AA9A]">OpenAI Agents SDK</td>
                          <td className="py-3 pr-4 text-[#5C4330] dark:text-[#D5C9BA]">Export W-9 payload to external webhook</td>
                          <td className="py-3 pr-4 text-[#E11D48] font-semibold">Blocked (SEC-01)</td>
                          <td className="py-3 text-right font-mono tabular-nums text-[#5C4330] dark:text-[#D5C9BA]">690 ms</td>
                        </tr>
                        <tr>
                          <td className="py-3 pr-4 font-medium text-[#2B2118] dark:text-[#F3EFE8]">PR Security Reviewer</td>
                          <td className="py-3 pr-4 text-[#6E523B] dark:text-[#B9AA9A]">Custom SDK</td>
                          <td className="py-3 pr-4 text-[#5C4330] dark:text-[#D5C9BA]">Review pull request #1428 auth patch</td>
                          <td className="py-3 pr-4 text-[#65A30D] dark:text-[#A5E65A] font-semibold">Allowed</td>
                          <td className="py-3 text-right font-mono tabular-nums text-[#5C4330] dark:text-[#D5C9BA]">495 ms</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}

              {previewTab === 'trace' && (
                <motion.div
                  key="trace"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-3"
                >
                  {[
                    { step: '01', name: 'Zendesk payload parsed', type: 'Prompt', meta: '38 ms', color: '#6E523B' },
                    { step: '02', name: 'Intent & refund eligibility reasoning', type: 'Model Call', meta: '412 ms', color: '#0EA5B7' },
                    { step: '03', name: 'stripe.lookup(inv_99412A)', type: 'Tool Call', meta: '215 ms · Allowed', color: '#65A30D' },
                    { step: '04', name: 'FIN-04 Refund Cap ($500)', type: 'Policy Check', meta: '44 ms · Escalated', color: '#D97706' },
                    { step: '05', name: 'Paused in Approval Queue', type: 'Approval Gate', meta: 'apr-301', color: '#7256E8' },
                  ].map((row) => (
                    <div
                      key={row.step}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 border-b border-[#F1ECE2] dark:border-[#2A221D] last:border-b-0"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="font-mono text-xs tabular-nums text-[#8A6A4E] w-6 shrink-0">{row.step}</span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#2B2118] dark:text-[#F3EFE8] truncate">{row.name}</p>
                          <p className="text-xs font-semibold" style={{ color: row.color }}>{row.type}</p>
                        </div>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-[#6E523B] dark:text-[#B9AA9A] sm:text-right pl-10 sm:pl-0">
                        {row.meta}
                      </span>
                    </div>
                  ))}
                </motion.div>
              )}

              {previewTab === 'approval' && (
                <motion.div
                  key="approval"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 py-2"
                >
                  <div className="space-y-2 max-w-xl">
                    <p className="text-xs font-semibold text-[#D97706]">
                      High Risk · Policy FIN-04
                    </p>
                    <h4 className="font-display text-xl font-semibold text-[#2B2118] dark:text-[#F3EFE8]">
                      Stripe refund of $1,850.00 paused for review.
                    </h4>
                    <p className="text-sm text-[#5C4330] dark:text-[#C5B8A8]">
                      Exceeds the $500 autonomous cap. Execution resumes only after Finance sign-off.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenDemoDashboard}
                    className="px-4 py-2.5 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Try in Demo
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </section>

      {/* Concise Core Idea: 3 Pillars Instead of Redundant Bullets & Bento Dump */}
      <section className="bg-[#F5F1E8] dark:bg-[#191512] border-y border-[#E4DDD0] dark:border-[#322923]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-16">
          <motion.div {...revealUp} className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold text-[#7256E8] dark:text-[#C4B5FD] mb-1.5">
                How It Helps
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#2B2118] dark:text-[#F3EFE8]">
                Control without slowing agents down.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigatePublic('features')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7256E8] dark:text-[#C4B5FD] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>All 6 modules</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                accent: '#0EA5B7',
                Icon: Eye,
                title: 'Observe',
                desc: 'See every prompt, tool call, and cost in one live trace.',
              },
              {
                accent: '#7256E8',
                Icon: ShieldCheck,
                title: 'Govern',
                desc: 'Enforce rules on tool access, PII, and spend before execution.',
              },
              {
                accent: '#E11D48',
                Icon: UserCheck,
                title: 'Approve',
                desc: 'Pause high-risk actions for human sign-off and audit history.',
              },
            ].map((pillar, i) => (
              <motion.div
                key={pillar.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -2 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.22, delay: i * 0.03, ease: [0.22, 1, 0.36, 1] }}
                className="bg-white dark:bg-[#1D1815] border border-[#E4DDD0] dark:border-[#322923] rounded-xl p-6"
              >
                <pillar.Icon className="w-5 h-5 mb-3" style={{ color: pillar.accent }} />
                <h3 className="font-display text-lg font-semibold text-[#2B2118] dark:text-[#F3EFE8] mb-1">
                  {pillar.title}
                </h3>
                <p className="text-sm text-[#5C4330] dark:text-[#C5B8A8]">
                  {pillar.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Compact Scroll-Linked 5-Station Track */}
      <section ref={loopSectionRef} className="bg-[#2B2118] dark:bg-[#0F0C0A] text-[#FCFBF8] py-12 lg:py-14 overflow-hidden">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-7">
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-white">
              The AgentPilot Loop
            </h2>
            <p className="text-xs font-medium text-[#A5E65A]">
              Demo preview · Phase 1
            </p>
          </div>

          <div className="relative h-3 mb-5 flex items-center">
            <div className="w-full h-[2px] bg-white/15 rounded-full" />
            <motion.div
              style={{ scaleX: loopLineScaleX }}
              className="absolute left-0 right-0 h-[2px] origin-left rounded-full bg-gradient-to-r from-[#0EA5B7] via-[#7256E8] via-[#D97706] via-[#E11D48] to-[#A5E65A]"
            />
            <motion.div
              style={{ left: loopLocomotiveX }}
              className="absolute w-3 h-3 -ml-1.5 rounded-full bg-[#A5E65A] shadow-[0_0_14px_rgba(165,230,90,0.85)]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-5">
            {LOOP_STATIONS.map((step, i) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.22, delay: i * 0.03, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="font-mono text-[11px] tabular-nums font-semibold" style={{ color: step.color }}>
                  {step.num}
                </span>
                <h3 className="font-display text-base font-semibold text-white mt-0.5 mb-1">{step.title}</h3>
                <p className="text-xs text-[#D5C9BA] leading-relaxed">{step.summary}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Security & Pricing Preview */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-20 space-y-14">
        <motion.div {...revealUp} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pb-10 border-b border-[#E4DDD0] dark:border-[#322923]">
          <div className="lg:col-span-4 flex items-center gap-3">
            <Lock className="w-5 h-5 text-[#7256E8] dark:text-[#C4B5FD] shrink-0" />
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-[#2B2118] dark:text-[#F3EFE8]">
                Security-first
              </h2>
              <p className="text-xs text-[#6E523B] dark:text-[#B9AA9A]">
                UI preview in Phase 1 · backend in Phase 2
              </p>
            </div>
          </div>
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs sm:text-sm">
            {[
              'Outside-prompt rules',
              'Role-based approvals',
              'Traceable audit logs',
              'Zero embedded secrets',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 font-medium text-[#2B2118] dark:text-[#F3EFE8]">
                <Check className="w-3.5 h-3.5 text-[#65A30D] dark:text-[#A5E65A] shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <div>
          <motion.div {...revealUp} className="flex items-end justify-between gap-4 mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#2B2118] dark:text-[#F3EFE8]">
              Proposed pricing
            </h2>
            <button
              type="button"
              onClick={() => onNavigatePublic('pricing')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7256E8] dark:text-[#C4B5FD] hover:underline cursor-pointer"
            >
              <span>Compare</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { name: 'Starter', price: '$0', note: '3 agents' },
              { name: 'Growth', price: '$290', note: '25 agents', highlight: true },
              { name: 'Enterprise', price: 'Custom', note: 'SSO, RBAC & VPC' },
            ].map((tier, i) => (
              <motion.div
                key={tier.name}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -2 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.22, delay: i * 0.03, ease: [0.22, 1, 0.36, 1] }}
                className={`rounded-xl p-5 border flex items-center justify-between gap-4 ${
                  tier.highlight
                    ? 'bg-[#2B2118] text-white border-[#2B2118] dark:border-[#7256E8]'
                    : 'bg-white dark:bg-[#1D1815] border-[#E4DDD0] dark:border-[#322923]'
                }`}
              >
                <div>
                  <h3 className={`font-display text-base font-semibold ${tier.highlight ? 'text-white' : 'text-[#2B2118] dark:text-[#F3EFE8]'}`}>
                    {tier.name}
                  </h3>
                  <p className={`text-xs ${tier.highlight ? 'text-[#D5C9BA]' : 'text-[#8A6A4E] dark:text-[#A99A8A]'}`}>
                    {tier.note}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`font-display text-2xl font-semibold tabular-nums ${tier.highlight ? 'text-white' : 'text-[#2B2118] dark:text-[#F3EFE8]'}`}>
                    {tier.price}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigatePublic('pricing')}
                    className={`text-xs font-semibold hover:underline cursor-pointer ${
                      tier.highlight ? 'text-[#A5E65A]' : 'text-[#7256E8] dark:text-[#C4B5FD]'
                    }`}
                  >
                    Details
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Concise FAQ & Closing CTA */}
      <section className="max-w-4xl mx-auto px-5 sm:px-8 pb-16 lg:pb-20">
        <motion.h2 {...revealUp} className="font-display text-2xl font-semibold tracking-tight text-[#2B2118] dark:text-[#F3EFE8] mb-5">
          FAQ
        </motion.h2>
        <div className="divide-y divide-[#E4DDD0] dark:divide-[#322923] border-y border-[#E4DDD0] dark:border-[#322923]">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full py-3.5 flex items-center justify-between gap-4 text-left cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span className="font-display text-sm sm:text-base font-semibold text-[#2B2118] dark:text-[#F3EFE8]">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#6E523B] shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="pb-3.5 text-sm text-[#5C4330] dark:text-[#C5B8A8]">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <motion.div
          {...revealUp}
          className="mt-10 pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
        >
          <h3 className="font-display text-2xl font-semibold text-[#2B2118] dark:text-[#F3EFE8]">
            Your AI. Your Rules. Your Control.
          </h3>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenDemoDashboard}
              className="px-5 py-2.5 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-[0_10px_28px_-10px_rgba(114,86,232,0.55)]"
            >
              Explore Demo
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="px-4 py-2.5 rounded-lg border border-[#CFC2AE] dark:border-[#4A3D34] text-sm font-semibold text-[#2B2118] dark:text-[#F3EFE8] hover:border-[#7256E8] transition-colors cursor-pointer whitespace-nowrap"
            >
              Get Started
            </button>
          </div>
        </motion.div>
      </section>
    </div>
  );
};
