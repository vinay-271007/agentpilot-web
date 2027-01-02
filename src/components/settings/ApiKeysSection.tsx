import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  Loader2,
  Plus,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import type { ApiKeyRecord } from '../../types';
import { generateScopedApiKey } from '../../lib/apiKeys';

interface ApiKeysSectionProps {
  apiKeys: ApiKeyRecord[];
  isLiveDatabase: boolean;
  phase6Ready: boolean;
  onCreateApiKey: (input: {
    id: string;
    name: string;
    keyPrefix: string;
    keyHash: string;
    scopes: string[];
  }) => Promise<ApiKeyRecord>;
  onRevokeApiKey: (keyId: string) => Promise<void>;
}

const AVAILABLE_SCOPES = [
  { id: 'ingest:events', label: 'ingest:events', desc: 'Send runs, tool events, and receive guardrail decisions' },
  { id: 'approvals:read', label: 'approvals:read', desc: 'Poll human approval decisions via GET /api/v1/approvals/:id' },
];

export const ApiKeysSection: React.FC<ApiKeysSectionProps> = ({
  apiKeys,
  isLiveDatabase,
  phase6Ready,
  onCreateApiKey,
  onRevokeApiKey,
}) => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [selectedScopes, setSelectedScopes] = useState<string[]>([
    'ingest:events',
    'approvals:read',
  ]);
  const [isCreating, setIsCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  // One-time plaintext reveal modal state (cleared immediately on close)
  const [revealedKey, setRevealedKey] = useState<{ name: string; plaintext: string; prefix: string } | null>(null);
  const [copiedRevealed, setCopiedRevealed] = useState(false);

  // Quickstart snippet state
  const [snippetTab, setSnippetTab] = useState<'curl' | 'sdk'>('curl');
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const baseUrl = useMemo(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    return 'http://localhost:3000';
  }, []);

  const curlSnippet = `curl -X POST "${baseUrl}/api/v1/ingest" \\
  -H "Authorization: Bearer $AGENTPILOT_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "agent_id": "billing-agent-prod",
    "agent_name": "Billing Support Agent",
    "run_id": "run-external-001",
    "event_type": "tool_request",
    "tool_name": "payments.refund",
    "action_name": "Refund order #1042",
    "status": "succeeded",
    "latency_ms": 145,
    "risk_level": "high",
    "metadata": { "order_id": "1042", "amount_usd": 240 }
  }'`;

  const sdkSnippet = `import { AgentPilotClient } from './sdk/agentpilot-client';

const pilot = new AgentPilotClient({
  baseUrl: '${baseUrl}',
  apiKey: process.env.AGENTPILOT_API_KEY!,
});

const run = await pilot.startRun({
  agentId: 'billing-agent-prod',
  agentName: 'Billing Support Agent',
  title: 'Handle refund inquiry',
});

// Enforces Phase 4 Guardrail Engine before executing the tool
const gate = await pilot.checkAndLogAction({
  runId: run.runId,
  agentId: 'billing-agent-prod',
  toolName: 'send_email',
  actionName: 'Send customer confirmation',
  metadata: { template: 'refund-status' },
});

if (gate.decision === 'block') {
  throw new Error(\`Blocked by policy: \${gate.reason}\`);
}
if (gate.decision === 'require_approval' && gate.approvalId) {
  const outcome = await pilot.waitForApproval(gate.approvalId);
  if (outcome.status !== 'approved') return;
}`;

  const canMutateLive = isLiveDatabase && phase6Ready;

  const toggleScope = (scopeId: string) => {
    setSelectedScopes((prev) => {
      if (prev.includes(scopeId)) {
        if (prev.length === 1) return prev;
        return prev.filter((s) => s !== scopeId);
      }
      return [...prev, scopeId];
    });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmedName = keyName.trim();
    if (!trimmedName) {
      setErrorMsg('Enter a descriptive name for this API key.');
      return;
    }

    setIsCreating(true);
    try {
      const generated = await generateScopedApiKey();
      const id = `key-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      await onCreateApiKey({
        id,
        name: trimmedName,
        keyPrefix: generated.keyPrefix,
        keyHash: generated.keyHash,
        scopes: selectedScopes,
      });
      setRevealedKey({
        name: trimmedName,
        plaintext: generated.plaintextKey,
        prefix: generated.keyPrefix,
      });
      setCopiedRevealed(false);
      setKeyName('');
      setShowCreateForm(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not generate API key.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleRevoke = async (keyId: string) => {
    setErrorMsg(null);
    setRevokingId(keyId);
    try {
      await onRevokeApiKey(keyId);
      setConfirmRevokeId(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not revoke API key.');
    } finally {
      setRevokingId(null);
    }
  };

  const copyText = async (text: string, onDone: (ok: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(text);
      onDone(true);
      setTimeout(() => onDone(false), 2000);
    } catch {
      onDone(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live API Keys Management */}
      <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <KeyRound className="w-4 h-4 text-[#7256E8] dark:text-[#C4B5FD] mt-0.5 shrink-0" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#151A2B] dark:text-white">
                API Keys
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Scoped <span className="font-mono">ap_live_</span> keys for external agents. Only SHA-256 hashes and masked prefixes are stored in Supabase.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!canMutateLive}
            onClick={() => {
              setErrorMsg(null);
              setShowCreateForm((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            Generate API Key
          </button>
        </div>

        {!isLiveDatabase && (
          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
            Sign in with your Supabase account to generate and manage live hashed API keys.
          </div>
        )}

        {isLiveDatabase && !phase6Ready && (
          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
            Run <span className="font-mono font-semibold">supabase/phase6_patch.sql</span> in your Supabase SQL Editor to enable <span className="font-mono">public.api_keys</span>.
          </div>
        )}

        {errorMsg && (
          <div className="rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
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

        {/* Inline Key Creation Form */}
        {showCreateForm && canMutateLive && (
          <form
            onSubmit={handleGenerate}
            className="rounded-xl bg-[#F7F8FC] dark:bg-[#101522] border border-slate-200 dark:border-slate-700/80 p-4 space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Key Name
              </label>
              <input
                type="text"
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                placeholder="e.g., Production Billing Agent"
                maxLength={80}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-[#151A2B] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Scopes</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {AVAILABLE_SCOPES.map((scope) => {
                  const checked = selectedScopes.includes(scope.id);
                  return (
                    <label
                      key={scope.id}
                      className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#7256E8] bg-[#7256E8]/5 dark:bg-[#7256E8]/10'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151A2B]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleScope(scope.id)}
                        className="mt-0.5 accent-[#7256E8]"
                      />
                      <span className="text-xs">
                        <span className="font-mono font-semibold text-[#151A2B] dark:text-white block">
                          {scope.label}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">{scope.desc}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreating}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                {isCreating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Create Scoped Key
              </button>
            </div>
          </form>
        )}

        {/* Existing Keys List */}
        {apiKeys.length === 0 ? (
          <div className="border-t border-slate-100 dark:border-slate-800 pt-6 pb-2 text-center space-y-1">
            <p className="text-xs font-medium text-[#151A2B] dark:text-white">
              {canMutateLive ? 'No API keys created yet' : 'No live keys loaded'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {canMutateLive
                ? 'Generate an ap_live_ key above to connect an external agent via REST or the TypeScript SDK.'
                : 'Once connected to Supabase with phase6_patch.sql applied, your keys will appear here.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border-t border-slate-100 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3 font-medium">Name</th>
                  <th className="py-2.5 pr-3 font-medium">Prefix</th>
                  <th className="py-2.5 pr-3 font-medium">Scopes</th>
                  <th className="py-2.5 pr-3 font-medium">Created</th>
                  <th className="py-2.5 pr-3 font-medium">Last Used</th>
                  <th className="py-2.5 pr-3 font-medium">Status</th>
                  <th className="py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {apiKeys.map((k) => {
                  const isRevoked = Boolean(k.revokedAt);
                  const isConfirming = confirmRevokeId === k.id;
                  return (
                    <tr key={k.id}>
                      <td className="py-3 pr-3 font-medium text-[#151A2B] dark:text-white">
                        {k.name}
                      </td>
                      <td className="py-3 pr-3 font-mono text-slate-600 dark:text-slate-300">
                        {k.keyPrefix}
                      </td>
                      <td className="py-3 pr-3 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {k.scopes.join(', ') || 'ingest:events'}
                      </td>
                      <td className="py-3 pr-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {k.createdAt}
                      </td>
                      <td className="py-3 pr-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {k.lastUsedAt ?? 'Never'}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            isRevoked
                              ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                              : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {isRevoked ? 'Revoked' : 'Active'}
                        </span>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {isRevoked ? (
                          <span className="text-[11px] text-slate-400">Revoked</span>
                        ) : isConfirming ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={revokingId === k.id}
                              onClick={() => void handleRevoke(k.id)}
                              className="font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer disabled:opacity-50"
                            >
                              {revokingId === k.id ? 'Revoking…' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRevokeId(null)}
                              className="text-slate-500 hover:underline cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRevokeId(k.id)}
                            className="font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-200/70 dark:border-slate-800 px-3.5 py-2.5 text-[11px] text-slate-600 dark:text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
          <span>
            Governance applies strictly inside integrated execution paths (REST API / TypeScript SDK wrapper). AgentPilot never claims to control unintegrated agents automatically.
          </span>
        </div>
      </div>

      {/* Integration Guide / Quickstart */}
      <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Terminal className="w-4 h-4 text-[#7256E8] dark:text-[#C4B5FD] mt-0.5 shrink-0" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#151A2B] dark:text-white">
                Integration Guide / Quickstart
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Send structured telemetry to <span className="font-mono">POST /api/v1/ingest</span> and enforce the returned deterministic guardrail decision.
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-[#F7F8FC] dark:bg-[#101522] self-start">
            <button
              type="button"
              onClick={() => setSnippetTab('curl')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                snippetTab === 'curl'
                  ? 'bg-white dark:bg-[#151A2B] text-[#151A2B] dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              cURL
            </button>
            <button
              type="button"
              onClick={() => setSnippetTab('sdk')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                snippetTab === 'sdk'
                  ? 'bg-white dark:bg-[#151A2B] text-[#151A2B] dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              TypeScript SDK
            </button>
          </div>
        </div>

        <div className="relative rounded-xl bg-[#0F1320] border border-slate-800 p-4 overflow-x-auto">
          <button
            type="button"
            onClick={() =>
              void copyText(snippetTab === 'curl' ? curlSnippet : sdkSnippet, setCopiedSnippet)
            }
            className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-200 cursor-pointer"
          >
            {copiedSnippet ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            {copiedSnippet ? 'Copied' : 'Copy'}
          </button>
          <pre className="text-[11px] leading-relaxed font-mono text-slate-200 pr-16">
            {snippetTab === 'curl' ? curlSnippet : sdkSnippet}
          </pre>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Runnable example included at <span className="font-mono font-medium">sdk/example-agent.ts</span>. Server ingestion requires <span className="font-mono">SUPABASE_URL</span> and <span className="font-mono">SUPABASE_SERVICE_ROLE_KEY</span> in server-side <strong>Settings → Secrets</strong> (never in <span className="font-mono">VITE_*</span>).
        </p>
      </div>

      {/* One-Time Plaintext Key Modal */}
      {revealedKey && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reveal-key-title"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-700 shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="reveal-key-title"
                  className="font-display text-lg font-bold text-[#151A2B] dark:text-white"
                >
                  Save your new API key
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {revealedKey.name} ({revealedKey.prefix})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRevealedKey(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-lg bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Copy this key now — <strong>it cannot be viewed again</strong> after you close this dialog. AgentPilot only stores its SHA-256 hash.
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 px-3 py-2.5">
              <code className="flex-1 font-mono text-xs text-[#151A2B] dark:text-white break-all select-all">
                {revealedKey.plaintext}
              </code>
              <button
                type="button"
                onClick={() => void copyText(revealedKey.plaintext, setCopiedRevealed)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#7256E8] hover:bg-[#5E43D6] text-white text-xs font-semibold shrink-0 cursor-pointer"
              >
                {copiedRevealed ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedRevealed ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setRevealedKey(null)}
                className="px-4 py-2 rounded-lg bg-[#151A2B] dark:bg-white text-white dark:text-[#151A2B] text-xs font-semibold cursor-pointer"
              >
                I have saved this key
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
