import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { ApprovalItem } from '../../types';
import { RiskTextLabel } from '../../components/ui/StatusIndicator';
import { Avatar } from '../../components/ui/Avatar';
import { DemoNotice } from '../../components/ui/DemoNotice';

interface ApprovalsPageProps {
  approvals: ApprovalItem[];
  onDecideApproval: (id: string, decision: 'approved' | 'rejected', note: string) => void;
}

export const ApprovalsPage: React.FC<ApprovalsPageProps> = ({ approvals, onDecideApproval }) => {
  const [tab, setTab] = useState<'pending' | 'history'>('pending');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);

  const pending = approvals.filter((a) => a.status === 'pending');
  const history = approvals.filter((a) => a.status !== 'pending');

  const handleAction = (item: ApprovalItem, decision: 'approved' | 'rejected') => {
    const note =
      notes[item.id]?.trim() ||
      (decision === 'approved'
        ? 'Approved in Phase 1 demo workflow.'
        : 'Rejected in Phase 1 demo workflow.');
    onDecideApproval(item.id, decision, note);
    setBanner(
      `Demo state updated: marked ${item.id} as ${decision}. No real payment, email, or infrastructure action was executed.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#151A2B] dark:text-white">
            Human Approval Center
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Review high-risk requests paused by guardrail policies before any side effect occurs.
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
          'Interactive Demo Workflow — Approve and Reject buttons update local client state and append to Demo Audit logs. No live tool execution or security enforcement takes place in Phase 1.'
        }
      />

      {tab === 'pending' && (
        <div className="space-y-4">
          {pending.length === 0 ? (
            <div className="bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
              <p className="text-sm font-semibold text-[#151A2B] dark:text-white">All pending demo approvals reviewed</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Switch to Decision History to inspect reviewer attribution records.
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
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.targetResource}</p>
                  </div>
                  <div className="text-xs text-right shrink-0">
                    <span className="text-slate-400 mr-1.5">Risk:</span>
                    <RiskTextLabel level={item.riskLevel} />
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg bg-[#F7F8FC] dark:bg-[#101522]">
                    <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">Reason for Approval ({item.triggeredRule})</p>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{item.reason}</p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#F7F8FC] dark:bg-[#101522]">
                    <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">Intercepted Payload Summary (Demo)</p>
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
                      onClick={() => handleAction(item, 'rejected')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject (Demo)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(item, 'approved')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve (Demo)</span>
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
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-5">
                      <p className="font-medium text-[#151A2B] dark:text-white">{item.requestedAction}</p>
                      <p className="font-mono text-[11px] text-slate-400 mt-0.5">{item.id} · {item.triggeredRule}</p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">{item.agentName}</td>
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
                          <p className="text-xs font-medium text-[#151A2B] dark:text-white">{item.reviewer}</p>
                          <p className="text-[11px] text-slate-400">{item.reviewedAt}</p>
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
          </div>
        </div>
      )}
    </div>
  );
};
