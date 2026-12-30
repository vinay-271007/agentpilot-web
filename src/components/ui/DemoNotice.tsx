import React from 'react';
import { Info } from 'lucide-react';

interface DemoNoticeProps {
  text?: string;
  className?: string;
  compact?: boolean;
}

export const DemoNotice: React.FC<DemoNoticeProps> = ({
  text = 'Demo Data — Simulated client-side state for Phase 1 preview. No live backend or security enforcement is connected.',
  className = '',
  compact = false,
}) => {
  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 ${className}`}
        title={text}
      >
        <Info className="w-3.5 h-3.5 text-[#7256E8]" />
        <span>Demo Data</span>
      </span>
    );
  }

  return (
    <div
      className={`flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg bg-[#7256E8]/[0.06] dark:bg-[#7256E8]/12 border border-[#7256E8]/15 dark:border-[#7256E8]/25 text-xs leading-relaxed text-slate-700 dark:text-slate-300 ${className}`}
      role="note"
    >
      <Info className="w-4 h-4 text-[#7256E8] dark:text-[#A5B4FC] shrink-0 mt-0.5" />
      <span>{text}</span>
    </div>
  );
};
