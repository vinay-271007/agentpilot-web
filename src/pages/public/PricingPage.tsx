import React, { useState } from 'react';
import { Check, Info } from 'lucide-react';

interface PricingPageProps {
  onOpenAuth: (page: 'signup') => void;
  onOpenDemoDashboard: () => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({ onOpenAuth, onOpenDemoDashboard }) => {
  const [annual, setAnnual] = useState(true);
  const [selectedNotice, setSelectedNotice] = useState<string | null>(null);

  const tiers = [
    {
      name: 'Starter',
      audience: 'For early pilots & prototyping',
      priceMonthly: 0,
      priceAnnual: 0,
      summary: 'Explore observability and baseline trace visibility across small agent teams.',
      cta: 'Start Demo Setup',
      action: () => onOpenAuth('signup'),
      limits: [
        'Up to 3 registered agents',
        '25,000 monthly traced executions',
        '7-day trace retention',
        'Standard rule-based guardrail templates',
        '1 reviewer workspace seat',
      ],
    },
    {
      name: 'Growth',
      audience: 'For scaling operations',
      priceMonthly: 340,
      priceAnnual: 290,
      featured: true,
      summary: 'Full governance, human approval routing, and evaluation workflows for production agents.',
      cta: 'Try Growth Preview',
      action: () => onOpenDemoDashboard(),
      limits: [
        'Up to 25 registered agents',
        '500,000 monthly traced executions',
        '90-day trace & audit log retention',
        'Human Approval Center with Slack/webhook roadmap',
        'Deterministic policy engine & violation logs',
        'Up to 15 team reviewer seats',
      ],
    },
    {
      name: 'Enterprise',
      audience: 'For regulated organizations',
      priceMonthly: null,
      priceAnnual: null,
      summary: 'Tailored access controls, custom integrations, extended retention, and private deployment options.',
      cta: 'Note Enterprise Interest',
      action: () =>
        setSelectedNotice(
          'Proposed Enterprise Tier — No sales form backend is connected in Phase 1. Reach out during live deployment planning to configure custom access controls, SSO, retention, and VPC options.'
        ),
      limits: [
        'Unlimited registered agents & workspaces',
        'Advanced role-based access controls (RBAC) & SSO/SAML',
        'Custom ERP, CRM, and internal gateway integrations',
        'Advanced retention policies & immutable audit exports',
        'Dedicated VPC or self-hosted enterprise deployment options',
        'Custom SLA & compliance onboarding support',
      ],
    },
  ];

  const comparison = [
    { feature: 'Registered Agents', starter: 'Up to 3', growth: 'Up to 25', enterprise: 'Unlimited' },
    { feature: 'Trace Retention', starter: '7 days', growth: '90 days', enterprise: 'Custom (1–7 years)' },
    { feature: 'Deterministic Guardrails', starter: 'Templates', growth: 'Full rule set', enterprise: 'Custom engine + policies' },
    { feature: 'Human Approval Center', starter: 'Basic queue', growth: 'Multi-reviewer', enterprise: 'Dual-custody & escalation SLAs' },
    { feature: 'Access Controls', starter: 'Single role', growth: 'Builder / Reviewer', enterprise: 'Granular RBAC + SSO/SAML' },
    { feature: 'Integrations', starter: 'Standard SDK', growth: 'Standard + Webhooks', enterprise: 'Custom integrations' },
    { feature: 'Deployment Options', starter: 'Shared Cloud', growth: 'Shared Cloud', enterprise: 'Dedicated VPC / Self-hosted' },
  ];

  return (
    <div className="bg-[#FCFBF8] dark:bg-[#14110F] text-[#2B2118] dark:text-[#F3EFE8]">
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-14 pb-12">
        <p className="text-xs font-semibold text-[#7256E8] dark:text-[#C4B5FD] mb-3">Proposed Pricing Tiers</p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#2B2118] dark:text-[#F3EFE8] mb-4">
              Predictable control as your agent fleet grows
            </h1>
            <p className="text-sm sm:text-base text-[#5C4330] dark:text-[#C5B8A8]">
              All plans listed below are configurable placeholder tiers for Phase 1 review. No billing server or checkout flow is connected yet.
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 self-start shrink-0">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                !annual
                  ? 'bg-white dark:bg-[#151A2B] text-[#151A2B] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                annual
                  ? 'bg-white dark:bg-[#151A2B] text-[#151A2B] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Annual (Est. -15%)
            </button>
          </div>
        </div>

        {selectedNotice && (
          <div className="mt-6 flex items-start justify-between gap-3 p-4 rounded-xl bg-[#7256E8]/[0.07] border border-[#7256E8]/20 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#7256E8] shrink-0 mt-0.5" />
              <span>{selectedNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedNotice(null)}
              className="text-xs font-semibold text-[#7256E8] hover:underline whitespace-nowrap cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
      </section>

      {/* Tier Cards */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {tiers.map((tier) => {
            const price = annual ? tier.priceAnnual : tier.priceMonthly;
            return (
              <div
                key={tier.name}
                className={`rounded-2xl p-7 border flex flex-col justify-between ${
                  tier.featured
                    ? 'bg-[#2B2118] text-white border-[#2B2118] dark:border-[#7256E8]'
                    : 'bg-white dark:bg-[#1D1815] border-[#E4DDD0] dark:border-[#322923]'
                }`}
              >
                <div>
                  <p className={`text-xs font-medium mb-1 ${tier.featured ? 'text-[#A5E65A]' : 'text-[#8A6A4E] dark:text-[#A99A8A]'}`}>
                    {tier.audience} · Proposed Tier
                  </p>
                  <h2 className={`font-display text-2xl font-semibold mb-3 ${tier.featured ? 'text-white' : 'text-[#2B2118] dark:text-[#F3EFE8]'}`}>
                    {tier.name}
                  </h2>
                  <div className="flex items-baseline gap-1.5 mb-3">
                    <span className={`font-display text-4xl font-semibold tabular-nums ${tier.featured ? 'text-white' : 'text-[#2B2118] dark:text-[#F3EFE8]'}`}>
                      {price === null ? 'Custom' : `$${price}`}
                    </span>
                    {price !== null && (
                      <span className={`text-xs ${tier.featured ? 'text-[#D5C9BA]' : 'text-[#6E523B] dark:text-[#B9AA9A]'}`}>
                        / month {annual && price > 0 ? 'billed annually' : ''}
                      </span>
                    )}
                  </div>
                  <p className={`text-sm leading-relaxed mb-6 ${tier.featured ? 'text-[#D5C9BA]' : 'text-[#5C4330] dark:text-[#C5B8A8]'}`}>
                    {tier.summary}
                  </p>

                  <ul className="space-y-3 mb-8">
                    {tier.limits.map((lim) => (
                      <li key={lim} className="flex items-start gap-2.5 text-sm">
                        <Check className={`w-4 h-4 shrink-0 mt-0.5 ${tier.featured ? 'text-[#22B8CF]' : 'text-[#7256E8]'}`} />
                        <span className={tier.featured ? 'text-[#F3EFE8]' : 'text-[#4A3728] dark:text-[#D5C9BA]'}>{lim}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={tier.action}
                  className={`w-full py-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    tier.featured
                      ? 'bg-[#7256E8] hover:bg-[#5E43D6] text-white'
                      : 'bg-[#F5F1E8] hover:bg-[#EAE3D5] dark:bg-[#2A221D] dark:hover:bg-[#362C25] text-[#2B2118] dark:text-[#F3EFE8]'
                  }`}
                >
                  {tier.cta}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Matrix */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-20">
        <div className="bg-white dark:bg-[#1D1815] border border-[#E4DDD0] dark:border-[#322923] rounded-2xl overflow-hidden">
          <div className="px-6 py-5 border-b border-[#EFE9DD] dark:border-[#322923]">
            <h2 className="font-display text-lg font-semibold text-[#2B2118] dark:text-[#F3EFE8]">
              Proposed tier comparison matrix
            </h2>
            <p className="text-xs text-[#6E523B] dark:text-[#B9AA9A] mt-0.5">
              Subject to refinement during Phase 2 commercial packaging.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs text-[#8A6A4E] dark:text-[#A99A8A] border-b border-[#EFE9DD] dark:border-[#322923] bg-[#FAF7F1] dark:bg-[#181411]">
                  <th className="py-3.5 px-6 font-medium">Capability</th>
                  <th className="py-3.5 px-4 font-medium">Starter</th>
                  <th className="py-3.5 px-4 font-medium text-[#7256E8] dark:text-[#C4B5FD]">Growth</th>
                  <th className="py-3.5 px-6 font-medium">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1ECE2] dark:divide-[#2A221D]">
                {comparison.map((row) => (
                  <tr key={row.feature}>
                    <td className="py-3.5 px-6 font-medium text-[#2B2118] dark:text-[#F3EFE8] whitespace-nowrap">{row.feature}</td>
                    <td className="py-3.5 px-4 text-[#6E523B] dark:text-[#B9AA9A] whitespace-nowrap">{row.starter}</td>
                    <td className="py-3.5 px-4 text-[#2B2118] dark:text-[#F3EFE8] font-medium whitespace-nowrap">{row.growth}</td>
                    <td className="py-3.5 px-6 text-[#5C4330] dark:text-[#C5B8A8] whitespace-nowrap">{row.enterprise}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
