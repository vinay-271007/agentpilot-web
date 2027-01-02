import React from 'react';
import {
  CheckCircle2,
  Clock,
  PauseCircle,
  AlertTriangle,
  ShieldX,
  XCircle,
  MinusCircle,
} from 'lucide-react';
import { AgentStatus, ExecutionStatus, RiskLevel } from '../../types';

export const AgentStatusLabel: React.FC<{ status: AgentStatus }> = ({ status }) => {
  const map: Record<AgentStatus, { label: string; color: string; Icon: React.FC<{ className?: string }> }> = {
    active: { label: 'Active', color: 'text-emerald-700 dark:text-[#A5E65A]', Icon: CheckCircle2 },
    paused: { label: 'Paused', color: 'text-slate-600 dark:text-slate-400', Icon: PauseCircle },
    degraded: { label: 'Degraded', color: 'text-amber-700 dark:text-amber-400', Icon: AlertTriangle },
    offline: { label: 'Offline', color: 'text-rose-700 dark:text-rose-400', Icon: MinusCircle },
  };
  const { label, color, Icon } = map[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
};

export const ExecutionStatusLabel: React.FC<{ status: ExecutionStatus }> = ({ status }) => {
  const map: Record<ExecutionStatus, { label: string; color: string; Icon: React.FC<{ className?: string }> }> = {
    succeeded: { label: 'Succeeded', color: 'text-emerald-700 dark:text-[#A5E65A]', Icon: CheckCircle2 },
    blocked: { label: 'Blocked', color: 'text-rose-700 dark:text-rose-400', Icon: ShieldX },
    pending_approval: { label: 'Pending Approval', color: 'text-amber-700 dark:text-amber-400', Icon: Clock },
    awaiting_approval: { label: 'Awaiting Approval', color: 'text-amber-700 dark:text-amber-400', Icon: Clock },
    failed: { label: 'Failed', color: 'text-rose-700 dark:text-rose-400', Icon: XCircle },
  };
  const { label, color, Icon } = map[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
};

export const RiskTextLabel: React.FC<{ level: RiskLevel }> = ({ level }) => {
  const map: Record<RiskLevel, { label: string; color: string }> = {
    low: { label: 'Low', color: 'text-slate-600 dark:text-slate-400' },
    medium: { label: 'Medium', color: 'text-cyan-700 dark:text-[#22B8CF]' },
    high: { label: 'High', color: 'text-amber-700 dark:text-amber-400' },
    critical: { label: 'Critical', color: 'text-rose-700 dark:text-rose-400' },
  };
  const { label, color } = map[level];
  return <span className={`text-xs font-semibold whitespace-nowrap ${color}`}>{label}</span>;
};
