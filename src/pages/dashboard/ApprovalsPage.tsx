import React, { useState } from 'react';
import { ArrowRight, Check, Loader2, X } from 'lucide-react';
import { ApprovalItem } from '../../types';
import { RiskTextLabel } from '../../components/ui/StatusIndicator';
import { Avatar } from '../../components/ui/Avatar';
import { DemoNotice } from '../../components/ui/DemoNotice';

interface ApprovalsPageProps {
  approvals: ApprovalItem[];
  isLiveDatabase?: boolean;
  isLoadingLiveData?: boolean;
  onDecideApproval: (
    id: string,
    decision: 'approved' | 'rejected',
    note: string
  ) => Promise<void> | void;
  onInspectTrace?: (runId: string) => void;
}

export const ApprovalsPage: React.FC<ApprovalsPageProps> = ({
  approvals,
  isLiveDatabase = false,
  isLoadingLiveData = false,
  onDecideApproval,
  onInspectTrace,
}) => {
  const [tab, setTab] = useState<'pending' | 'history'>('pending');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [modalDecision, setModalDecision] = useState<{
    item: ApprovalItem;
    decision: 'approved' | 'rejected';
  } | null>(null);
  const [modalNote, setModalNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const pending = approvals.filter((a) => a.status === 'pending');
  const history = approvals.filter((a) => a.status !== 'pending');

  const openDecisionModal = (item: ApprovalItem, decision: 'approved' | 'rejected') => {
    setModalNote(notes[item.id] ?? '');
    setModalDecision({ item, decision });
  };

  const confirmDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalDecision) return;
    const { item, decision } = modalDecision;
    const finalNote =
      modalNote.trim() ||
      (decision === 'approved'
        ? isLiveDatabase
          ? 'Approved in Human Approval Center (simulated pipeline).'
          : 'Approved in demo workflow.'
        : isLiveDatabase
          ? 'Rejected in Human Approval Center (simulated pipeline).'
          : 'Rejected in demo workflow.');

    try {
      setIsSubmitting(true);
      await onDecideApproval(item.id, decision, finalNote);
      setBanner(
        isLiveDatabase
          ? `Saved ${decision} decision for ${item.id} in Supabase — updated approvals, appended event & audit_log, and updated linked run status.`
          : `Demo state updated: marked ${item.id} as ${decision}.`
      );
      setModalDecision(null);
      setModalNote('');
    } catch (err) {
      setBanner(err instanceof Error ? err.message : 'Unable to save decision.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#151A2B] dark:text-white">
            Human Approval Center
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Review tool requests paused by deterministic guardrail policies before any simulated action proceeds.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 self-start">
          <button
            type="button"
            onClick={() => setTab('pending')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'pending'
                ? 'bg-white dark:bg-[#151A2B] text-[#151A2B] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Pending Queue ({pending.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'history'
                ? 'bg-white dark:bg-[#151A2B] text-[#151A2B] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Decision History ({history.length})
          </button>
        </div>
      </div>

      <DemoNotice
        text={
          banner ||
          (isLiveDatabase
            ? 'Live Supabase Approval Queue — Decisions persist to approvals, events, audit_logs, and agent_runs, gating the Simulated Demo Agent pipeline (no external tools are executed).'
            : 'Interactive Demo Workflow — Sign in with Supabase configured to persist human approval decisions.')
        }
      />

      {tab === 'pending' && (
        <div className="space-y-4">
          {isLoadingLiveData ? (
            <div className="bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500">
              Loading pending approvals from Supabase...
            </div>
          ) : pending.length === 0 ? (
            <div className="bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
              <p className="text-sm font-semibold text-[#151A2B] dark:text-white">
                {isLiveDatabase ? 'No pending approvals in queue' : 'All pending demo approvals reviewed'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {isLiveDatabase
                  ? 'Create a require_approval rule (e.g. send_email) in Guardrails and run the Simulated Demo Agent to pause a request here.'
                  : 'Switch to Decision History to inspect reviewer attribution records.'}
              </p>
            </div>
          ) : (
            pending.map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono tabular-nums">{item.id}</span>
                      {item.isSimulated && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          Simulated
                        </span>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{item.agentName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.environment}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.requestedAt}</span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-[#151A2B] dark:text-white">
                      {item.requestedAction}
                    </h2>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span>{item.targetResource}</span>
                      {item.toolName && (
                        <span className="font-mono text-[#7256E8] dark:text-[#C4B5FD]">
                          tool: {item.toolName}
                        </span>
                      )}
                      {item.runId && onInspectTrace && (
                        <button
                          type="button"
                          onClick={() => onInspectTrace(item.runId!)}
                          className="inline-flex items-center gap-1 font-semibold text-[#22B8CF] hover:underline cursor-pointer"
                        >
                          <span>Inspect Run ({item.runId})</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-right shrink-0">
                    <span className="text-slate-400 mr-1.5">Risk:</span>
                    <RiskTextLabel level={item.riskLevel} />
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg bg-[#F7F8FC] dark:bg-[#101522]">
                    <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Reason for Approval ({item.triggeredRule})
                    </p>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{item.reason}</p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#F7F8FC] dark:bg-[#101522]">
                    <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Sanitized Payload Summary
                    </p>
                    <p className="font-mono text-[11px] text-slate-700 dark:text-slate-300 break-all leading-relaxed">
                      {item.payloadSummary}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                  <input
                    type="text"
                    value={notes[item.id] || ''}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                    placeholder="Add optional reviewer note for audit trail..."
                    className="flex-1 px-3.5 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-200 dark:border-slate-700 text-xs text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                  />
                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openDecisionModal(item, 'rejected')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{isLiveDatabase ? 'Reject' : 'Reject (Demo)'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openDecisionModal(item, 'approved')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isLiveDatabase ? 'Approve' : 'Approve (Demo)'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            {history.length === 0 ? (
              <p className="p-8 text-center text-xs text-slate-500">
                No completed approval decisions yet.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20">
                    <th className="py-3 px-5 font-medium">Request</th>
                    <th className="py-3 px-4 font-medium">Agent</th>
                    <th className="py-3 px-4 font-medium">Decision</th>
                    <th className="py-3 px-4 font-medium">Reviewer</th>
                    <th className="py-3 px-5 font-medium">Review Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
                  {history.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => {
                        if (item.runId && onInspectTrace) onInspectTrace(item.runId);
                      }}
                      className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                        item.runId && onInspectTrace ? 'cursor-pointer' : ''
                      }`}
                    >
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-[#151A2B] dark:text-white">
                          {item.requestedAction}
                          {item.isSimulated && (
                            <span className="ml-2 text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                              Simulated
                            </span>
                          )}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400 mt-0.5">
                          {item.id} · {item.triggeredRule}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {item.agentName}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold capitalize ${
                            item.status === 'approved'
                              ? 'text-emerald-700 dark:text-[#A5E65A]'
                              : 'text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Avatar src={item.reviewerAvatar} name={item.reviewer || 'Reviewer'} size="xs" />
                          <div>
                            <p className="text-xs font-medium text-[#151A2B] dark:text-white">
                              {item.reviewer || 'Reviewer'}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {item.reviewedAt || (item.decidedAt ? new Date(item.decidedAt).toLocaleString() : '')}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-300 max-w-xs">
                        {item.reviewNote}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Confirm Decision Modal */}
      {modalDecision && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101522]/60 backdrop-blur-[2px]">
          <div className="w-full max-w-md bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#151A2B] dark:text-white">
                {modalDecision.decision === 'approved' ? 'Approve Request' : 'Reject Request'}
              </h2>
              <button
                type="button"
                onClick={() => setModalDecision(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                void confirmDecision(e);
              }}
              className="p-6 space-y-4"
            >
              <div className="text-xs space-y-1">
                <p className="font-semibold text-[#151A2B] dark:text-white">
                  {modalDecision.item.requestedAction}
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  {modalDecision.decision === 'approved'
                    ? 'Resumes the simulated run as succeeded and appends an immutable audit record.'
                    : 'Halts the simulated run as blocked and appends an immutable audit record.'}
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Reviewer Note (optional)
                </label>
                <textarea
                  rows={3}
                  value={modalNote}
                  onChange={(e) => setModalNote(e.target.value)}
                  placeholder="Document why you approved or rejected this request..."
                  className="w-full px-3.5 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                />
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setModalDecision(null)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-semibold disabled:opacity-60 cursor-pointer ${
                    modalDecision.decision === 'approved'
                      ? 'bg-[#7256E8] hover:bg-[#5E43D6]'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {modalDecision.decision === 'approved' ? 'Confirm Approve' : 'Confirm Reject'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
