import React from 'react';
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
import { DateRangeOption } from '../../types';
import { getChartDataByRange } from '../../data/demoData';

interface OverviewChartsProps {
  dateRange: DateRangeOption;
  isDark: boolean;
}

export const OverviewCharts: React.FC<OverviewChartsProps> = ({ dateRange, isDark }) => {
  const { trend, agentActivity, riskDistribution } = getChartDataByRange(dateRange);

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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* 1. Execution Trends */}
      <div className="lg:col-span-8 bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-[#151A2B] dark:text-white">Execution Trends</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total agent runs across monitored environments · Demo Data</p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#7256E8] dark:text-[#C4B5FD]">
            Peak {Math.max(...trend.map((d) => d.executions)).toLocaleString()} runs
          </span>
        </div>
        <div className="h-[240px] w-full">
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
              <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area
                type="monotone"
                dataKey="executions"
                name="Total Runs"
                stroke="#7256E8"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#execGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Risk Distribution */}
      <div className="lg:col-span-4 bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 flex flex-col">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-[#151A2B] dark:text-white">Risk Distribution</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Share of classified actions · Demo Data</p>
        </div>
        <div className="h-[185px] w-full flex-1">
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
              >
                {riskDistribution.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} formatter={(val) => [`${val ?? 0}%`, 'Share']} />
            </PieChart>
          </ResponsiveContainer>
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
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="period" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="succeeded" name="Succeeded" fill="#22B8CF" radius={[4, 4, 0, 0]} maxBarSize={24} />
              <Bar dataKey="blocked" name="Blocked" fill="#7256E8" radius={[4, 4, 0, 0]} maxBarSize={24} />
              <Bar dataKey="failed" name="Failed" fill="#F43F5E" radius={[4, 4, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 4. Agent Activity */}
      <div className="lg:col-span-6 bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-[#151A2B] dark:text-white">Agent Activity Volume</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Executions by registered agent · Demo Data</p>
        </div>
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={agentActivity} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
              <XAxis type="number" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis dataKey="name" type="category" width={68} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="runs" name="Runs" fill="#7256E8" radius={[0, 4, 4, 0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 5. Execution Latency */}
      <div className="lg:col-span-6 bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-[#151A2B] dark:text-white">Execution Latency (P50)</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Average end-to-end trace duration in ms</p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
            Avg {Math.round(trend.reduce((s, d) => s + d.latencyMs, 0) / trend.length)} ms
          </span>
        </div>
        <div className="h-[210px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="period" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="ms" />
              <Tooltip contentStyle={tooltipStyle} formatter={(val) => [`${val ?? 0} ms`, 'P50 Latency']} />
              <Line
                type="monotone"
                dataKey="latencyMs"
                name="Latency"
                stroke="#22B8CF"
                strokeWidth={2.2}
                dot={{ r: 3, fill: '#22B8CF' }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 6. Usage & Cost */}
      <div className="lg:col-span-6 bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-[#151A2B] dark:text-white">Usage & Estimated Cost</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Simulated model & tool spend (USD)</p>
          </div>
          <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-[#A5E65A] font-medium">
            ${trend.reduce((s, d) => s + d.costUsd, 0).toFixed(2)} est.
          </span>
        </div>
        <div className="h-[210px] w-full">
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
              <Tooltip contentStyle={tooltipStyle} formatter={(val) => [`$${Number(val ?? 0).toFixed(2)}`, 'Est. Cost']} />
              <Area
                type="monotone"
                dataKey="costUsd"
                name="Estimated Cost"
                stroke="#65A30D"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#costGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
