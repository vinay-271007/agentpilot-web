import React, { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { DemoUser } from '../../types';
import { Avatar } from '../../components/ui/Avatar';
import { DemoNotice } from '../../components/ui/DemoNotice';

interface SettingsPageProps {
  user: DemoUser;
  onUpdateWorkspace: (org: string, workspace: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ user, onUpdateWorkspace }) => {
  const [org, setOrg] = useState(user.organization);
  const [workspace, setWorkspace] = useState(user.workspace);
  const [feedback, setFeedback] = useState<string | null>(null);

  const placeholderKeys = [
    { name: 'Production Telemetry Ingest', prefix: 'ap_live_•••••••••••••••4f9a', scope: 'ingest:traces', created: 'Dec 12, 2026' },
    { name: 'Staging Policy Sync', prefix: 'ap_stg_•••••••••••••••••91c2', scope: 'read:policies', created: 'Dec 19, 2026' },
  ];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateWorkspace(org.trim() || user.organization, workspace.trim() || user.workspace);
    setFeedback(
      'Updated display labels for this local demo session only. Persistent settings storage will connect to PostgreSQL in Phase 2.'
    );
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#151A2B] dark:text-white">
          Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Workspace labels, demo profile, and masked API key management placeholder UI.
        </p>
      </div>

      <DemoNotice
        text={
          feedback ||
          'Placeholder Settings UI — No real credentials, secrets, or server-side configuration values are created or stored in Phase 1.'
        }
      />

      {/* Profile */}
      <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <h2 className="font-display text-base font-semibold text-[#151A2B] dark:text-white">Profile (Demo)</h2>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Avatar src={user.avatarUrl} name={user.name} size="lg" />
          <div className="space-y-0.5">
            <p className="font-display text-base font-semibold text-[#151A2B] dark:text-white">{user.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{user.email} · {user.role}</p>
            <p className="text-[11px] text-slate-400">Authentication will be backed by Supabase Auth in Phase 2.</p>
          </div>
        </div>
      </div>

      {/* Workspace */}
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-6 space-y-4"
      >
        <h2 className="font-display text-base font-semibold text-[#151A2B] dark:text-white">Workspace Identity</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Organization Name</label>
            <input
              type="text"
              value={org}
              onChange={(e) => setOrg(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Active Workspace</label>
            <input
              type="text"
              value={workspace}
              onChange={(e) => setWorkspace(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-300 dark:border-slate-700 text-sm text-[#151A2B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7256E8]"
            />
          </div>
        </div>
        <div className="flex justify-end pt-1">
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#7256E8] hover:bg-[#5E43D6] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Update Demo Labels
          </button>
        </div>
      </form>

      {/* Masked API Key Management Placeholder */}
      <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <KeyRound className="w-4 h-4 text-[#7256E8] dark:text-[#C4B5FD] mt-0.5 shrink-0" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#151A2B] dark:text-white">
                API Key Management (Placeholder)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Displays masked placeholder identifiers only. No live keys are generated or stored.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setFeedback(
                'Key generation is disabled in Phase 1. Real scoped API tokens will be issued by the Node.js backend and hashed at rest.'
              )
            }
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-[#151A2B] dark:text-white hover:border-[#7256E8] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            Create Key (Phase 2)
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
          {placeholderKeys.map((k) => (
            <div key={k.name} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-medium text-[#151A2B] dark:text-white">{k.name}</p>
                <p className="font-mono text-slate-500 dark:text-slate-400 mt-0.5">{k.prefix}</p>
              </div>
              <div className="flex items-center gap-4 text-slate-500 dark:text-slate-400">
                <span className="font-mono">{k.scope}</span>
                <span>Created {k.created}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
