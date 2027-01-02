import React, { useState } from 'react';
import { Loader2, Play, Plus, Search, X } from 'lucide-react';
import { AgentRecord, AgentStatus } from '../../types';
import { AgentStatusLabel } from '../../components/ui/StatusIndicator';
import { DemoNotice } from '../../components/ui/DemoNotice';

interface AgentsPageProps {
  agents: AgentRecord[];
  isLiveDatabase?: boolean;
  isRunningSimulation?: boolean;
  onAddAgent: (agent: AgentRecord) => void;
  onToggleAgentStatus: (agentId: string) => void;
  onRunSimulatedAgent?: (targetAgentId?: string) => void;
}

export const AgentsPage: React.FC<AgentsPageProps> = ({
  agents,
  isLiveDatabase = false,
  isRunningSimulation = false,
  onAddAgent,
  onToggleAgentStatus,
  onRunSimulatedAgent,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AgentStatus>('all');
  const [envFilter, setEnvFilter] = useState<'all' | 'Production' | 'Staging' | 'Sandbox'>('all');
  const [modalOpen, setModalOpen] = useState(false);

  // Register modal fields
  const [name, setName] = useState('');
  const [framework, setFramework] = useState('LangGraph');
  const [environment, setEnvironment] = useState<'Production' | 'Staging' | 'Sandbox'>('Staging');
  const [owner, setOwner] = useState('Platform Engineering');
  const [model, setModel] = useState('Gemini 2.5 Pro');
  const [description, setDescription] = useState('');
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const filtered = agents.filter((a) => {
    const q = search.toLowerCase();
    const matchesSearch =
      a.name.toLowerCase().includes(q) ||
      a.framework.toLowerCase().includes(q) ||
      a.owner.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
    const matchesEnv = envFilter === 'all' || a.environment === envFilter;
    return matchesSearch && matchesStatus && matchesEnv;
  });

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const newAgent: AgentRecord = {
      id: `agt-${Date.now()}`,
      name: name.trim(),
      slug: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description:
        description.trim() ||
        (isLiveDatabase
          ? 'Workspace agent registered in Supabase.'
          : 'Demo agent entry added locally in browser state.'),
      framework,
      environment,
      owner: owner.trim() || 'Platform Engineering',
      status: 'active',
      healthScore: 100,
      lastExecution: 'Not yet executed',
      totalExecutions: 0,
      successRate: 100,
      avgLatencyMs: 0,
      blockedCount: 0,
      allowedTools: ['read.default'],
      model,
    };
    onAddAgent(newAgent);
    setModalOpen(false);
    setName('');
    setDescription('');
    setFormNotice(
      isLiveDatabase
        ? `Saved "${newAgent.name}" to your Supabase workspace. No external runtime webhook or API credentials were provisioned.`
        : `Added "${newAgent.name}" to local demo state only. No backend registry or API credentials were provisioned.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#151A2B] dark:text-white">
            Agents
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {isLiveDatabase
              ? 'Inventory, health scores, frameworks, and simulated event emitter · Live Supabase'
              : 'Inventory, health scores, frameworks, and environment controls · Demo Data'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {isLiveDatabase && onRunSimulatedAgent && (
            <button
              type="button"
              disabled={isRunningSimulation}
              onClick={() => onRunSimulatedAgent()}
              title="Emit a clearly labeled Simulated Demo Agent run through the live Supabase ingestion path"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white dark:bg-[#151A2B] border border-[#7256E8]/40 hover:border-[#7256E8] disabled:opacity-60 text-[#7256E8] dark:text-[#C4B5FD] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {isRunningSimulation ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>{isRunningSimulation ? 'Running...' : 'Run Simulated Agent'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Register Agent</span>
          </button>
        </div>
      </div>

      {formNotice && <DemoNotice text={formNotice} />}

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by agent name, framework, or owner"
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
          />
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto">
          {(['all', 'active', 'paused', 'degraded', 'offline'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-white dark:bg-[#151A2B] text-[#151A2B] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <select
          value={envFilter}
          onChange={(e) => setEnvFilter(e.target.value as typeof envFilter)}
          aria-label="Filter by environment"
          className="px-3 py-2 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#151A2B] dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7256E8] cursor-pointer"
        >
          <option value="all">All Environments</option>
          <option value="Production">Production</option>
          <option value="Staging">Staging</option>
          <option value="Sandbox">Sandbox</option>
        </select>
      </div>

      {/* Agents Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-[#151A2B] dark:text-white">
            {agents.length === 0
              ? 'No agents registered in your Supabase workspace yet'
              : 'No agents match your filters'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {agents.length === 0
              ? 'Click Run Simulated Agent to auto-register the built-in Simulated Demo Agent and ingest your first trace.'
              : 'Try adjusting search terms or environment filters.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((agent) => {
            const healthColor =
              agent.healthScore >= 90
                ? 'bg-emerald-500 dark:bg-[#A5E65A]'
                : agent.healthScore >= 75
                  ? 'bg-amber-500'
                  : 'bg-rose-500';
            return (
              <div
                key={agent.id}
                className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-semibold text-[#151A2B] dark:text-white truncate">
                        {agent.name}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {agent.framework} · {agent.environment} · {agent.model}
                      </p>
                    </div>
                    <AgentStatusLabel status={agent.status} />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-3">
                    {agent.description}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-500 dark:text-slate-400">
                        {isLiveDatabase ? 'Health Score' : 'Health Score (Demo)'}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-[#151A2B] dark:text-white">
                        {agent.healthScore}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${healthColor}`}
                        style={{ width: `${agent.healthScore}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <p className="text-slate-400">Runs</p>
                      <p className="font-mono tabular-nums font-medium text-[#151A2B] dark:text-white">
                        {agent.totalExecutions.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Success</p>
                      <p className="font-mono tabular-nums font-medium text-[#151A2B] dark:text-white">
                        {agent.successRate.toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Blocked</p>
                      <p className="font-mono tabular-nums font-medium text-[#151A2B] dark:text-white">
                        {agent.blockedCount}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400 truncate pr-2">
                      {agent.owner} · {agent.lastExecution}
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      {isLiveDatabase && onRunSimulatedAgent && (
                        <button
                          type="button"
                          disabled={isRunningSimulation}
                          onClick={() => onRunSimulatedAgent(agent.id)}
                          className="inline-flex items-center gap-1 font-semibold text-[#22B8CF] hover:underline disabled:opacity-50 whitespace-nowrap cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          <span>Simulate</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleAgentStatus(agent.id)}
                        className="font-semibold text-[#7256E8] dark:text-[#C4B5FD] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        {agent.status === 'active'
                          ? isLiveDatabase ? 'Pause' : 'Pause (demo)'
                          : isLiveDatabase ? 'Resume' : 'Resume (demo)'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Register Agent Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101522]/60 backdrop-blur-[2px]">
          <div className="w-full max-w-lg bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#151A2B] dark:text-white">
                Register Agent (Demo UI)
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRegister} className="p-6 space-y-4">
              <DemoNotice text="Adds a placeholder agent record to browser state only. No gateway tokens or live hooks are created." />
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Agent Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Claims Triage Assistant"
                  className="w-full px-3.5 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Framework</label>
                  <select
                    value={framework}
                    onChange={(e) => setFramework(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                  >
                    <option>LangGraph</option>
                    <option>CrewAI</option>
                    <option>AutoGen</option>
                    <option>OpenAI Agents SDK</option>
                    <option>MCP Worker</option>
                    <option>Custom SDK</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Environment</label>
                  <select
                    value={environment}
                    onChange={(e) => setEnvironment(e.target.value as typeof environment)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                  >
                    <option>Staging</option>
                    <option>Sandbox</option>
                    <option>Production</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Owning Team</label>
                  <input
                    type="text"
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Primary Model</label>
                  <input
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Briefly describe the agent's operational purpose..."
                  className="w-full px-3.5 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-sm font-semibold cursor-pointer"
                >
                  Add to Demo List
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
