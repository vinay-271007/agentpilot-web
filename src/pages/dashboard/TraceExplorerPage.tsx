import React, { useState, useEffect } from 'react';
import {
  Search,
  MessageSquare,
  Cpu,
  Wrench,
  ShieldCheck,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Play,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { ExecutionStatus, ExecutionTrace, TraceStep } from '../../types';
import { ExecutionStatusLabel, RiskTextLabel } from '../../components/ui/StatusIndicator';
import { DemoNotice } from '../../components/ui/DemoNotice';

interface TraceExplorerPageProps {
  traces: ExecutionTrace[];
  selectedTraceId: string | null;
  onSelectTrace: (id: string) => void;
  isLiveDatabase?: boolean;
  isLoadingLiveData?: boolean;
  isRunningSimulation?: boolean;
  onRunSimulatedAgent?: () => void;
  onSummarizeRun?: (traceId: string) => void;
}

const STEP_META: Record<TraceStep['type'], { label: string; Icon: React.FC<{ className?: string }>; color: string }> = {
  prompt: { label: 'Agent Start / Trigger', Icon: MessageSquare, color: 'text-slate-600 dark:text-slate-300' },
  model_call: { label: 'Model Call', Icon: Cpu, color: 'text-[#22B8CF]' },
  tool_call: { label: 'Tool Request', Icon: Wrench, color: 'text-[#7256E8] dark:text-[#C4B5FD]' },
  policy_check: { label: 'Policy Check', Icon: ShieldCheck, color: 'text-amber-600 dark:text-amber-400' },
  approval_gate: { label: 'Approval Gate', Icon: UserCheck, color: 'text-amber-700 dark:text-amber-400' },
  output: { label: 'Completion / Result', Icon: CheckCircle2, color: 'text-emerald-700 dark:text-[#A5E65A]' },
};

export const TraceExplorerPage: React.FC<TraceExplorerPageProps> = ({
  traces,
  selectedTraceId,
  onSelectTrace,
  isLiveDatabase = false,
  isLoadingLiveData = false,
  isRunningSimulation = false,
  onRunSimulatedAgent,
  onSummarizeRun,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ExecutionStatus>('all');

  const filtered = traces.filter((t) => {
    const q = search.toLowerCase();
    const matchesSearch =
      t.agentName.toLowerCase().includes(q) ||
      t.actionSummary.toLowerCase().includes(q) ||
      t.id.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  useEffect(() => {
    if (!selectedTraceId && filtered.length > 0) {
      onSelectTrace(filtered[0].id);
    }
  }, [selectedTraceId, filtered, onSelectTrace]);

  const activeTrace = traces.find((t) => t.id === selectedTraceId) || filtered[0] || null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#151A2B] dark:text-white">
            Trace Explorer
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {isLiveDatabase
              ? 'Live persisted agent_runs and step-by-step events from Supabase (sensitive metadata auto-redacted).'
              : 'Inspect model calls, tool invocations, latency, errors, and policy decisions step by step.'}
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
              Live Supabase
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Execution List */}
        <div className="xl:col-span-5 bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search run ID, agent, or action"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
              />
            </div>
            <div className="flex items-center gap-1 overflow-x-auto">
              {([
                { id: 'all', label: 'All' },
                { id: 'pending_approval', label: 'Pending' },
                { id: 'blocked', label: 'Blocked' },
                { id: 'succeeded', label: 'Succeeded' },
                { id: 'failed', label: 'Failed' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-[#7256E8] text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[640px] overflow-y-auto">
            {isLoadingLiveData ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Loading persisted runs from Supabase...
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-xs text-slate-500">
                  {traces.length === 0 && isLiveDatabase
                    ? 'No persisted runs in Supabase yet. Click Run Simulated Agent to generate your first trace.'
                    : 'No execution traces match this filter.'}
                </p>
              </div>
            ) : (
              filtered.map((tr) => {
                const selected = activeTrace?.id === tr.id;
                return (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => onSelectTrace(tr.id)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#7256E8]/[0.07] dark:bg-[#7256E8]/15'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 truncate">
                          {tr.id}
                        </span>
                        {tr.isSimulated && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 shrink-0">
                            Simulated
                          </span>
                        )}
                      </div>
                      <ExecutionStatusLabel status={tr.status} />
                    </div>
                    <p className="text-sm font-semibold text-[#151A2B] dark:text-white leading-snug mb-1">
                      {tr.agentName}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mb-2">
                      {tr.actionSummary}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-mono tabular-nums">
                        {tr.totalLatencyMs} ms · ${tr.estimatedCostUsd.toFixed(4)}
                      </span>
                      <RiskTextLabel level={tr.riskLevel} />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Trace Timeline Detail */}
        <div className="xl:col-span-7 bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 sm:p-6">
          {!activeTrace ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-slate-500">
                {traces.length === 0 && isLiveDatabase
                  ? 'No execution traces found in Supabase.'
                  : 'Select an execution trace to inspect its timeline.'}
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
            <div className="space-y-6">
              <div className="pb-5 border-b border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">{activeTrace.id}</span>
                    {activeTrace.isSimulated && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                        Simulated
                      </span>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{activeTrace.triggerSource}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{activeTrace.timestamp}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    {onSummarizeRun && (
                      <button
                        type="button"
                        onClick={() => onSummarizeRun(activeTrace.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-[#7256E8] dark:text-[#C4B5FD] hover:bg-[#7256E8]/8 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Summarize Run</span>
                      </button>
                    )}
                    <ExecutionStatusLabel status={activeTrace.status} />
                  </div>
                </div>
                <h2 className="font-display text-xl font-bold text-[#151A2B] dark:text-white">
                  {activeTrace.actionSummary}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 text-xs">
                  <div>
                    <p className="text-slate-400">Agent</p>
                    <p className="font-medium text-[#151A2B] dark:text-white mt-0.5">{activeTrace.agentName}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Risk Class</p>
                    <div className="mt-0.5"><RiskTextLabel level={activeTrace.riskLevel} /></div>
                  </div>
                  <div>
                    <p className="text-slate-400">Total Latency</p>
                    <p className="font-mono tabular-nums font-medium text-[#151A2B] dark:text-white mt-0.5">
                      {activeTrace.totalLatencyMs} ms
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">
                      {activeTrace.isSimulated ? 'Est. Cost (Sim)' : 'Est. Cost'}
                    </p>
                    <p className="font-mono tabular-nums font-medium text-[#151A2B] dark:text-white mt-0.5">
                      ${activeTrace.estimatedCostUsd.toFixed(4)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Policy Decision & Output Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-slate-100 dark:border-slate-800 text-xs">
                <div className="p-3.5 rounded-lg bg-[#F7F8FC] dark:bg-[#101522]">
                  <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">Policy Decision</p>
                  <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{activeTrace.policyDecision}</p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F7F8FC] dark:bg-[#101522]">
                  <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">Permitted Output</p>
                  <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{activeTrace.permittedOutput}</p>
                </div>
              </div>

              {/* Step-by-step Timeline */}
              <div>
                <h3 className="text-sm font-semibold text-[#151A2B] dark:text-white mb-4">
                  Step-by-step execution timeline ({activeTrace.steps.length} events)
                </h3>
                {activeTrace.steps.length === 0 ? (
                  <p className="text-xs text-slate-500">No step events recorded for this run.</p>
                ) : (
                  <ol className="space-y-4">
                    {activeTrace.steps.map((step) => {
                      const meta = STEP_META[step.type];
                      const Icon = meta.Icon;
                      const widthPct = Math.max(
                        8,
                        Math.min(100, Math.round((step.latencyMs / Math.max(activeTrace.totalLatencyMs, 1)) * 100))
                      );

                      return (
                        <li
                          key={step.id}
                          className="pb-4 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0 last:pb-0"
                        >
                          <div className="flex items-start justify-between gap-4 mb-1.5">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${meta.color}`} />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                  <span className="font-mono tabular-nums">0{step.stepNumber}</span>
                                  <span className={`font-medium ${meta.color}`}>
                                    {step.eventType ? step.eventType : meta.label}
                                  </span>
                                  {step.toolName && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-mono text-[#7256E8] dark:text-[#C4B5FD]">
                                        {step.toolName}
                                      </span>
                                    </>
                                  )}
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">{step.timestamp}</span>
                                  {step.decision && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="capitalize font-medium text-[#151A2B] dark:text-slate-200">
                                        policy:{step.decision}
                                      </span>
                                    </>
                                  )}
                                  {step.isSimulated && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                                      Simulated
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm font-semibold text-[#151A2B] dark:text-white mt-0.5">
                                  {step.title}
                                </p>
                              </div>
                            </div>
                            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                              {step.latencyMs} ms
                            </span>
                          </div>

                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pl-6 mb-2">
                            {step.detail}
                          </p>

                          {step.error && (
                            <div className="ml-6 mb-2 flex items-start gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300">
                              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                              <span>{step.error}</span>
                            </div>
                          )}

                          <div className="pl-6 space-y-2">
                            <div className="h-1 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  step.latencyMs >= 1200
                                    ? 'bg-amber-500'
                                    : step.decision === 'block'
                                      ? 'bg-rose-500'
                                      : 'bg-[#7256E8]'
                                }`}
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              {Object.entries(step.metadata).map(([k, v]) => (
                                <span key={k}>
                                  <span className="text-slate-400">{k}:</span> {v}
                                </span>
                              ))}
                              {typeof step.tokens === 'number' && (
                                <span>
                                  <span className="text-slate-400">tokens:</span> {step.tokens}
                                </span>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
