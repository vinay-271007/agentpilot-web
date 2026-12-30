import React from 'react';
import {
  FileBarChart2,
  AlertOctagon,
  Repeat,
  ClipboardCheck,
  Gauge,
  GitCompare,
} from 'lucide-react';
import { DemoNotice } from '../../components/ui/DemoNotice';

export const IntelligenceLabPage: React.FC = () => {
  const placeholderCards = [
    {
      Icon: FileBarChart2,
      title: 'Performance Reports',
      description: 'Automated weekly briefings aggregating task completion, cost per resolved workflow, and SLA adherence across environments.',
      planned: 'Planned server-side Gemini API synthesis',
    },
    {
      Icon: AlertOctagon,
      title: 'Failure Analysis',
      description: 'Root-cause grouping across failed tool invocations, timeout patterns, and policy denials to pinpoint flaky connectors.',
      planned: 'Sample view using Demo Data',
    },
    {
      Icon: Repeat,
      title: 'Repeated Error Detection',
      description: 'Automatic clustering of recurring hallucinated parameters, malformed JSON payloads, and retry loops.',
      planned: 'Future pattern clustering pipeline',
    },
    {
      Icon: ClipboardCheck,
      title: 'Output Evaluation',
      description: 'Customizable grading rubrics checking accuracy, tone compliance, citation grounding, and redaction integrity.',
      planned: 'Future Gemini API evaluator integration',
    },
    {
      Icon: Gauge,
      title: 'Quality Scoring',
      description: 'Track longitudinal rubric scores per agent release without relying on opaque vanity metrics.',
      planned: 'Placeholder schema ready',
    },
    {
      Icon: GitCompare,
      title: 'Version Comparisons',
      description: 'Side-by-side regression diffs comparing prompt revisions, model upgrades, and tool permission changes against golden datasets.',
      planned: 'Planned Phase 3 evaluation runner',
    },
  ];

  const versionPreview = [
    { release: 'v1.4 (Baseline)', model: 'Gemini 2.0 Flash', tasks: '250 sample runs', passRate: '89.2%', latency: '940 ms', notes: 'Occasional duplicate lookup calls' },
    { release: 'v1.5 (Candidate)', model: 'Gemini 2.5 Pro', tasks: '250 sample runs', passRate: '95.6%', latency: '680 ms', notes: 'Cleaner escalation formatting (demo)' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#151A2B] dark:text-white">
            Intelligence & Evaluation Lab
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Placeholder workspace architecture for future automated evaluations and Gemini API analysis.
          </p>
        </div>
        <DemoNotice compact />
      </div>

      <DemoNotice text="Placeholder Module (Phase 1) — No live AI evaluation jobs or Gemini API calls are connected yet. Metrics below illustrate the planned layout for server-side evaluation pipelines." />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {placeholderCards.map((card) => (
          <div
            key={card.title}
            className="bg-white dark:bg-[#151A2B] border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <card.Icon className="w-5 h-5 text-[#7256E8] dark:text-[#C4B5FD] mb-3" />
              <h2 className="font-display text-base font-semibold text-[#151A2B] dark:text-white mb-1.5">
                {card.title}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {card.description}
              </p>
            </div>
            <p className="text-[11px] font-medium text-[#22B8CF] pt-3 border-t border-slate-100 dark:border-slate-800">
              {card.planned}
            </p>
          </div>
        ))}
      </div>

      {/* Placeholder Version Comparison Table */}
      <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-[#151A2B] dark:text-white">
            Example Version Comparison Layout (Simulated Demo Data)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Illustrates how Support Resolution Agent releases will compare once evaluation runners are wired.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20">
                <th className="py-3 px-5 font-medium">Release</th>
                <th className="py-3 px-4 font-medium">Model</th>
                <th className="py-3 px-4 font-medium">Eval Set</th>
                <th className="py-3 px-4 font-medium text-right">Rubric Pass Rate</th>
                <th className="py-3 px-4 font-medium text-right">Avg Latency</th>
                <th className="py-3 px-5 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
              {versionPreview.map((row) => (
                <tr key={row.release}>
                  <td className="py-3 px-5 font-medium text-[#151A2B] dark:text-white whitespace-nowrap">{row.release}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">{row.model}</td>
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">{row.tasks}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-[#A5E65A]">{row.passRate}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">{row.latency}</td>
                  <td className="py-3 px-5 text-xs text-slate-500 dark:text-slate-400">{row.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
