import React, { useState } from 'react';
import { GuardrailPolicy } from '../../types';
import { POLICY_VIOLATIONS, TOOL_PERMISSIONS } from '../../data/demoData';
import { RiskTextLabel } from '../../components/ui/StatusIndicator';
import { DemoNotice } from '../../components/ui/DemoNotice';

interface GuardrailsPageProps {
  policies: GuardrailPolicy[];
  onTogglePolicy: (policyId: string) => void;
}

export const GuardrailsPage: React.FC<GuardrailsPageProps> = ({ policies, onTogglePolicy }) => {
  const [section, setSection] = useState<'policies' | 'tools' | 'violations'>('policies');
  const [lastToggleMsg, setLastToggleMsg] = useState<string | null>(null);

  const handleToggle = (policy: GuardrailPolicy) => {
    onTogglePolicy(policy.id);
    setLastToggleMsg(
      `Demo UI state updated for "${policy.id}" (${!policy.enabled ? 'Enabled' : 'Paused'}). Note: Phase 1 switches do not enforce live runtime blocking.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#151A2B] dark:text-white">
            Guardrails & Policies
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Deterministic rules, tool access boundaries, sensitive-action detection, and violation history.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 self-start">
          {([
            { id: 'policies', label: 'Deterministic Policies' },
            { id: 'tools', label: 'Tool Permissions' },
            { id: 'violations', label: 'Violation Records' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                section === tab.id
                  ? 'bg-white dark:bg-[#151A2B] text-[#151A2B] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <DemoNotice
        text={
          lastToggleMsg ||
          'Demo Data — Policy definitions and toggles preview the planned deterministic governance engine. UI toggles alone do not enforce real security.'
        }
      />

      {section === 'policies' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {policies.map((pol) => (
            <div
              key={pol.id}
              className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono tabular-nums font-semibold text-[#7256E8] dark:text-[#C4B5FD]">{pol.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{pol.category}</span>
                      <span aria-hidden="true">·</span>
                      <RiskTextLabel level={pol.severity} />
                    </div>
                    <h2 className="font-display text-base font-semibold text-[#151A2B] dark:text-white mt-1">
                      {pol.name}
                    </h2>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={pol.enabled}
                    aria-label={`Toggle ${pol.name}`}
                    onClick={() => handleToggle(pol)}
                    className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                      pol.enabled ? 'bg-[#7256E8]' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        pol.enabled ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pol.description}
                </p>

                <div className="p-3 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] font-mono text-[11px] text-slate-700 dark:text-slate-300 break-all">
                  {pol.ruleExpression}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  Action: <strong className="font-semibold text-[#151A2B] dark:text-white">{pol.action}</strong>
                </span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {pol.triggersLast30d} triggers (30d · demo)
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'tools' && (
        <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-[#151A2B] dark:text-white">
              Action-Based Tool Permissions Matrix
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Separates allowed read tools, approval-gated actions, and restricted capabilities · Demo Data
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20">
                  <th className="py-3 px-5 font-medium">Tool Identifier</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">Access Rule</th>
                  <th className="py-3 px-4 font-medium">Action Scope</th>
                  <th className="py-3 px-4 font-medium text-right">Agents</th>
                  <th className="py-3 px-5 font-medium text-right">Last Reviewed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
                {TOOL_PERMISSIONS.map((tp) => (
                  <tr key={tp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-5 font-mono text-xs text-[#151A2B] dark:text-white whitespace-nowrap">{tp.toolName}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">{tp.category}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          tp.access === 'allowed'
                            ? 'text-emerald-700 dark:text-[#A5E65A]'
                            : tp.access === 'approval_required'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {tp.access === 'allowed'
                          ? 'Allowed'
                          : tp.access === 'approval_required'
                            ? 'Approval Required'
                            : 'Restricted'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">{tp.scope}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">{tp.agentsCount}</td>
                    <td className="py-3 px-5 text-right text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{tp.lastReviewed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'violations' && (
        <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-[#151A2B] dark:text-white">
              Policy Violation Records
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Recent sensitive-action detections across demo executions · Demo Data
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20">
                  <th className="py-3 px-5 font-medium">Time</th>
                  <th className="py-3 px-4 font-medium">Agent</th>
                  <th className="py-3 px-4 font-medium">Triggered Policy</th>
                  <th className="py-3 px-4 font-medium">Attempted Action</th>
                  <th className="py-3 px-4 font-medium">Risk</th>
                  <th className="py-3 px-5 font-medium text-right">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
                {POLICY_VIOLATIONS.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{v.timestamp}</td>
                    <td className="py-3 px-4 font-medium text-[#151A2B] dark:text-white whitespace-nowrap">{v.agentName}</td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">{v.policyName}</td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 max-w-xs truncate">{v.attemptedAction}</td>
                    <td className="py-3 px-4 whitespace-nowrap"><RiskTextLabel level={v.riskLevel} /></td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          v.outcome === 'Blocked'
                            ? 'text-rose-700 dark:text-rose-400'
                            : v.outcome === 'Escalated'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-cyan-700 dark:text-[#22B8CF]'
                        }`}
                      >
                        {v.outcome}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
