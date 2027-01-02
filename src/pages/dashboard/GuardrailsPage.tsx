import React, { useMemo, useState } from 'react';
import { Edit2, Loader2, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { GuardrailPolicy, PolicyEffect, PolicyViolation, RiskLevel } from '../../types';
import { POLICY_VIOLATIONS, TOOL_PERMISSIONS } from '../../data/demoData';
import { effectToLegacyAction, inferPolicyEffect } from '../../lib/guardrailEngine';
import { RiskTextLabel } from '../../components/ui/StatusIndicator';
import { DemoNotice } from '../../components/ui/DemoNotice';

interface GuardrailsPageProps {
  policies: GuardrailPolicy[];
  violations?: PolicyViolation[];
  isLiveDatabase?: boolean;
  isLoadingLiveData?: boolean;
  onTogglePolicy: (policyId: string) => void;
  onCreatePolicy?: (policy: GuardrailPolicy) => Promise<void>;
  onUpdatePolicy?: (policy: GuardrailPolicy) => Promise<void>;
  onDeletePolicy?: (policyId: string) => Promise<void>;
  onLoadStarterPolicies?: () => Promise<void>;
  onInspectTrace?: (runId: string) => void;
}

const CATEGORIES: GuardrailPolicy['category'][] = [
  'Data Protection',
  'Financial Controls',
  'External Comms',
  'Infrastructure',
  'Compliance',
];

export const GuardrailsPage: React.FC<GuardrailsPageProps> = ({
  policies,
  violations = [],
  isLiveDatabase = false,
  isLoadingLiveData = false,
  onTogglePolicy,
  onCreatePolicy,
  onUpdatePolicy,
  onDeletePolicy,
  onLoadStarterPolicies,
  onInspectTrace,
}) => {
  const [section, setSection] = useState<'policies' | 'tools' | 'violations'>('policies');
  const [notice, setNotice] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<GuardrailPolicy | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<GuardrailPolicy['category']>('External Comms');
  const [toolPattern, setToolPattern] = useState('send_email');
  const [actionType, setActionType] = useState('tool_call');
  const [effect, setEffect] = useState<PolicyEffect>('require_approval');
  const [severity, setSeverity] = useState<RiskLevel>('high');
  const [formError, setFormError] = useState<string | null>(null);

  const openCreateModal = () => {
    setEditingPolicy(null);
    setName('');
    setDescription('');
    setCategory('External Comms');
    setToolPattern('send_email');
    setActionType('tool_call');
    setEffect('require_approval');
    setSeverity('high');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (policy: GuardrailPolicy) => {
    setEditingPolicy(policy);
    setName(policy.name);
    setDescription(policy.description);
    setCategory(policy.category);
    setToolPattern(policy.toolPattern || '*');
    setActionType(policy.actionType || 'tool_call');
    setEffect(inferPolicyEffect(policy));
    setSeverity(policy.severity);
    setFormError(null);
    setModalOpen(true);
  };

  const handleToggle = (policy: GuardrailPolicy) => {
    onTogglePolicy(policy.id);
    setNotice(
      isLiveDatabase
        ? `Updated "${policy.name}" (${!policy.enabled ? 'Enabled' : 'Paused'}) in Supabase. Applies to future Simulated Demo Agent evaluations.`
        : `Demo UI state updated for "${policy.id}" (${!policy.enabled ? 'Enabled' : 'Paused'}).`
    );
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedName = name.trim();
    const trimmedPattern = toolPattern.trim();
    if (!trimmedName) {
      setFormError('Enter a policy name.');
      return;
    }
    if (!trimmedPattern) {
      setFormError('Enter a tool pattern (for example: send_email, payments.*, or *).');
      return;
    }

    const ruleExpression = `effect=${effect} WHERE tool_name MATCHES "${trimmedPattern}"`;
    const draft: GuardrailPolicy = {
      id: editingPolicy?.id ?? `pol-${Date.now().toString(36)}`,
      name: trimmedName,
      description:
        description.trim() ||
        `Deterministic ${effect.replace('_', ' ')} rule for "${trimmedPattern}" tool requests.`,
      category,
      action: effectToLegacyAction(effect),
      effect,
      severity,
      enabled: editingPolicy ? editingPolicy.enabled : true,
      toolPattern: trimmedPattern,
      actionType,
      ruleExpression,
      triggersLast30d: editingPolicy?.triggersLast30d ?? 0,
    };

    try {
      setIsSaving(true);
      if (editingPolicy && onUpdatePolicy) {
        await onUpdatePolicy(draft);
        setNotice(`Saved changes to "${draft.name}" in Supabase.`);
      } else if (onCreatePolicy) {
        await onCreatePolicy(draft);
        setNotice(
          `Created deterministic policy "${draft.name}". Trigger the Simulated Demo Agent to evaluate it.`
        );
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save policy.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (policy: GuardrailPolicy) => {
    if (!onDeletePolicy) return;
    try {
      await onDeletePolicy(policy.id);
      setConfirmDeleteId(null);
      setNotice(`Deleted policy "${policy.name}" from Supabase.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not delete policy.');
    }
  };

  const handleSeedStarters = async () => {
    if (!onLoadStarterPolicies) return;
    try {
      setIsSeeding(true);
      await onLoadStarterPolicies();
      setNotice('Starter deterministic policies loaded into your Supabase workspace.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not load starter policies.');
    } finally {
      setIsSeeding(false);
    }
  };

  const displayedViolations = isLiveDatabase ? violations : POLICY_VIOLATIONS;

  const liveTools = useMemo(() => {
    if (!isLiveDatabase) return TOOL_PERMISSIONS;
    const byTool = new Map<string, { pattern: string; category: string; effect: PolicyEffect; count: number }>();
    for (const p of policies.filter((item) => item.enabled)) {
      const pattern = p.toolPattern || '*';
      const eff = inferPolicyEffect(p);
      const prev = byTool.get(pattern);
      const rank = { allow: 1, require_approval: 2, block: 3 };
      if (!prev || rank[eff] > rank[prev.effect]) {
        byTool.set(pattern, {
          pattern,
          category: p.category,
          effect: eff,
          count: (prev?.count ?? 0) + 1,
        });
      } else {
        byTool.set(pattern, { ...prev, count: prev.count + 1 });
      }
    }
    return Array.from(byTool.values()).map((entry) => ({
      id: entry.pattern,
      toolName: entry.pattern,
      category: entry.category,
      access:
        entry.effect === 'block'
          ? ('restricted' as const)
          : entry.effect === 'require_approval'
            ? ('approval_required' as const)
            : ('allowed' as const),
      scope: entry.effect.replace('_', ' '),
      agentsCount: entry.count,
      lastReviewed: 'Live rule',
    }));
  }, [isLiveDatabase, policies]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#151A2B] dark:text-white">
            Guardrails & Policies
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Deterministic rules evaluated in priority order (<span className="font-mono text-xs">block &gt; require_approval &gt; allow</span>) — zero LLM decisions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
            {([
              { id: 'policies', label: 'Deterministic Policies' },
              { id: 'tools', label: 'Tool Permissions' },
              { id: 'violations', label: `Violation Records (${displayedViolations.length})` },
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
          {isLiveDatabase && onLoadStarterPolicies && policies.length === 0 && (
            <button
              type="button"
              disabled={isSeeding}
              onClick={() => {
                void handleSeedStarters();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#7256E8]/40 hover:border-[#7256E8] text-xs font-semibold text-[#7256E8] dark:text-[#C4B5FD] bg-white dark:bg-[#151A2B] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {isSeeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>Load Starter Policies</span>
            </button>
          )}
          {isLiveDatabase && onCreatePolicy && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Policy</span>
            </button>
          )}
        </div>
      </div>

      <DemoNotice
        text={
          notice ||
          (isLiveDatabase
            ? 'Live Supabase Rules — Policies deterministically gate our Simulated Demo Agent pipeline (no LLM security calls). They do not enforce external unintegrated agents.'
            : 'Demo Data — Sign in with Supabase configured to create persistent deterministic rules that gate the Simulated Demo Agent pipeline.')
        }
      />

      {section === 'policies' && (
        <>
          {isLoadingLiveData ? (
            <div className="bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500">
              Loading guardrail policies from Supabase...
            </div>
          ) : policies.length === 0 ? (
            <div className="bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-[#151A2B] dark:text-white">
                No guardrail policies configured yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Load starter deterministic policies or create a custom rule such as requiring approval for <span className="font-mono">send_email</span>.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                {onLoadStarterPolicies && (
                  <button
                    type="button"
                    disabled={isSeeding}
                    onClick={() => {
                      void handleSeedStarters();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#7256E8]/40 hover:border-[#7256E8] text-xs font-semibold text-[#7256E8] dark:text-[#C4B5FD] cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Load Starter Policies</span>
                  </button>
                )}
                {onCreatePolicy && (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create First Policy</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {policies.map((pol) => {
                const eff = inferPolicyEffect(pol);
                const effColor =
                  eff === 'block'
                    ? 'text-rose-700 dark:text-rose-400'
                    : eff === 'require_approval'
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-emerald-700 dark:text-[#A5E65A]';

                return (
                  <div
                    key={pol.id}
                    className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-mono tabular-nums font-semibold text-[#7256E8] dark:text-[#C4B5FD] truncate max-w-[160px]">
                              {pol.id}
                            </span>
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

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        Effect:{' '}
                        <strong className={`font-semibold uppercase tracking-wide text-[11px] ${effColor}`}>
                          {eff.replace('_', ' ')}
                        </strong>
                        <span className="ml-2 text-slate-400 font-mono">
                          · {pol.triggersLast30d} {isLiveDatabase ? 'triggers' : 'triggers (demo)'}
                        </span>
                      </span>

                      {isLiveDatabase && (
                        <div className="flex items-center gap-2.5">
                          {confirmDeleteId === pol.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  void handleDelete(pol);
                                }}
                                className="text-rose-700 dark:text-rose-400 font-semibold hover:underline cursor-pointer"
                              >
                                Confirm delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-slate-500 hover:underline cursor-pointer"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(pol)}
                                className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-[#7256E8] font-medium cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(pol.id)}
                                className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-600 font-medium cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {section === 'tools' && (
        <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-[#151A2B] dark:text-white">
              Action-Based Tool Permissions Matrix
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isLiveDatabase
                ? 'Derived from active guardrail_policies in Supabase (strictest matching rule wins).'
                : 'Separates allowed read tools, approval-gated actions, and restricted capabilities · Demo Data'}
            </p>
          </div>
          <div className="overflow-x-auto">
            {liveTools.length === 0 ? (
              <p className="p-8 text-center text-xs text-slate-500">
                No active policies define tool permissions yet.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20">
                    <th className="py-3 px-5 font-medium">Tool Pattern</th>
                    <th className="py-3 px-4 font-medium">Category</th>
                    <th className="py-3 px-4 font-medium">Access Rule</th>
                    <th className="py-3 px-4 font-medium">Effect</th>
                    <th className="py-3 px-4 font-medium text-right">
                      {isLiveDatabase ? 'Matching Rules' : 'Agents'}
                    </th>
                    <th className="py-3 px-5 font-medium text-right">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
                  {liveTools.map((tp) => (
                    <tr key={tp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-5 font-mono text-xs text-[#151A2B] dark:text-white whitespace-nowrap">
                        {tp.toolName}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {tp.category}
                      </td>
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
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {tp.scope}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {tp.agentsCount}
                      </td>
                      <td className="py-3 px-5 text-right text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {tp.lastReviewed}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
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
              {isLiveDatabase
                ? 'Immutable policy_violations recorded from deterministic guardrail evaluations in Supabase.'
                : 'Recent sensitive-action detections across demo executions · Demo Data'}
            </p>
          </div>
          <div className="overflow-x-auto">
            {displayedViolations.length === 0 ? (
              <p className="p-8 text-center text-xs text-slate-500">
                No policy violations recorded yet. Create a block or require_approval rule and run the Simulated Demo Agent.
              </p>
            ) : (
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
                  {displayedViolations.map((v) => (
                    <tr
                      key={v.id}
                      onClick={() => {
                        if (v.runId && onInspectTrace) onInspectTrace(v.runId);
                      }}
                      className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                        v.runId && onInspectTrace ? 'cursor-pointer' : ''
                      }`}
                    >
                      <td className="py-3 px-5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {v.timestamp}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#151A2B] dark:text-white whitespace-nowrap">
                        {v.agentName}
                        {v.isSimulated && (
                          <span className="ml-2 text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                            Simulated
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {v.policyName}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 max-w-xs truncate">
                        {v.attemptedAction}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <RiskTextLabel level={v.riskLevel} />
                      </td>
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
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Policy Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101522]/60 backdrop-blur-[2px]">
          <div className="w-full max-w-lg bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#151A2B] dark:text-white">
                {editingPolicy ? 'Edit Guardrail Policy' : 'New Deterministic Policy'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                void handleSavePolicy(e);
              }}
              className="p-6 space-y-4"
            >
              {formError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Policy Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Require approval for send_email"
                  className="w-full px-3.5 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Tool Pattern (exact or wildcard *)
                  </label>
                  <input
                    type="text"
                    required
                    value={toolPattern}
                    onChange={(e) => setToolPattern(e.target.value)}
                    placeholder="send_email or payments.*"
                    className="w-full px-3.5 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 font-mono text-xs text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Action Type
                  </label>
                  <select
                    value={actionType}
                    onChange={(e) => setActionType(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                  >
                    <option value="tool_call">tool_call</option>
                    <option value="model_call">model_call</option>
                    <option value="*">Any (*)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Effect
                  </label>
                  <select
                    value={effect}
                    onChange={(e) => setEffect(e.target.value as PolicyEffect)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                  >
                    <option value="block">block</option>
                    <option value="require_approval">require_approval</option>
                    <option value="allow">allow</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Risk Level
                  </label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as RiskLevel)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as GuardrailPolicy['category'])}
                    className="w-full px-3 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe why this rule exists and what it protects..."
                  className="w-full px-3.5 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingPolicy ? 'Save Changes' : 'Create Policy'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
