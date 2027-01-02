import React, { useState } from 'react';
import { ApiKeyRecord, DemoUser } from '../../types';
import { Avatar } from '../../components/ui/Avatar';
import { DemoNotice } from '../../components/ui/DemoNotice';
import { ApiKeysSection } from '../../components/settings/ApiKeysSection';

interface SettingsPageProps {
  user: DemoUser;
  isLiveDatabase?: boolean;
  phase6Ready?: boolean;
  apiKeys?: ApiKeyRecord[];
  onUpdateWorkspace: (org: string, workspace: string) => void;
  onCreateApiKey?: (input: {
    id: string;
    name: string;
    keyPrefix: string;
    keyHash: string;
    scopes: string[];
  }) => Promise<ApiKeyRecord>;
  onRevokeApiKey?: (keyId: string) => Promise<void>;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  user,
  isLiveDatabase = false,
  phase6Ready = false,
  apiKeys = [],
  onUpdateWorkspace,
  onCreateApiKey,
  onRevokeApiKey,
}) => {
  const [org, setOrg] = useState(user.organization);
  const [workspace, setWorkspace] = useState(user.workspace);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateWorkspace(org.trim() || user.organization, workspace.trim() || user.workspace);
    setFeedback(
      isLiveDatabase
        ? 'Workspace settings saved to your Supabase database.'
        : 'Updated display labels for this local demo session. Add your Supabase environment variables to persist changes.'
    );
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#151A2B] dark:text-white">
          Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Workspace labels, profile details, and scoped API key management.
        </p>
      </div>

      {(!isLiveDatabase || feedback) && (
        <DemoNotice
          text={
            feedback ||
            'Demo Settings UI — Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to save workspace settings to Supabase.'
          }
        />
      )}

      {/* Profile */}
      <div className="bg-white dark:bg-[#151A2B] border border-slate-200/80 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <h2 className="font-display text-base font-semibold text-[#151A2B] dark:text-white">
          {isLiveDatabase ? 'Profile' : 'Profile (Demo)'}
        </h2>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Avatar src={user.avatarUrl} name={user.name} size="lg" />
          <div className="space-y-0.5">
            <p className="font-display text-base font-semibold text-[#151A2B] dark:text-white">{user.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{user.email} · {user.role}</p>
            <p className="text-[11px] text-slate-400">
              {isLiveDatabase
                ? 'Authenticated via Supabase Auth.'
                : 'Ready to authenticate with Supabase Auth once configured.'}
            </p>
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
            {isLiveDatabase ? 'Save Workspace' : 'Update Demo Labels'}
          </button>
        </div>
      </form>

      {/* Live API Key Management & Integration Quickstart */}
      <ApiKeysSection
        apiKeys={apiKeys}
        isLiveDatabase={isLiveDatabase}
        phase6Ready={phase6Ready}
        onCreateApiKey={
          onCreateApiKey ??
          (async () => {
            throw new Error('Sign in with Supabase to create API keys.');
          })
        }
        onRevokeApiKey={
          onRevokeApiKey ??
          (async () => {
            throw new Error('Sign in with Supabase to revoke API keys.');
          })
        }
      />
    </div>
  );
};

