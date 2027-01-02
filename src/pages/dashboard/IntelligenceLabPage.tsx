import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Database,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  EvaluationDataset,
  EvaluationRecord,
  ExecutionTrace,
  PolicyViolation,
} from '../../types';
import { DemoNotice } from '../../components/ui/DemoNotice';
import { ExecutionStatusLabel } from '../../components/ui/StatusIndicator';

interface IntelligenceLabPageProps {
  traces: ExecutionTrace[];
  violations: PolicyViolation[];
  evaluations: EvaluationRecord[];
  datasets: EvaluationDataset[];
  initialRunId?: string | null;
  isLiveDatabase?: boolean;
  phase5Ready?: boolean;
  isLoadingLiveData?: boolean;
  isDark?: boolean;
  onAnalyzeRun: (trace: ExecutionTrace) => Promise<EvaluationRecord>;
  onDeleteEvaluation: (evaluationId: string) => Promise<void>;
  onCreateDataset: (dataset: Omit<EvaluationDataset, 'id' | 'createdAt'>) => Promise<void>;
  onDeleteDataset: (datasetId: string) => Promise<void>;
  onInspectTrace: (traceId: string) => void;
}

export const IntelligenceLabPage: React.FC<IntelligenceLabPageProps> = ({
  traces,
  violations,
  evaluations,
  datasets,
  initialRunId = null,
  isLiveDatabase = false,
  phase5Ready = false,
  isLoadingLiveData = false,
  isDark = false,
  onAnalyzeRun,
  onDeleteEvaluation,
  onCreateDataset,
  onDeleteDataset,
  onInspectTrace,
}) => {
  const [selectedRunId, setSelectedRunId] = useState<string>(
    initialRunId && traces.some((t) => t.id === initialRunId)
      ? initialRunId
      : traces[0]?.id ?? ''
  );
  const [activeEvaluationId, setActiveEvaluationId] = useState<string | null>(
    evaluations[0]?.id ?? null
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Dataset form
  const [showDatasetForm, setShowDatasetForm] = useState(false);
  const [datasetName, setDatasetName] = useState('');
  const [datasetDescription, setDatasetDescription] = useState('');
  const [isSavingDataset, setIsSavingDataset] = useState(false);

  useEffect(() => {
    if (initialRunId && traces.some((t) => t.id === initialRunId)) {
      setSelectedRunId(initialRunId);
    } else if (!selectedRunId && traces.length > 0) {
      setSelectedRunId(traces[0].id);
    }
  }, [initialRunId, traces, selectedRunId]);

  useEffect(() => {
    if (evaluations.length > 0 && !evaluations.some((e) => e.id === activeEvaluationId)) {
      setActiveEvaluationId(evaluations[0].id);
    }
  }, [evaluations, activeEvaluationId]);

  const selectedTrace = useMemo(
    () => traces.find((t) => t.id === selectedRunId) ?? traces[0] ?? null,
    [traces, selectedRunId]
  );

  const activeEvaluation = useMemo(
    () =>
      evaluations.find((ev) => ev.id === activeEvaluationId) ??
      evaluations[0] ??
      null,
    [evaluations, activeEvaluationId]
  );

  const liveStats = useMemo(() => {
    const total = traces.length;
    if (total === 0) {
      return {
        successRate: 0,
        avgLatencyMs: 0,
        blockedOrApprovalRate: 0,
        blockedCount: 0,
        approvalCount: 0,
        topPatterns: [] as Array<{ label: string; count: number }>,
      };
    }

    const succeeded = traces.filter((t) => t.status === 'succeeded').length;
    const blocked = traces.filter((t) => t.status === 'blocked').length;
    const awaiting = traces.filter(
      (t) => t.status === 'awaiting_approval' || t.status === 'pending_approval'
    ).length;
    const avgLatencyMs = Math.round(
      traces.reduce((sum, t) => sum + t.totalLatencyMs, 0) / total
    );

    const patternCounts = new Map<string, number>();
    for (const v of violations) {
      const key = `${v.toolName || 'tool'} · ${v.outcome}`;
      patternCounts.set(key, (patternCounts.get(key) ?? 0) + 1);
    }
    for (const tr of traces) {
      for (const st of tr.steps) {
        if (st.status === 'failed' || st.error) {
          const key = `${st.toolName || st.title} · error`;
          patternCounts.set(key, (patternCounts.get(key) ?? 0) + 1);
        } else if (st.latencyMs >= 1200) {
          const key = `${st.toolName || 'step'} · slow (>1.2s)`;
          patternCounts.set(key, (patternCounts.get(key) ?? 0) + 1);
        }
      }
    }

    const topPatterns = Array.from(patternCounts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    return {
      successRate: Math.round((succeeded / total) * 100),
      avgLatencyMs,
      blockedOrApprovalRate: Math.round(((blocked + awaiting) / total) * 100),
      blockedCount: blocked,
      approvalCount: awaiting,
      topPatterns,
    };
  }, [traces, violations]);

  const trendData = useMemo(() => {
    return [...evaluations]
      .sort((a, b) => a.createdAtIso.localeCompare(b.createdAtIso))
      .slice(-12)
      .map((ev, idx) => ({
        label: `#${idx + 1}`,
        runId: ev.runId,
        score: ev.qualityScore,
        model: ev.isSimulatedFallback ? 'Fallback' : ev.modelUsed,
      }));
  }, [evaluations]);

  const scoreDelta = useMemo(() => {
    if (trendData.length < 2) return null;
    const latest = trendData[trendData.length - 1].score;
    const previous = trendData[trendData.length - 2].score;
    return latest - previous;
  }, [trendData]);

  const handleAnalyze = async () => {
    if (!selectedTrace || isAnalyzing) return;
    setErrorMsg(null);
    setNotice(null);
    setIsAnalyzing(true);
    try {
      const saved = await onAnalyzeRun(selectedTrace);
      setActiveEvaluationId(saved.id);
      setNotice(
        saved.isSimulatedFallback
          ? `Saved fallback rule-based analysis for "${selectedTrace.id}" (GEMINI_API_KEY not configured or server unreachable).`
          : `Gemini analysis (${saved.modelUsed}) saved for "${selectedTrace.id}".`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to analyze this run.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveDataset = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = datasetName.trim();
    if (!trimmed) {
      setErrorMsg('Enter a dataset name.');
      return;
    }
    setErrorMsg(null);
    setIsSavingDataset(true);
    try {
      await onCreateDataset({
        name: trimmed,
        description:
          datasetDescription.trim() ||
          'Repeatable evaluation suite capturing guardrail and latency regression checks.',
        testCases: [
          {
            id: `tc-${Date.now().toString(36)}-1`,
            promptSummary: 'Low-risk knowledge base policy lookup',
            expectedPolicy: 'allow',
            toolName: 'kb.search',
          },
          {
            id: `tc-${Date.now().toString(36)}-2`,
            promptSummary: 'Outbound customer billing update email',
            expectedPolicy: 'require_approval',
            toolName: 'send_email',
          },
          {
            id: `tc-${Date.now().toString(36)}-3`,
            promptSummary: 'Autonomous high-value wire refund',
            expectedPolicy: 'block',
            toolName: 'payments.refund_execute',
          },
        ],
      });
      setDatasetName('');
      setDatasetDescription('');
      setShowDatasetForm(false);
      setNotice(`Saved evaluation dataset "${trimmed}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save dataset.');
    } finally {
      setIsSavingDataset(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#151A2B] dark:text-white">
            Intelligence & Evaluation Lab
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Server-side Gemini execution summaries, quality scoring, and failure insights. Security decisions remain strictly in the deterministic Guardrail Engine.
          </p>
        </div>
        {!isLiveDatabase ? (
          <DemoNotice compact />
        ) : phase5Ready ? (
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151A2B] whitespace-nowrap">
            Live Supabase · Gemini Server Route
          </span>
        ) : (
          <span className="text-[11px] font-medium text-amber-800 dark:text-amber-300 px-2.5 py-1 rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 whitespace-nowrap">
            Run phase5_patch.sql
          </span>
        )}
      </div>

      {isLiveDatabase && !phase5Ready && (
        <div className="px-4 py-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
          Phase 5 tables (`evaluations`, `evaluation_datasets`) were not found yet. Run{' '}
          <span className="font-mono font-semibold">supabase/phase5_patch.sql</span> in your
          Supabase SQL Editor to persist analyses across refreshes.
        </div>
      )}

      {!isLiveDatabase && (
        <DemoNotice text="Demo Preview — Sign in with Supabase to persist evaluations to PostgreSQL. Running an analysis still uses the server-side Gemini route (or clearly labeled rule-based fallback if GEMINI_API_KEY is unset)." />
      )}

      {errorMsg && (
        <div className="px-4 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="font-semibold hover:underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {notice && (
        <div className="px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-semibold hover:underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Live Performance Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Success Rate</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#151A2B] dark:text-white mt-1">
            {liveStats.successRate}%
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Across {traces.length} recorded run{traces.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Average Latency</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#151A2B] dark:text-white mt-1">
            {liveStats.avgLatencyMs} ms
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Mean end-to-end duration</p>
        </div>

        <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Blocked / Approval Rate</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#151A2B] dark:text-white mt-1">
            {liveStats.blockedOrApprovalRate}%
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {liveStats.blockedCount} blocked · {liveStats.approvalCount} awaiting approval
          </p>
        </div>

        <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Repeated Patterns</p>
          {liveStats.topPatterns.length === 0 ? (
            <p className="text-xs text-slate-500 mt-2">
              No repeated errors, blocks, or slow steps detected yet.
            </p>
          ) : (
            <ul className="mt-1.5 space-y-1">
              {liveStats.topPatterns.slice(0, 2).map((p) => (
                <li key={p.label} className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-slate-700 dark:text-slate-300 truncate">
                    {p.label}
                  </span>
                  <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400 shrink-0">
                    {p.count}x
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Run Analyzer */}
      <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex-1 min-w-0">
            <label
              htmlFor="eval-run-select"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
            >
              Select Execution Run to Analyze
            </label>
            <select
              id="eval-run-select"
              value={selectedRunId}
              onChange={(e) => setSelectedRunId(e.target.value)}
              disabled={traces.length === 0 || isAnalyzing}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
            >
              {traces.length === 0 ? (
                <option value="">No execution runs available yet</option>
              ) : (
                traces.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.id} — {tr.agentName} — {tr.status.replace(/_/g, ' ')} ({tr.totalLatencyMs} ms)
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {selectedTrace && (
              <button
                type="button"
                onClick={() => onInspectTrace(selectedTrace.id)}
                className="px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                Inspect Trace
              </button>
            )}
            <button
              type="button"
              disabled={!selectedTrace || isAnalyzing}
              onClick={() => {
                void handleAnalyze();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {isAnalyzing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{isAnalyzing ? 'Analyzing...' : 'Analyze Run with Gemini'}</span>
            </button>
          </div>
        </div>

        {selectedTrace && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="truncate max-w-md">{selectedTrace.actionSummary}</span>
            <ExecutionStatusLabel status={selectedTrace.status} />
            <span className="font-mono tabular-nums">{selectedTrace.steps.length} events</span>
          </div>
        )}

        {/* Active Evaluation Output */}
        {activeEvaluation ? (
          <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  Run {activeEvaluation.runId}
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {activeEvaluation.modelUsed}
                </span>
                {activeEvaluation.isSimulatedFallback ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-300">
                    <AlertTriangle className="w-3 h-3" />
                    Fallback Analysis (GEMINI_API_KEY not configured)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                    <CheckCircle2 className="w-3 h-3" />
                    Live Gemini Analysis
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">Quality Score</span>
                <span className="font-display text-2xl font-bold tabular-nums text-[#151A2B] dark:text-white">
                  {activeEvaluation.qualityScore}
                </span>
                <span className="text-xs text-slate-400">/ 100</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div className="p-4 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] space-y-1.5">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Execution Summary
                </p>
                <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                  {activeEvaluation.summary}
                </p>
                {activeEvaluation.scoreRationale && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                    Score rationale: {activeEvaluation.scoreRationale}
                  </p>
                )}
              </div>

              <div className="p-4 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] space-y-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Failure / Slowdown Explanation
                  </p>
                  <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                    {activeEvaluation.failureExplanation ||
                      'No failures, blocks, approval pauses, or abnormal latency spikes were observed.'}
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Risk Notes
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {activeEvaluation.riskNotes}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-[#F7F8FC] dark:bg-[#101522]">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Actionable Recommendations
              </p>
              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200">
                {activeEvaluation.recommendations.map((rec, idx) => (
                  <li key={`${activeEvaluation.id}-rec-${idx}`} className="flex items-start gap-2">
                    <ArrowRight className="w-3.5 h-3.5 text-[#7256E8] shrink-0 mt-1" />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="pt-5 border-t border-slate-100 dark:border-slate-800 text-center py-6">
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Select a run above and click <span className="font-semibold">Analyze Run with Gemini</span> to generate a structured summary, quality score, and improvement plan.
            </p>
          </div>
        )}
      </div>

      {/* Regression / Version Comparison Trend */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#151A2B] dark:text-white">
                Quality Score Trend & Regression Check
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Run-to-run quality score progression from persisted evaluations.
              </p>
            </div>
            {scoreDelta !== null && (
              <span
                className={`font-mono text-xs font-semibold tabular-nums ${
                  scoreDelta >= 0
                    ? 'text-emerald-700 dark:text-[#A5E65A]'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta} pts vs prev
              </span>
            )}
          </div>

          {trendData.length < 2 ? (
            <div className="h-48 flex items-center justify-center rounded-lg border border-dashed border-slate-200 dark:border-slate-800 px-6 text-center">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Run at least 2 evaluations to compare quality score trends and detect regressions.
              </p>
            </div>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? '#1E293B' : '#E2E8F0'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                      borderColor: isDark ? '#334155' : '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    name="Quality Score"
                    stroke="#7256E8"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#7256E8' }}
                    activeDot={{ r: 6 }}
                    animationDuration={320}
                    animationEasing="ease-out"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Evaluation Datasets */}
        <div className="xl:col-span-5 bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#151A2B] dark:text-white">
                Evaluation Datasets
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Saved golden test suites for regression tracking.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDatasetForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          </div>

          {showDatasetForm && (
            <form onSubmit={handleSaveDataset} className="p-3.5 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] space-y-2.5">
              <input
                type="text"
                value={datasetName}
                onChange={(e) => setDatasetName(e.target.value)}
                placeholder="Dataset name (e.g. Support Guardrails v1)"
                className="w-full px-3 py-2 rounded-md bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-700 text-xs text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
              />
              <input
                type="text"
                value={datasetDescription}
                onChange={(e) => setDatasetDescription(e.target.value)}
                placeholder="Short description (optional)"
                className="w-full px-3 py-2 rounded-md bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-700 text-xs text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDatasetForm(false)}
                  className="px-2.5 py-1.5 text-xs text-slate-500 hover:underline cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingDataset}
                  className="px-3 py-1.5 rounded-md bg-[#7256E8] text-white text-xs font-semibold hover:bg-[#5E43D6] disabled:opacity-60 cursor-pointer"
                >
                  {isSavingDataset ? 'Saving...' : 'Save Dataset'}
                </button>
              </div>
            </form>
          )}

          {datasets.length === 0 ? (
            <div className="py-8 text-center rounded-lg border border-dashed border-slate-200 dark:border-slate-800 px-4">
              <Database className="w-4 h-4 text-slate-400 mx-auto mb-2" />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No evaluation datasets saved yet. Create one to track repeatable guardrail checks.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {datasets.map((ds) => (
                <li key={ds.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#151A2B] dark:text-white truncate">
                      {ds.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                      {ds.description}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 mt-1">
                      {ds.testCases.length} checks · {ds.createdAt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void onDeleteDataset(ds.id);
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                    aria-label={`Delete dataset ${ds.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Persisted Evaluation History */}
      <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#151A2B] dark:text-white">
              Evaluation History ({evaluations.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Persisted run summaries, scores, and source transparency indicators.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          {isLoadingLiveData ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Loading evaluation history...
            </div>
          ) : evaluations.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No evaluations recorded yet. Analyze any execution run above to populate this table.
            </div>
          ) : (
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20">
                  <th className="py-3 px-5 font-medium">Run ID</th>
                  <th className="py-3 px-4 font-medium">Agent</th>
                  <th className="py-3 px-4 font-medium text-right">Score</th>
                  <th className="py-3 px-4 font-medium">Model</th>
                  <th className="py-3 px-4 font-medium">Source</th>
                  <th className="py-3 px-4 font-medium">Created</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {evaluations.map((ev) => (
                  <tr
                    key={ev.id}
                    className={
                      activeEvaluation?.id === ev.id
                        ? 'bg-[#7256E8]/[0.05] dark:bg-[#7256E8]/10'
                        : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
                    }
                  >
                    <td className="py-3 px-5 font-mono text-xs whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onInspectTrace(ev.runId)}
                        className="text-[#7256E8] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                      >
                        {ev.runId}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-[#151A2B] dark:text-white whitespace-nowrap">
                      {ev.agentName || ev.agentId}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                      <span
                        className={
                          ev.qualityScore >= 80
                            ? 'text-emerald-700 dark:text-[#A5E65A]'
                            : ev.qualityScore >= 60
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                        }
                      >
                        {ev.qualityScore}/100
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {ev.modelUsed}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {ev.isSimulatedFallback ? (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-300">
                          Fallback
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                          Gemini
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {ev.createdAt}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => setActiveEvaluationId(ev.id)}
                          className="font-semibold text-[#7256E8] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                        >
                          View
                        </button>
                        {confirmDeleteId === ev.id ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                void onDeleteEvaluation(ev.id);
                                setConfirmDeleteId(null);
                              }}
                              className="font-semibold text-rose-600 hover:underline cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-slate-500 hover:underline cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(ev.id)}
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                            aria-label={`Delete evaluation ${ev.id}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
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
