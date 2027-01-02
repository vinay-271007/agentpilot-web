import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { AgentRecord, DateRangeOption, ExecutionTrace } from '../../types';
import { getChartDataByRange } from '../../data/demoData';

interface OverviewChartsProps {
  dateRange: DateRangeOption;
  isDark: boolean;
  isLiveDatabase?: boolean;
  traces?: ExecutionTrace[];
  agents?: AgentRecord[];
}

interface TrendPoint {
  period: string;
  executions: number;
  succeeded: number;
  blocked: number;
  failed: number;
  latencyMs: number;
  costUsd: number;
}

function buildLiveChartData(traces: ExecutionTrace[], agents: AgentRecord[]) {
  const sorted = [...traces].sort((a, b) => {
    const ta = a.startedAtIso ? new Date(a.startedAtIso).getTime() : 0;
    const tb = b.startedAtIso ? new Date(b.startedAtIso).getTime() : 0;
    return ta - tb;
  });

  // Bucket runs chronologically by day (or by time if all on same day)
  const uniqueDays = new Set(
    sorted.map((t) => (t.startedAtIso ? new Date(t.startedAtIso).toDateString() : 'Today'))
  );
  const byHour = uniqueDays.size <= 1;

  const bucketMap = new Map<string, { runs: ExecutionTrace[] }>();
  for (const t of sorted) {
    const d = t.startedAtIso ? new Date(t.startedAtIso) : new Date();
    const label = byHour
      ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    const bucket = bucketMap.get(label);
    if (bucket) {
      bucket.runs.push(t);
    } else {
      bucketMap.set(label, { runs: [t] });
    }
  }

  const trend: TrendPoint[] = Array.from(bucketMap.entries()).map(([period, { runs }]) => {
    const succeeded = runs.filter((r) => r.status === 'succeeded').length;
    const blocked = runs.filter((r) => r.status === 'blocked').length;
    const failed = runs.filter((r) => r.status === 'failed').length;
    const latencyMs =
      runs.length > 0
        ? Math.round(runs.reduce((s, r) => s + r.totalLatencyMs, 0) / runs.length)
        : 0;
    const costUsd = Number(runs.reduce((s, r) => s + r.estimatedCostUsd, 0).toFixed(4));
    return { period, executions: runs.length, succeeded, blocked, failed, latencyMs, costUsd };
  });

  // Risk distribution percentages from real agent_runs
  const total = Math.max(traces.length, 1);
  const countRisk = (level: ExecutionTrace['riskLevel']) =>
    traces.filter((t) => t.riskLevel === level).length;
  const riskDistribution = [
    { name: 'Low', value: Math.round((countRisk('low') / total) * 100), color: '#22B8CF' },
    { name: 'Medium', value: Math.round((countRisk('medium') / total) * 100), color: '#7256E8' },
    { name: 'High', value: Math.round((countRisk('high') / total) * 100), color: '#F59E0B' },
    { name: 'Critical', value: Math.round((countRisk('critical') / total) * 100), color: '#F43F5E' },
  ];

  // Agent activity volume from live agent_runs (falling back to agents table counts)
  const countsByAgent = new Map<string, number>();
  for (const t of traces) {
    countsByAgent.set(t.agentName, (countsByAgent.get(t.agentName) ?? 0) + 1);
  }
  const agentActivity =
    countsByAgent.size > 0
      ? Array.from(countsByAgent.entries())
          .map(([name, runs]) => ({
            name: name.length > 14 ? `${name.slice(0, 12)}…` : name,
            runs,
          }))
          .sort((a, b) => b.runs - a.runs)
          .slice(0, 6)
      : agents.slice(0, 6).map((a) => ({
          name: a.name.length > 14 ? `${a.name.slice(0, 12)}…` : a.name,
          runs: a.totalExecutions,
        }));

  return { trend, agentActivity, riskDistribution };
}

