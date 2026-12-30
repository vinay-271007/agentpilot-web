import React from 'react';
import { ArrowRight } from 'lucide-react';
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
  onNavigate: (route: DashboardRoute) => void;
  onInspectTrace: (traceId: string) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  agents,
  traces,
  pendingApprovalCount,
  dateRange,
  isDark,
  onNavigate,
  onInspectTrace,
}) => {
  const m = RANGE_MULTIPLIERS[dateRange];
  const activeAgents = agents.filter((a) => a.status === 'active').length;
  const totalExecutions = Math.round(1860 * m.executions);
  const blockedActions = Math.round(14 * m.blocked);
  const avgSuccess = (
    agents.reduce((acc, a) => acc + a.successRate, 0) / Math.max(agents.length, 1)
  ).toFixed(1);

  const kpis = [
    { label: 'Total Agents', value: String(agents.length), hint: 'Registered in workspace' },
    { label: 'Active Agents', value: String(activeAgents), hint: `${agents.length - activeAgents} paused / other` },
    { label: 'Total Executions', value: totalExecutions.toLocaleString(), hint: m.label },
    { label: 'Success Rate', value: `${avgSuccess}%`, hint: 'Mean across fleet' },
    { label: 'Blocked Actions', value: blockedActions.toLocaleString(), hint: 'Policy-intercepted' },
    { label: 'Pending Approvals', value: String(pendingApprovalCount), hint: 'Awaiting review', highlight: pendingApprovalCount > 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#151A2B] dark:text-white">
            Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Agent fleet observability, risk posture, and execution analytics for {m.label.toLowerCase()}.
          </p>
        </div>
        <DemoNotice compact />
      </div>

      {/* KPI Row */}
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

      {/* 6 Recharts Analytics Panels */}
      <OverviewCharts dateRange={dateRange} isDark={isDark} />

      {/* Recent Activity Table */}
      <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#151A2B] dark:text-white">Recent Activity</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Latest traced actions · Demo Data</p>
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
              {traces.map((tr) => (
                <tr
                  key={tr.id}
                  onClick={() => onInspectTrace(tr.id)}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                >
                  <td className="py-3 px-5 font-medium text-[#151A2B] dark:text-white whitespace-nowrap">{tr.agentName}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-md truncate">{tr.actionSummary}</td>
                  <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">{tr.timestamp}</td>
                  <td className="py-3 px-4 whitespace-nowrap"><ExecutionStatusLabel status={tr.status} /></td>
                  <td className="py-3 px-5 text-right whitespace-nowrap"><RiskTextLabel level={tr.riskLevel} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Agent Status Table */}
      <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#151A2B] dark:text-white">Agent Status</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Framework integrations and operational health · Demo Data</p>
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
        </div>
      </div>
    </div>
  );
};
