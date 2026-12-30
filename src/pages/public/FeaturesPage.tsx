import React from 'react';
import {
  Eye,
  GitBranch,
  ShieldCheck,
  UserCheck,
  FlaskConical,
  FileSearch,
  ArrowRight,
  Check,
} from 'lucide-react';
import { DashboardRoute } from '../../types';

interface FeaturesPageProps {
  onOpenDemoModule: (module: DashboardRoute) => void;
  onOpenAuth: (page: 'signup') => void;
}

const MODULES: {
  num: string;
  title: string;
  route: DashboardRoute;
  Icon: React.FC<{ className?: string }>;
  summary: string;
  capabilities: string[];
  note?: string;
}[] = [
  {
    num: '01',
    title: 'Agent Observatory',
    route: 'overview',
    Icon: Eye,
    summary: 'Unified operational overview for every registered agent across Production, Staging, and Sandbox environments.',
    capabilities: [
      'KPI metrics covering total/active agents, executions, success rate, blocked actions, and approvals',
      'Time-range analytics for execution trends, outcomes, activity volume, risk mix, latency, and cost',
      'Agent directory with framework type, owner, health status, and last execution timestamp',
    ],
  },
  {
    num: '02',
    title: 'Trace Explorer',
    route: 'traces',
    Icon: GitBranch,
    summary: 'Detailed step-by-step execution timeline exposing how agents reason, invoke tools, and interact with guardrails.',
    capabilities: [
      'Searchable execution stream filtered by status, risk classification, or agent identity',
      'Structured timeline spanning prompts, model calls, tool calls, policy checks, and approval gates',
      'Clear visibility into latency per step, error diagnostics, policy rationale, and permitted outputs',
    ],
  },
  {
    num: '03',
    title: 'Guardrail Engine',
    route: 'guardrails',
    Icon: ShieldCheck,
    summary: 'Deterministic rule-based policy interface separating agent autonomy from sensitive resource access.',
    capabilities: [
      'Allowed, approval-required, and restricted tool matrices mapped by operational scope',
      'Sensitive-action and PII egress policy expressions with severity and action controls',
      'Historical violation log recording blocked, escalated, and flagged execution attempts',
    ],
    note: 'Phase 1 toggles update demo client state only; enforcement requires backend gateway integration.',
  },
  {
    num: '04',
    title: 'Human Approval Center',
    route: 'approvals',
    Icon: UserCheck,
    summary: 'High-accountability review queue ensuring humans inspect and sign off on sensitive agent requests.',
    capabilities: [
      'Pending queue surfacing agent identity, requested action, target resource, and triggered rule',
      'Interactive demo Approve / Reject workflow with required reviewer notes',
      'Completed decision archive preserving reviewer attribution, avatar, timestamp, and rationale',
    ],
  },
  {
    num: '05',
    title: 'Intelligence and Evaluation Lab',
    route: 'intelligence-lab',
    Icon: FlaskConical,
    summary: 'Structured placeholder workspace preparing teams to turn execution traces into measurable quality improvements.',
    capabilities: [
      'Layout for automated performance reports, failure clustering, and repeated error detection',
      'Evaluation rubric templates for output scoring and prompt/model version comparisons',
      'Designed for future server-side Gemini API evaluation pipelines',
    ],
    note: 'Placeholder module in Phase 1 — live model evaluations will be integrated in a later milestone.',
  },
  {
    num: '06',
    title: 'Trust and Audit Center',
    route: 'audit',
    Icon: FileSearch,
    summary: 'Compliance-ready record explorer uniting execution logs, policy changes, human decisions, and user activity.',
    capabilities: [
      'Filterable table across Execution, Policy Change, Approval, Rejected Action, Incident, and User Activity',
      'Instant keyword search across actors, targets, and outcomes',
      'Export action placeholder noting future signed CSV/JSON backend generation',
    ],
  },
];

export const FeaturesPage: React.FC<FeaturesPageProps> = ({ onOpenDemoModule, onOpenAuth }) => {
  return (
    <div className="bg-[#FCFBF8] dark:bg-[#14110F] text-[#2B2118] dark:text-[#F3EFE8]">
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-14 pb-12 border-b border-[#E4DDD0] dark:border-[#322923]">
        <p className="text-xs font-semibold text-[#7256E8] dark:text-[#C4B5FD] mb-3">Platform Capabilities</p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#2B2118] dark:text-[#F3EFE8] max-w-3xl mb-4" style={{ textWrap: 'balance' }}>
          Every layer required to observe, govern, and approve AI agents
        </h1>
        <p className="text-base text-[#5C4330] dark:text-[#C5B8A8] max-w-2xl leading-relaxed mb-7">
          Explore each module interactively in the Phase 1 workspace using simulated Demo Data. Every capability is architected for future Node.js, PostgreSQL, and Supabase Auth integration.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenDemoModule('overview')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <span>Explore Live UI Demo</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth('signup')}
            className="px-5 py-2.5 rounded-lg bg-white dark:bg-[#1D1815] border border-[#CFC2AE] dark:border-[#4A3D34] text-sm font-semibold text-[#2B2118] dark:text-[#F3EFE8] hover:border-[#7256E8] transition-colors cursor-pointer"
          >
            Create Demo Account
          </button>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-6">
        {MODULES.map((mod) => (
          <div
            key={mod.num}
            className="bg-white dark:bg-[#1D1815] border border-[#E4DDD0] dark:border-[#322923] rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <mod.Icon className="w-5 h-5 text-[#7256E8] dark:text-[#C4B5FD]" />
                <span className="font-mono text-xs tabular-nums text-[#8A6A4E] dark:text-[#A99A8A]">{mod.num}</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#2B2118] dark:text-[#F3EFE8]">
                {mod.title}
              </h2>
              <p className="text-sm text-[#5C4330] dark:text-[#C5B8A8] leading-relaxed">
                {mod.summary}
              </p>
              {mod.note && (
                <p className="text-xs text-[#8A6A4E] dark:text-[#A99A8A] pt-1">
                  Note: {mod.note}
                </p>
              )}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onOpenDemoModule(mod.route)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7256E8] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                >
                  <span>Preview {mod.title}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 lg:pl-8 lg:border-l border-[#EFE9DD] dark:border-[#322923]">
              <p className="text-xs font-semibold text-[#8A6A4E] dark:text-[#A99A8A] mb-3">
                Phase 1 Interface Scope
              </p>
              <ul className="space-y-3">
                {mod.capabilities.map((cap) => (
                  <li key={cap} className="flex items-start gap-2.5 text-sm text-[#4A3728] dark:text-[#D5C9BA] leading-relaxed">
                    <Check className="w-4 h-4 text-[#0EA5B7] shrink-0 mt-0.5" />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};
