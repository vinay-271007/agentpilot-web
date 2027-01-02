import React, { useState } from 'react';
import { Download, Search } from 'lucide-react';
import { AuditLogEntry } from '../../types';
import { RiskTextLabel } from '../../components/ui/StatusIndicator';
import { DemoNotice } from '../../components/ui/DemoNotice';

interface AuditCenterPageProps {
  logs: AuditLogEntry[];
  isLiveDatabase?: boolean;
  isLoadingLiveData?: boolean;
}

const CATEGORIES: ('All' | AuditLogEntry['category'])[] = [
  'All',
  'Execution',
  'Policy Change',
  'Approval',
  'Rejected Action',
  'Incident',
  'User Activity',
];

export const AuditCenterPage: React.FC<AuditCenterPageProps> = ({
  logs,
  isLiveDatabase = false,
  isLoadingLiveData = false,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | AuditLogEntry['category']>('All');
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const filtered = logs.filter((entry) => {
    const q = search.toLowerCase();
    const matchesSearch =
      entry.actor.toLowerCase().includes(q) ||
      entry.action.toLowerCase().includes(q) ||
      entry.target.toLowerCase().includes(q) ||
      entry.id.toLowerCase().includes(q);
    const matchesCat = category === 'All' || entry.category === category;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#151A2B] dark:text-white">
            Trust & Audit Center
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Searchable record of executions, policy changes, approvals, rejected actions, incidents, and user activity.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setExportNotice(
              'Export Placeholder — Signed server-side CSV/JSON audit exports are planned for a later phase.'
            )
          }
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-300 dark:border-slate-700 hover:border-[#7256E8] text-xs font-semibold text-[#151A2B] dark:text-white transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Audit Log</span>
        </button>
      </div>

      {exportNotice && <DemoNotice text={exportNotice} />}

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actor, action, target, or audit ID"
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                category === cat
                  ? 'bg-[#7256E8] text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>Showing {filtered.length} of {logs.length} records</span>
          <span>{isLiveDatabase ? 'Live Supabase · Immutable (RLS)' : 'Demo Data'}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20">
                <th className="py-3 px-5 font-medium">Timestamp</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium">Actor</th>
                <th className="py-3 px-4 font-medium">Action</th>
                <th className="py-3 px-4 font-medium">Target</th>
                <th className="py-3 px-4 font-medium">Risk</th>
                <th className="py-3 px-5 font-medium text-right">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
              {isLoadingLiveData ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Loading immutable audit logs from Supabase...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    {logs.length === 0 && isLiveDatabase
                      ? 'No audit records in Supabase yet. Run the Simulated Demo Agent to append your first immutable record.'
                      : 'No audit records match your search criteria.'}
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-5 font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {entry.timestamp}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#151A2B] dark:text-slate-200 whitespace-nowrap">
                      {entry.category}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-medium text-[#151A2B] dark:text-white">{entry.actor}</span>
                      <span className="text-slate-400 ml-1.5">· {entry.actorType}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-sm">
                      <span>{entry.action}</span>
                      {entry.isSimulated && (
                        <span className="ml-2 text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          Simulated
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {entry.target}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <RiskTextLabel level={entry.riskLevel} />
                    </td>
                    <td className="py-3 px-5 text-right text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {entry.outcome}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