export const OverviewCharts: React.FC<OverviewChartsProps> = ({
  dateRange,
  isDark,
  isLiveDatabase = false,
  traces = [],
  agents = [],
}) => {
  const chartData = useMemo(() => {
    if (isLiveDatabase) {
      return buildLiveChartData(traces, agents);
    }
    return getChartDataByRange(dateRange);
  }, [isLiveDatabase, traces, agents, dateRange]);

  const { trend, agentActivity, riskDistribution } = chartData;
  const sourceLabel = isLiveDatabase ? 'Live Supabase (Simulated & Real)' : 'Demo Data';

  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    backgroundColor: isDark ? '#151A2B' : '#FFFFFF',
    borderColor: isDark ? '#334155' : '#E2E8F0',
    borderRadius: '10px',
    fontSize: '12px',
    color: isDark ? '#F1F5F9' : '#151A2B',
    boxShadow: '0 8px 24px -6px rgba(15, 23, 42, 0.14)',
  };

  const peakExecutions = trend.length > 0 ? Math.max(...trend.map((d) => d.executions)) : 0;
  const avgLatency =
    trend.length > 0
      ? Math.round(trend.reduce((s, d) => s + d.latencyMs, 0) / trend.length)
      : 0;
  const totalCost = trend.reduce((s, d) => s + d.costUsd, 0);

  const EmptyChart = ({ message }: { message: string }) => (
    <div className="h-full w-full flex items-center justify-center text-xs text-slate-400 dark:text-slate-500 text-center px-4">
      {message}
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* 1. Execution Trends */}
      <div className="lg:col-span-8 bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-[#151A2B] dark:text-white">Execution Trends</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Total agent runs across monitored environments · {sourceLabel}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#7256E8] dark:text-[#C4B5FD]">
            Peak {peakExecutions.toLocaleString()} runs
          </span>
        </div>
        <div className="h-[240px] w-full">
          {trend.length === 0 ? (
            <EmptyChart message="No runs ingested yet. Click Run Simulated Agent to populate live Supabase trends." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="execGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7256E8" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#7256E8" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="period" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="executions"
                  name="Total Runs"
                  stroke="#7256E8"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#execGradient)"
                  animationDuration={320}
                  animationEasing="ease-out"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* 2. Risk Distribution */}
      <div className="lg:col-span-4 bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 flex flex-col">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-[#151A2B] dark:text-white">Risk Distribution</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Share of classified actions · {sourceLabel}
          </p>
        </div>
        <div className="h-[185px] w-full flex-1">
          {isLiveDatabase && traces.length === 0 ? (
            <EmptyChart message="No classified runs yet." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={riskDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={2}
                  strokeWidth={0}
                  animationDuration={320}
                  animationEasing="ease-out"
                >
                  {riskDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(val) => [`${val ?? 0}%`, 'Share']} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
          {riskDistribution.map((item) => (
            <div key={item.name} className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="w-2 h-2 rounded-xs shrink-0" style={{ backgroundColor: item.color }} />
                {item.name}
              </span>
              <span className="font-mono tabular-nums font-medium text-[#151A2B] dark:text-white">{item.value}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Success vs Failure / Blocked */}
      <div className="lg:col-span-6 bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-[#151A2B] dark:text-white">Success vs. Failure & Blocked</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Policy-evaluated outcomes per interval</p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-[#22B8CF]" />Succeeded</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-[#7256E8]" />Blocked</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-rose-500" />Failed</span>
          </div>
        </div>
        <div className="h-[220px] w-full">
          {trend.length === 0 ? (
            <EmptyChart message="No run outcomes recorded yet." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="period" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="succeeded" name="Succeeded" fill="#22B8CF" radius={[4, 4, 0, 0]} maxBarSize={24} animationDuration={320} animationEasing="ease-out" />
                <Bar dataKey="blocked" name="Blocked" fill="#7256E8" radius={[4, 4, 0, 0]} maxBarSize={24} animationDuration={320} animationEasing="ease-out" />
                <Bar dataKey="failed" name="Failed" fill="#F43F5E" radius={[4, 4, 0, 0]} maxBarSize={24} animationDuration={320} animationEasing="ease-out" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* 4. Agent Activity */}
      <div className="lg:col-span-6 bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-[#151A2B] dark:text-white">Agent Activity Volume</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Executions by registered agent · {sourceLabel}
          </p>
        </div>
        <div className="h-[220px] w-full">
          {agentActivity.length === 0 ? (
            <EmptyChart message="No agent activity recorded yet." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agentActivity} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis dataKey="name" type="category" width={92} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="runs" name="Runs" fill="#7256E8" radius={[0, 4, 4, 0]} barSize={16} animationDuration={320} animationEasing="ease-out" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* 5. Execution Latency */}
      <div className="lg:col-span-6 bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-[#151A2B] dark:text-white">Execution Latency (Avg)</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Average end-to-end trace duration in ms</p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
            Avg {avgLatency} ms
          </span>
        </div>
        <div className="h-[210px] w-full">
          {trend.length === 0 ? (
            <EmptyChart message="No latency timings recorded yet." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="period" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="ms" />
                <Tooltip contentStyle={tooltipStyle} formatter={(val) => [`${val ?? 0} ms`, 'Avg Latency']} />
                <Line
                  type="monotone"
                  dataKey="latencyMs"
                  name="Latency"
                  stroke="#22B8CF"
                  strokeWidth={2.2}
                  dot={{ r: 3, fill: '#22B8CF' }}
                  activeDot={{ r: 5 }}
                  animationDuration={320}
                  animationEasing="ease-out"
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* 6. Usage & Cost */}
      <div className="lg:col-span-6 bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-[#151A2B] dark:text-white">Usage & Estimated Cost</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Estimated model & tool spend (USD) · {sourceLabel}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-[#A5E65A] font-medium">
            ${totalCost.toFixed(isLiveDatabase ? 4 : 2)} est.
          </span>
        </div>
        <div className="h-[210px] w-full">
          {trend.length === 0 ? (
            <EmptyChart message="No cost estimates recorded yet." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="costGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A5E65A" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#A5E65A" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="period" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip contentStyle={tooltipStyle} formatter={(val) => [`$${Number(val ?? 0).toFixed(4)}`, 'Est. Cost']} />
                <Area
                  type="monotone"
                  dataKey="costUsd"
                  name="Estimated Cost"
                  stroke="#65A30D"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#costGradient)"
                  animationDuration={320}
                  animationEasing="ease-out"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};
