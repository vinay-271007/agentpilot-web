import React, { useMemo } from 'react';
import { ArrowRight, Play, Loader2 } from 'lucide-react';
import {
  AgentRecord,
  DateRangeOption,
  ExecutionTrace,
  DashboardRoute,
} from '../../types';
import { RANGE_MULTIPLIERS } from '../../data/demoData';
import { OverviewCharts } from '../../components/charts/OverviewCharts';
import { AgentStatusLabel, ExecutionStatusLabel, RiskTextLabel } from '../../components/ui/StatusIndicator';
import { DemoNotice } from '../../components/ui/DemoNotice';

interface OverviewPageProps {
  agents: AgentRecord[];
  traces: ExecutionTrace[];
  pendingApprovalCount: number;
  dateRange: DateRangeOption;
  isDark: boolean;
  isLiveDatabase?: boolean;
  isLoadingLiveData?: boolean;
  isRunningSimulation?: boolean;
  onRunSimulatedAgent?: () => void;
  onNavigate: (route: DashboardRoute) => void;
  onInspectTrace: (traceId: string) => void;
}

const RANGE_MS: Record<DateRangeOption, number> = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  '90d': 90 * 24 * 60 * 60 * 1000,
};

export const OverviewPage: React.FC<OverviewPageProps> = ({
  agents,
  traces,
  pendingApprovalCount,
  dateRange,
  isDark,
  isLiveDatabase = false,
  isLoadingLiveData = false,
  isRunningSimulation = false,
  onRunSimulatedAgent,
  onNavigate,
  onInspectTrace,
}) => {
  const m = RANGE_MULTIPLIERS[dateRange];

  const scopedTraces = useMemo(() => {
    if (!isLiveDatabase) return traces;
    const cutoff = Date.now() - RANGE_MS[dateRange];
    return traces.filter((t) => {
      if (!t.startedAtIso) return true;
      const ts = new Date(t.startedAtIso).getTime();
      return Number.isNaN(ts) || ts >= cutoff;
    });
  }, [isLiveDatabase, traces, dateRange]);

  const activeAgents = agents.filter((a) => a.status === 'active').length;

  const totalExecutions = isLiveDatabase
    ? scopedTraces.length
    : Math.round(1860 * m.executions);

  const blockedActions = isLiveDatabase
    ? scopedTraces.filter((t) => t.status === 'blocked').length
    : Math.round(14 * m.blocked);

  const successRateDisplay = isLiveDatabase
    ? scopedTraces.length > 0
      ? (
          (scopedTraces.filter((t) => t.status === 'succeeded').length / scopedTraces.length) *
          100
        ).toFixed(1)
      : '—'
    : (agents.reduce((acc, a) => acc + a.successRate, 0) / Math.max(agents.length, 1)).toFixed(1);

  const kpis = [
    {
      label: 'Total Agents',
      value: String(agents.length),
      hint: isLiveDatabase ? 'Live Supabase rows' : 'Registered in workspace',
    },
    {
      label: 'Active Agents',
      value: String(activeAgents),
      hint: `${agents.length - activeAgents} paused / other`,
    },
    {
      label: 'Total Executions',
      value: totalExecutions.toLocaleString(),
      hint: isLiveDatabase ? `${m.label} · persisted` : m.label,
    },
    {
      label: 'Success Rate',
      value: successRateDisplay === '—' ? '—' : `${successRateDisplay}%`,
      hint: isLiveDatabase ? 'From ingested runs' : 'Mean across fleet',
    },
    {
      label: 'Blocked Actions',
      value: blockedActions.toLocaleString(),
      hint: isLiveDatabase ? 'Simulated & live blocks' : 'Policy-intercepted',
    },
    {
      label: 'Pending Approvals',
      value: String(pendingApprovalCount),
      hint: isLiveDatabase ? 'Live Supabase queue' : 'Awaiting review',
      highlight: pendingApprovalCount > 0,
    },
  ];

  const simulatedRunsCount = scopedTraces.filter((t) => t.isSimulated).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#151A2B] dark:text-white">
            Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {isLiveDatabase
              ? `Live workspace observability computed from Supabase (${m.label.toLowerCase()}).`
              : `Agent fleet observability, risk posture, and execution analytics for ${m.label.toLowerCase()}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isLiveDatabase && onRunSimulatedAgent && (
            <button
              type="button"
              disabled={isRunningSimulation}
              onClick={onRunSimulatedAgent}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {isRunningSimulation ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>{isRunningSimulation ? 'Ingesting...' : 'Run Simulated Agent'}</span>
            </button>
          )}
          {!isLiveDatabase ? (
            <DemoNotice compact />
          ) : (
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151A2B]">
              Supabase Live{simulatedRunsCount > 0 ? ` · ${simulatedRunsCount} simulated` : ''}
            </span>
          )}
        </div>
      </div>

      {/* Loading skeleton */}
      {isLoadingLiveData ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 animate-pulse space-y-2"
            >
              <div className="h-3 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-7 w-14 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-2.5 w-24 bg-slate-100 dark:bg-slate-800/70 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-4"
            >
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5 whitespace-nowrap truncate">{kpi.label}</p>
              <p
                className={`font-display text-2xl font-bold tabular-nums ${
                  kpi.highlight ? 'text-amber-600 dark:text-amber-400' : 'text-[#151A2B] dark:text-white'
                }`}
              >
                {kpi.value}
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">{kpi.hint}</p>
            </div>
          ))}
        </div>
      )}

      {/* 6 Recharts Analytics Panels */}
      <OverviewCharts
        dateRange={dateRange}
        isDark={isDark}
        isLiveDatabase={isLiveDatabase}
        traces={scopedTraces}
        agents={agents}
      />

      {/* Recent Activity Table */}
      <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#151A2B] dark:text-white">Recent Activity</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isLiveDatabase
                ? 'Latest persisted runs from Supabase agent_runs'
                : 'Latest traced actions · Demo Data'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('traces')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#7256E8] dark:text-[#C4B5FD] hover:underline whitespace-nowrap cursor-pointer"
          >
            <span>Open Trace Explorer</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="overflow-x-auto">
          {scopedTraces.length === 0 ? (
            <div className="py-10 px-5 text-center space-y-3">
              <p className="text-sm font-medium text-[#151A2B] dark:text-white">
                No execution runs recorded yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Run the clearly labeled Simulated Demo Agent to write real events and audit records to Supabase.
              </p>
              {isLiveDatabase && onRunSimulatedAgent && (
                <button
                  type="button"
                  disabled={isRunningSimulation}
                  onClick={onRunSimulatedAgent}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Run Simulated Agent</span>
                </button>
              )}
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20">
                  <th className="py-3 px-5 font-medium">Agent Name</th>
                  <th className="py-3 px-4 font-medium">Action</th>
                  <th className="py-3 px-4 font-medium">Timestamp</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-5 font-medium text-right">Risk Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
                {scopedTraces.slice(0, 10).map((tr) => (
                  <tr
                    key={tr.id}
                    onClick={() => onInspectTrace(tr.id)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-5 font-medium text-[#151A2B] dark:text-white whitespace-nowrap">
                      <span>{tr.agentName}</span>
                      {tr.isSimulated && (
                        <span className="ml-2 text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          Simulated
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-md truncate">{tr.actionSummary}</td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">{tr.timestamp}</td>
                    <td className="py-3 px-4 whitespace-nowrap"><ExecutionStatusLabel status={tr.status} /></td>
                    <td className="py-3 px-5 text-right whitespace-nowrap"><RiskTextLabel level={tr.riskLevel} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Agent Status Table */}
      <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#151A2B] dark:text-white">Agent Status</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isLiveDatabase
                ? 'Registered workspace agents in Supabase'
                : 'Framework integrations and operational health · Demo Data'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('agents')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#7256E8] dark:text-[#C4B5FD] hover:underline whitespace-nowrap cursor-pointer"
          >
            <span>Manage Agents</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="overflow-x-auto">
          {agents.length === 0 ? (
            <p className="py-8 px-5 text-center text-xs text-slate-500 dark:text-slate-400">
              No agents registered in this workspace yet. Run the Simulated Demo Agent or register one in Agents.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20">
                  <th className="py-3 px-5 font-medium">Agent</th>
                  <th className="py-3 px-4 font-medium">Framework / Type</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Last Execution</th>
                  <th className="py-3 px-4 font-medium text-right">Success Rate</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
                {agents.slice(0, 6).map((agent) => (
                  <tr key={agent.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-5 font-medium text-[#151A2B] dark:text-white whitespace-nowrap">{agent.name}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">{agent.framework}</td>
                    <td className="py-3 px-4 whitespace-nowrap"><AgentStatusLabel status={agent.status} /></td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">{agent.lastExecution}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#151A2B] dark:text-slate-200">{agent.successRate.toFixed(1)}%</td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onNavigate('agents')}
                        className="text-xs font-medium text-[#7256E8] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
