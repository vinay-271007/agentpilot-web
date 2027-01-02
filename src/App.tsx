import { useEffect, useState } from 'react';
import {
  AgentRecord,
  ApiKeyRecord,
  AppRoute,
  ApprovalItem,
  AuditLogEntry,
  AuthRoute,
  DashboardRoute,
  DateRangeOption,
  DemoUser,
  EvaluationDataset,
  EvaluationRecord,
  ExecutionTrace,
  GuardrailPolicy,
  NotificationItem,
  PolicyViolation,
  PublicRoute,
} from './types';
import {
  ASSET_PATHS,
  DEMO_USER,
  INITIAL_AGENTS,
  INITIAL_APPROVALS,
  INITIAL_AUDIT_LOGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_POLICIES,
  INITIAL_TRACES,
  POLICY_VIOLATIONS,
} from './data/demoData';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  createAgentInSupabase,
  createApiKeyInSupabase,
  createEvaluationDatasetInSupabase,
  createEvaluationInSupabase,
  createPolicyInSupabase,
  deleteEvaluationDatasetInSupabase,
  deleteEvaluationInSupabase,
  deletePolicyInSupabase,
  insertAuditLogInSupabase,
  loadWorkspaceFromSupabase,
  markAllNotificationsReadInSupabase,
  revokeApiKeyInSupabase,
  seedStarterPoliciesInSupabase,
  togglePolicyInSupabase,
  updateAgentStatusInSupabase,
  updatePolicyInSupabase,
  updateWorkspaceInSupabase,
} from './lib/supabaseData';
import {
  ingestExecutionToSupabase,
  resolveApprovalDecisionInSupabase,
} from './lib/eventIngestion';
import { analyzeExecutionRun } from './lib/intelligenceClient';
import { buildStarterPolicies } from './lib/guardrailEngine';
import {
  SIMULATED_DEMO_AGENT_ID,
  buildDefaultSimulatedAgent,
  generateSimulatedExecution,
} from './lib/simulatedAgent';
import { PublicNavbar } from './components/layout/PublicNavbar';
import { PublicFooter } from './components/layout/PublicFooter';
import { DashboardShell } from './components/layout/DashboardShell';
import { LandingPage } from './pages/public/LandingPage';
import { FeaturesPage } from './pages/public/FeaturesPage';
import { PricingPage } from './pages/public/PricingPage';
import { AuthPages } from './pages/auth/AuthPages';
import { OverviewPage } from './pages/dashboard/OverviewPage';
import { AgentsPage } from './pages/dashboard/AgentsPage';
import { TraceExplorerPage } from './pages/dashboard/TraceExplorerPage';
import { ApprovalsPage } from './pages/dashboard/ApprovalsPage';
import { GuardrailsPage } from './pages/dashboard/GuardrailsPage';
import { IntelligenceLabPage } from './pages/dashboard/IntelligenceLabPage';
import { AuditCenterPage } from './pages/dashboard/AuditCenterPage';
import { SettingsPage } from './pages/dashboard/SettingsPage';

export default function App() {
  const [route, setRoute] = useState<AppRoute>({ section: 'public', page: 'landing' });
  const [isDark, setIsDark] = useState(false);

  // Supabase session state (falls back cleanly to Demo Data when unconfigured or signed out)
  const [supabaseWorkspaceId, setSupabaseWorkspaceId] = useState<string | null>(null);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [isLoadingLiveData, setIsLoadingLiveData] = useState(false);
  const [isRunningSimulation, setIsRunningSimulation] = useState(false);
  const [simScenarioIndex, setSimScenarioIndex] = useState(0);
  const [simulationNotice, setSimulationNotice] = useState<{
    message: string;
    tone: 'emerald' | 'amber' | 'rose';
    hasApproval?: boolean;
  } | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [authCallbackError, setAuthCallbackError] = useState<string | null>(null);

  // Workspace state
  const [user, setUser] = useState<DemoUser>(DEMO_USER);
  const [dateRange, setDateRange] = useState<DateRangeOption>('30d');
  const [agents, setAgents] = useState<AgentRecord[]>(INITIAL_AGENTS);
  const [traces, setTraces] = useState<ExecutionTrace[]>(INITIAL_TRACES);
  const [approvals, setApprovals] = useState<ApprovalItem[]>(INITIAL_APPROVALS);
  const [policies, setPolicies] = useState<GuardrailPolicy[]>(INITIAL_POLICIES);
  const [violations, setViolations] = useState<PolicyViolation[]>(POLICY_VIOLATIONS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(INITIAL_TRACES[0]?.id || null);
  const [evaluations, setEvaluations] = useState<EvaluationRecord[]>([]);
  const [evaluationDatasets, setEvaluationDatasets] = useState<EvaluationDataset[]>([]);
  const [phase5Ready, setPhase5Ready] = useState(false);
  const [intelligenceRunId, setIntelligenceRunId] = useState<string | null>(null);
  const [apiKeys, setApiKeys] = useState<ApiKeyRecord[]>([]);
  const [phase6Ready, setPhase6Ready] = useState(false);

  const isLiveDatabase = Boolean(isSupabaseConfigured && supabaseWorkspaceId);

  const resetToDemoData = () => {
    setSupabaseWorkspaceId(null);
    setAuthUserId(null);
    setIsLoadingLiveData(false);
    setIsRunningSimulation(false);
    setSimulationNotice(null);
    setSyncError(null);
    setUser(DEMO_USER);
    setAgents(INITIAL_AGENTS);
    setTraces(INITIAL_TRACES);
    setApprovals(INITIAL_APPROVALS);
    setPolicies(INITIAL_POLICIES);
    setViolations(POLICY_VIOLATIONS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setSelectedTraceId(INITIAL_TRACES[0]?.id || null);
    setEvaluations([]);
    setEvaluationDatasets([]);
    setPhase5Ready(false);
    setIntelligenceRunId(null);
    setApiKeys([]);
    setPhase6Ready(false);
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    let cancelled = false;

    const hydrateForUser = async (authUser: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    }) => {
      try {
        setIsLoadingLiveData(true);
        setSyncError(null);
        const loaded = await loadWorkspaceFromSupabase(authUser.id, '', {
          email: authUser.email,
          user_metadata: authUser.user_metadata,
        });
        if (cancelled) return;
        setSupabaseWorkspaceId(loaded.workspaceId);
        setAuthUserId(loaded.authUserId);
        setUser(loaded.user);
        setAgents(loaded.agents);
        setTraces(loaded.traces);
        setApprovals(loaded.approvals);
        setPolicies(loaded.policies);
        setViolations(loaded.violations);
        setAuditLogs(loaded.auditLogs);
        setNotifications(loaded.notifications);
        setSelectedTraceId(loaded.traces[0]?.id || null);
        setEvaluations(loaded.evaluations);
        setEvaluationDatasets(loaded.evaluationDatasets);
        setPhase5Ready(loaded.phase5Ready);
        setApiKeys(loaded.apiKeys);
        setPhase6Ready(loaded.phase6Ready);
      } catch (err) {
        if (cancelled) return;
        console.error('[AgentPilot Auth] Workspace hydration failed:', err);
        const metaName =
          typeof authUser.user_metadata?.full_name === 'string' &&
          authUser.user_metadata.full_name.trim()
            ? authUser.user_metadata.full_name.trim()
            : authUser.email?.split('@')[0] || 'Member';
        const metaAvatar =
          typeof authUser.user_metadata?.avatar_url === 'string'
            ? authUser.user_metadata.avatar_url.trim()
            : typeof authUser.user_metadata?.picture === 'string'
              ? authUser.user_metadata.picture.trim()
              : '';
        setAuthUserId(authUser.id);
        setUser((prev) => ({
          ...prev,
          name: metaName,
          email: authUser.email || prev.email,
          avatarUrl: metaAvatar,
        }));
        setSyncError(
          err instanceof Error
            ? err.message
            : 'Unable to sync workspace data from Supabase.'
        );
      } finally {
        if (!cancelled) {
          setIsLoadingLiveData(false);
        }
      }
    };

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const queryParams = new URLSearchParams(window.location.search);
    const callbackErrorCode = hashParams.get('error_code') || queryParams.get('error_code');
    const callbackErrorDesc =
      hashParams.get('error_description') || queryParams.get('error_description');
    const callbackError = hashParams.get('error') || queryParams.get('error');
    const callbackType = hashParams.get('type') || queryParams.get('type');
    const isAuthCallbackSuccess = Boolean(
      hashParams.get('access_token') || queryParams.get('code')
    );

    if (callbackError || callbackErrorCode) {
      const friendlyMessage =
        callbackErrorCode === 'otp_expired'
          ? 'That confirmation link is invalid or has expired. Enter your email below and click "Resend confirmation email" to receive a fresh link.'
          : (callbackErrorDesc || callbackError || 'Authentication link failed.').replace(/\+/g, ' ');
      setAuthCallbackError(friendlyMessage);
      setRoute({ section: 'auth', page: 'login' });
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    void supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user?.id) {
        void hydrateForUser(data.session.user);
        if (isAuthCallbackSuccess) {
          setRoute(
            callbackType === 'recovery'
              ? { section: 'auth', page: 'reset-password' }
              : { section: 'dashboard', page: 'overview' }
          );
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session?.user) {
        resetToDemoData();
        return;
      }
      if (event === 'PASSWORD_RECOVERY') {
        void hydrateForUser(session.user);
        setRoute({ section: 'auth', page: 'reset-password' });
        return;
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        void hydrateForUser(session.user);
      }
    });

    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [route]);

  const navigatePublic = (page: PublicRoute) => setRoute({ section: 'public', page });
  const navigateAuth = (page: AuthRoute) => setRoute({ section: 'auth', page });
  const navigateDashboard = (page: DashboardRoute) => setRoute({ section: 'dashboard', page });

  const handleExitDashboard = async () => {
    if (isLiveDatabase && supabase) {
      await supabase.auth.signOut();
      resetToDemoData();
    }
    navigatePublic('landing');
  };

  const handleEnterDashboard = (orgName?: string, workspaceName?: string) => {
    if (orgName || workspaceName) {
      const nextOrg = orgName || user.organization;
      const nextWorkspace = workspaceName || user.workspace;
      setUser((prev) => ({
        ...prev,
        organization: nextOrg,
        workspace: nextWorkspace,
      }));
      if (supabaseWorkspaceId) {
        void updateWorkspaceInSupabase(supabaseWorkspaceId, nextOrg, nextWorkspace).catch((err) => {
          setSyncError(err instanceof Error ? err.message : 'Failed to save workspace details.');
        });
      }
    }
    navigateDashboard('overview');
  };

  const handleAddAgent = (agent: AgentRecord) => {
    const auditEntry: AuditLogEntry = {
      id: `aud-${Date.now().toString().slice(-5)}`,
      timestamp: isLiveDatabase ? new Date().toLocaleString() : 'Just now (demo)',
      category: 'User Activity',
      actor: user.name,
      actorType: 'User',
      action: `Added agent "${agent.name}" (${agent.framework})`,
      target: agent.environment,
      riskLevel: 'low',
      outcome: isLiveDatabase ? 'Saved to Supabase' : 'Client-side demo state',
    };

    const previousAgents = agents;
    const previousLogs = auditLogs;
    setAgents((prev) => [agent, ...prev]);
    setAuditLogs((prev) => [auditEntry, ...prev]);

    if (supabaseWorkspaceId) {
      setSyncError(null);
      void Promise.all([
        createAgentInSupabase(supabaseWorkspaceId, agent),
        insertAuditLogInSupabase(supabaseWorkspaceId, auditEntry),
      ]).catch((err) => {
        setAgents(previousAgents);
        setAuditLogs(previousLogs);
        setSyncError(err instanceof Error ? err.message : 'Could not persist agent.');
      });
    }
  };

  const handleToggleAgentStatus = (agentId: string) => {
    const target = agents.find((a) => a.id === agentId);
    if (!target) return;
    const nextStatus = target.status === 'active' ? 'paused' : 'active';
    const previousAgents = agents;

    setAgents((prev) =>
      prev.map((a) => (a.id === agentId ? { ...a, status: nextStatus } : a))
    );

    if (supabaseWorkspaceId) {
      setSyncError(null);
      void updateAgentStatusInSupabase(supabaseWorkspaceId, agentId, nextStatus).catch((err) => {
        setAgents(previousAgents);
        setSyncError(err instanceof Error ? err.message : 'Could not update agent status.');
      });
    }
  };

  const handleDecideApproval = async (
    id: string,
    decision: 'approved' | 'rejected',
    note: string
  ) => {
    const targetItem = approvals.find((a) => a.id === id);
    if (!targetItem) return;

    const linkedTrace = targetItem.runId
      ? traces.find((t) => t.id === targetItem.runId) ?? null
      : null;

    if (supabaseWorkspaceId) {
      setSyncError(null);
      const resolved = await resolveApprovalDecisionInSupabase(
        supabaseWorkspaceId,
        targetItem,
        decision,
        authUserId,
        user.name,
        user.avatarUrl,
        note,
        linkedTrace?.steps.length ?? 0
      );

      setApprovals((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: decision,
                reviewerId: authUserId ?? undefined,
                reviewer: user.name,
                reviewerAvatar: user.avatarUrl,
                reviewedAt: resolved.reviewedLabel,
                decidedAt: resolved.decidedAtIso,
                reviewNote: note.trim() || item.reviewNote,
              }
            : item
        )
      );

      if (targetItem.runId) {
        setTraces((prev) =>
          prev.map((tr) =>
            tr.id === targetItem.runId
              ? {
                  ...tr,
                  status: resolved.runStatus,
                  policyDecision: `${decision === 'approved' ? 'Approved' : 'Rejected'} by ${user.name}: ${note.trim() || (decision === 'approved' ? 'Approved' : 'Rejected')}`,
                  steps: resolved.appendedStep
                    ? [...tr.steps, resolved.appendedStep]
                    : tr.steps,
                }
              : tr
          )
        );
      }

      setAuditLogs((prev) => [resolved.auditLog, ...prev]);
      return;
    }

    // Demo-mode fallback (not signed into Supabase)
    const reviewedLabel = 'Just now (demo)';
    setApprovals((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: decision,
              reviewer: user.name,
              reviewerAvatar: user.avatarUrl,
              reviewedAt: reviewedLabel,
              reviewNote: note,
            }
          : item
      )
    );

    const auditEntry: AuditLogEntry = {
      id: `aud-${Date.now().toString().slice(-5)}`,
      timestamp: reviewedLabel,
      category: decision === 'approved' ? 'Approval' : 'Rejected Action',
      actor: user.name,
      actorType: 'User',
      action: `${decision === 'approved' ? 'Approved' : 'Rejected'} ${targetItem.id} — ${targetItem.requestedAction}`,
      target: targetItem.agentName,
      riskLevel: targetItem.riskLevel,
      outcome: `${decision === 'approved' ? 'Approved' : 'Rejected'} (demo)`,
    };
    setAuditLogs((prev) => [auditEntry, ...prev]);
  };

  const handleTogglePolicy = (policyId: string) => {
    const target = policies.find((p) => p.id === policyId);
    if (!target) return;
    const nextEnabled = !target.enabled;
    const previousPolicies = policies;
    const previousLogs = auditLogs;

    setPolicies((prev) =>
      prev.map((p) => (p.id === policyId ? { ...p, enabled: nextEnabled } : p))
    );

    const auditEntry: AuditLogEntry = {
      id: `aud-${Date.now().toString().slice(-5)}`,
      timestamp: isLiveDatabase ? new Date().toLocaleString() : 'Just now (demo)',
      category: 'Policy Change',
      actor: user.name,
      actorType: 'User',
      action: `${target.enabled ? 'Paused' : 'Enabled'} policy ${target.id} (${target.name})`,
      target: target.toolPattern || `Policy ${target.id}`,
      riskLevel: target.severity,
      outcome: isLiveDatabase ? 'Saved to Supabase' : 'Demo UI only',
    };
    setAuditLogs((prev) => [auditEntry, ...prev]);

    if (supabaseWorkspaceId) {
      setSyncError(null);
      void Promise.all([
        togglePolicyInSupabase(supabaseWorkspaceId, policyId, nextEnabled),
        insertAuditLogInSupabase(supabaseWorkspaceId, auditEntry),
      ]).catch((err) => {
        setPolicies(previousPolicies);
        setAuditLogs(previousLogs);
        setSyncError(err instanceof Error ? err.message : 'Could not update policy.');
      });
    }
  };

  const handleCreatePolicy = async (policy: GuardrailPolicy) => {
    const auditEntry: AuditLogEntry = {
      id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: isLiveDatabase ? new Date().toLocaleString() : 'Just now (demo)',
      category: 'Policy Change',
      actor: user.name,
      actorType: 'User',
      action: `Created guardrail policy "${policy.name}" (${policy.effect ?? policy.action} on ${policy.toolPattern || '*'})`,
      target: policy.toolPattern || policy.id,
      riskLevel: policy.severity,
      outcome: isLiveDatabase ? 'Saved to Supabase' : 'Demo UI only',
    };

    if (supabaseWorkspaceId) {
      setSyncError(null);
      await createPolicyInSupabase(supabaseWorkspaceId, policy);
      await insertAuditLogInSupabase(supabaseWorkspaceId, auditEntry);
    }

    setPolicies((prev) => [policy, ...prev]);
    setAuditLogs((prev) => [auditEntry, ...prev]);
  };

  const handleUpdatePolicy = async (policy: GuardrailPolicy) => {
    const auditEntry: AuditLogEntry = {
      id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: isLiveDatabase ? new Date().toLocaleString() : 'Just now (demo)',
      category: 'Policy Change',
      actor: user.name,
      actorType: 'User',
      action: `Updated guardrail policy "${policy.name}" (${policy.effect ?? policy.action} on ${policy.toolPattern || '*'})`,
      target: policy.toolPattern || policy.id,
      riskLevel: policy.severity,
      outcome: isLiveDatabase ? 'Saved to Supabase' : 'Demo UI only',
    };

    if (supabaseWorkspaceId) {
      setSyncError(null);
      await updatePolicyInSupabase(supabaseWorkspaceId, policy);
      await insertAuditLogInSupabase(supabaseWorkspaceId, auditEntry);
    }

    setPolicies((prev) => prev.map((p) => (p.id === policy.id ? policy : p)));
    setAuditLogs((prev) => [auditEntry, ...prev]);
  };

  const handleDeletePolicy = async (policyId: string) => {
    const target = policies.find((p) => p.id === policyId);
    const auditEntry: AuditLogEntry = {
      id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: isLiveDatabase ? new Date().toLocaleString() : 'Just now (demo)',
      category: 'Policy Change',
      actor: user.name,
      actorType: 'User',
      action: `Deleted guardrail policy "${target?.name ?? policyId}"`,
      target: target?.toolPattern || policyId,
      riskLevel: target?.severity ?? 'medium',
      outcome: isLiveDatabase ? 'Deleted from Supabase' : 'Demo UI only',
    };

    if (supabaseWorkspaceId) {
      setSyncError(null);
      await deletePolicyInSupabase(supabaseWorkspaceId, policyId);
      await insertAuditLogInSupabase(supabaseWorkspaceId, auditEntry);
    }

    setPolicies((prev) => prev.filter((p) => p.id !== policyId));
    setAuditLogs((prev) => [auditEntry, ...prev]);
  };

  const handleLoadStarterPolicies = async () => {
    const starters = buildStarterPolicies();
    if (supabaseWorkspaceId) {
      setSyncError(null);
      const existingIds = new Set(policies.map((p) => p.id));
      const inserted = await seedStarterPoliciesInSupabase(
        supabaseWorkspaceId,
        starters,
        existingIds
      );
      if (inserted.length > 0) {
        const auditEntry: AuditLogEntry = {
          id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
          timestamp: new Date().toLocaleString(),
          category: 'Policy Change',
          actor: user.name,
          actorType: 'User',
          action: `Loaded ${inserted.length} starter deterministic guardrail policies`,
          target: 'guardrail_policies',
          riskLevel: 'medium',
          outcome: 'Saved to Supabase',
        };
        await insertAuditLogInSupabase(supabaseWorkspaceId, auditEntry);
        setPolicies((prev) => [...inserted, ...prev]);
        setAuditLogs((prev) => [auditEntry, ...prev]);
      }
      return;
    }

    const existingIds = new Set(policies.map((p) => p.id));
    const additions = starters.filter((s) => !existingIds.has(s.id));
    if (additions.length > 0) {
      setPolicies((prev) => [...additions, ...prev]);
    }
  };

  const handleMarkAllNotificationsRead = () => {
    const previousNotifications = notifications;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (supabaseWorkspaceId) {
      void markAllNotificationsReadInSupabase(supabaseWorkspaceId).catch((err) => {
        setNotifications(previousNotifications);
        setSyncError(err instanceof Error ? err.message : 'Could not update notifications.');
      });
    }
  };

  const handleUpdateWorkspace = (org: string, workspace: string) => {
    const previousUser = user;
    setUser((prev) => ({ ...prev, organization: org, workspace }));
    if (supabaseWorkspaceId) {
      setSyncError(null);
      void updateWorkspaceInSupabase(supabaseWorkspaceId, org, workspace).catch((err) => {
        setUser(previousUser);
        setSyncError(err instanceof Error ? err.message : 'Could not update workspace.');
      });
    }
  };

  const handleRunSimulatedAgent = async (targetAgentId?: string) => {
    if (!supabaseWorkspaceId || isRunningSimulation) return;
    setIsRunningSimulation(true);
    setSyncError(null);
    setSimulationNotice(null);

    try {
      let targetAgent =
        (targetAgentId ? agents.find((a) => a.id === targetAgentId) : undefined) ??
        agents.find((a) => a.id === SIMULATED_DEMO_AGENT_ID) ??
        agents[0] ??
        null;

      // Auto-register the clearly labeled Simulated Demo Agent on a fresh workspace
      if (!targetAgent) {
        const defaultSim = buildDefaultSimulatedAgent(user.name);
        await createAgentInSupabase(supabaseWorkspaceId, defaultSim);
        targetAgent = defaultSim;
        setAgents((prev) => [defaultSim, ...prev]);
      }

      const payload = generateSimulatedExecution(targetAgent, simScenarioIndex, policies);
      const result = await ingestExecutionToSupabase(
        supabaseWorkspaceId,
        payload.run,
        payload.events,
        targetAgent,
        {
          pendingApproval: payload.pendingApproval,
          violation: payload.violation,
        }
      );

      setTraces((prev) => [result.trace, ...prev]);
      setAuditLogs((prev) => [result.auditLog, ...prev]);
      if (result.approval) {
        const persistedApproval = result.approval;
        setApprovals((prev) => [persistedApproval, ...prev]);
      }
      if (result.violation) {
        const persistedViolation = result.violation;
        setViolations((prev) => [persistedViolation, ...prev]);
        if (persistedViolation.policyId) {
          const matchedPolicyId = persistedViolation.policyId;
          setPolicies((prev) =>
            prev.map((p) =>
              p.id === matchedPolicyId
                ? { ...p, triggersLast30d: p.triggersLast30d + 1 }
                : p
            )
          );
        }
      }
      if (result.updatedAgent) {
        const updated = result.updatedAgent;
        setAgents((prev) => {
          const exists = prev.some((a) => a.id === updated.id);
          return exists
            ? prev.map((a) => (a.id === updated.id ? updated : a))
            : [updated, ...prev];
        });
      }
      setSelectedTraceId(result.trace.id);
      setSimScenarioIndex((i) => i + 1);

      if (payload.run.status === 'awaiting_approval') {
        setSimulationNotice({
          tone: 'amber',
          hasApproval: true,
          message: `Simulated run "${result.trace.id}" (${payload.scenarioLabel}) paused in Approvals by deterministic policy "${payload.decision.matched_policy_name || 'Rule'}".`,
        });
      } else if (payload.run.status === 'blocked') {
        setSimulationNotice({
          tone: 'rose',
          message: `Simulated run "${result.trace.id}" (${payload.scenarioLabel}) was blocked by deterministic policy "${payload.decision.matched_policy_name || 'Rule'}" and logged as a policy violation.`,
        });
      } else {
        setSimulationNotice({
          tone: 'emerald',
          message: `Simulated run "${result.trace.id}" (${payload.scenarioLabel}) allowed and persisted to Supabase: 1 agent_run, ${result.trace.steps.length} events, and 1 immutable audit_log.`,
        });
      }
    } catch (err) {
      setSyncError(
        err instanceof Error
          ? err.message
          : 'Failed to ingest simulated execution event.'
      );
    } finally {
      setIsRunningSimulation(false);
    }
  };

  const handleInspectTrace = (traceId: string) => {
    setSelectedTraceId(traceId);
    navigateDashboard('traces');
  };

  const handleSummarizeRun = (traceId: string) => {
    setIntelligenceRunId(traceId);
    navigateDashboard('intelligence-lab');
  };

  const handleAnalyzeRun = async (trace: ExecutionTrace): Promise<EvaluationRecord> => {
    setSyncError(null);
    const analysis = await analyzeExecutionRun(trace);
    const now = new Date();
    const record: EvaluationRecord = {
      id: `eval-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      agentId: trace.agentId,
      agentName: trace.agentName,
      runId: trace.id,
      summary: analysis.summary,
      failureExplanation: analysis.failureExplanation,
      qualityScore: analysis.qualityScore,
      scoreRationale: analysis.scoreRationale,
      riskNotes: analysis.riskNotes,
      recommendations: analysis.recommendations,
      modelUsed: analysis.modelUsed,
      isSimulatedFallback: analysis.isSimulatedFallback,
      fallbackReason: analysis.fallbackReason ?? null,
      createdAt: now.toLocaleString(),
      createdAtIso: now.toISOString(),
    };

    if (supabaseWorkspaceId && authUserId && phase5Ready) {
      await createEvaluationInSupabase(supabaseWorkspaceId, authUserId, record);
    }

    setEvaluations((prev) => [record, ...prev]);
    return record;
  };

  const handleDeleteEvaluation = async (evaluationId: string): Promise<void> => {
    if (supabaseWorkspaceId && phase5Ready) {
      setSyncError(null);
      await deleteEvaluationInSupabase(supabaseWorkspaceId, evaluationId);
    }
    setEvaluations((prev) => prev.filter((item) => item.id !== evaluationId));
  };

  const handleCreateDataset = async (
    draft: Omit<EvaluationDataset, 'id' | 'createdAt'>
  ): Promise<void> => {
    const dataset: EvaluationDataset = {
      id: `ds-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: draft.name.trim(),
      description: draft.description.trim(),
      testCases: draft.testCases,
      createdAt: new Date().toLocaleDateString(),
    };

    if (supabaseWorkspaceId && authUserId && phase5Ready) {
      setSyncError(null);
      await createEvaluationDatasetInSupabase(supabaseWorkspaceId, authUserId, dataset);
    }

    setEvaluationDatasets((prev) => [dataset, ...prev]);
  };

  const handleDeleteDataset = async (datasetId: string): Promise<void> => {
    if (supabaseWorkspaceId && phase5Ready) {
      setSyncError(null);
      await deleteEvaluationDatasetInSupabase(supabaseWorkspaceId, datasetId);
    }
    setEvaluationDatasets((prev) => prev.filter((item) => item.id !== datasetId));
  };

  const handleCreateApiKey = async (input: {
    id: string;
    name: string;
    keyPrefix: string;
    keyHash: string;
    scopes: string[];
  }): Promise<ApiKeyRecord> => {
    if (!supabaseWorkspaceId || !authUserId || !phase6Ready) {
      throw new Error('Sign in with Supabase and run supabase/phase6_patch.sql first.');
    }
    setSyncError(null);
    const created = await createApiKeyInSupabase(supabaseWorkspaceId, authUserId, input);
    setApiKeys((prev) => [created, ...prev]);

    const auditEntry: AuditLogEntry = {
      id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toLocaleString(),
      category: 'Policy Change',
      actor: user.name,
      actorType: 'User',
      action: `Created API key "${created.name}" (${created.keyPrefix})`,
      target: created.scopes.join(', '),
      riskLevel: 'medium',
      outcome: 'SHA-256 hash saved to Supabase',
    };
    void insertAuditLogInSupabase(supabaseWorkspaceId, auditEntry).catch(() => {});
    setAuditLogs((prev) => [auditEntry, ...prev]);
    return created;
  };

  const handleRevokeApiKey = async (keyId: string): Promise<void> => {
    if (!supabaseWorkspaceId || !phase6Ready) {
      throw new Error('Sign in with Supabase and run supabase/phase6_patch.sql first.');
    }
    setSyncError(null);
    const revokedLabel = await revokeApiKeyInSupabase(supabaseWorkspaceId, keyId);
    const target = apiKeys.find((k) => k.id === keyId);
    setApiKeys((prev) =>
      prev.map((k) => (k.id === keyId ? { ...k, revokedAt: revokedLabel } : k))
    );

    const auditEntry: AuditLogEntry = {
      id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toLocaleString(),
      category: 'Policy Change',
      actor: user.name,
      actorType: 'User',
      action: `Revoked API key "${target?.name ?? keyId}" (${target?.keyPrefix ?? ''})`,
      target: 'api_keys',
      riskLevel: 'high',
      outcome: 'Revoked in Supabase',
    };
    void insertAuditLogInSupabase(supabaseWorkspaceId, auditEntry).catch(() => {});
    setAuditLogs((prev) => [auditEntry, ...prev]);
  };

  const pendingApprovalCount = approvals.filter((a) => a.status === 'pending').length;

  const handleAuthenticatedSession = (authUser: {
    id: string;
    email?: string;
    user_metadata?: Record<string, unknown>;
  }) => {
    const metaName =
      typeof authUser.user_metadata?.full_name === 'string' &&
      authUser.user_metadata.full_name.trim()
        ? authUser.user_metadata.full_name.trim()
        : authUser.email?.split('@')[0] || 'Member';
    const metaAvatar =
      typeof authUser.user_metadata?.avatar_url === 'string'
        ? authUser.user_metadata.avatar_url.trim()
        : typeof authUser.user_metadata?.picture === 'string'
          ? authUser.user_metadata.picture.trim()
          : '';
    setAuthUserId(authUser.id);
    setIsLoadingLiveData(true);
    setSyncError(null);
    setUser((prev) => ({
      ...prev,
      name: metaName,
      email: authUser.email || prev.email,
      avatarUrl: metaAvatar,
    }));
  };

  if (route.section === 'auth') {
    return (
      <AuthPages
        page={route.page}
        initialError={authCallbackError}
        onClearInitialError={() => setAuthCallbackError(null)}
        onNavigateAuth={navigateAuth}
        onBackToPublic={() => navigatePublic('landing')}
        onEnterDashboard={handleEnterDashboard}
        onAuthenticatedSession={handleAuthenticatedSession}
      />
    );
  }

  if (route.section === 'dashboard') {
    return (
      <DashboardShell
        activeRoute={route.page}
        onNavigate={navigateDashboard}
        onExitToPublic={() => {
          void handleExitDashboard();
        }}
        user={user}
        dateRange={dateRange}
        onChangeDateRange={setDateRange}
        pendingApprovalCount={pendingApprovalCount}
        notifications={notifications}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      >
        {syncError && (
          <div className="mb-4 px-4 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
            <span>{syncError}</span>
            <button
              type="button"
              onClick={() => setSyncError(null)}
              className="font-semibold hover:underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
        {simulationNotice && (
          <div
            className={`mb-4 px-4 py-2.5 rounded-lg border text-xs flex items-center justify-between gap-3 ${
              simulationNotice.tone === 'amber'
                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                : simulationNotice.tone === 'rose'
                  ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                  : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
            }`}
          >
            <span>{simulationNotice.message}</span>
            <div className="flex items-center gap-3 shrink-0">
              {simulationNotice.hasApproval && route.page !== 'approvals' && (
                <button
                  type="button"
                  onClick={() => navigateDashboard('approvals')}
                  className="font-semibold underline cursor-pointer"
                >
                  Review in Approvals
                </button>
              )}
              {route.page !== 'traces' && (
                <button
                  type="button"
                  onClick={() => navigateDashboard('traces')}
                  className="font-semibold underline cursor-pointer"
                >
                  Inspect Trace
                </button>
              )}
              <button
                type="button"
                onClick={() => setSimulationNotice(null)}
                className="font-semibold hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
        {route.page === 'overview' && (
          <OverviewPage
            agents={agents}
            traces={traces}
            pendingApprovalCount={pendingApprovalCount}
            dateRange={dateRange}
            isDark={isDark}
            isLiveDatabase={isLiveDatabase}
            isLoadingLiveData={isLoadingLiveData}
            isRunningSimulation={isRunningSimulation}
            onRunSimulatedAgent={() => {
              void handleRunSimulatedAgent();
            }}
            onNavigate={navigateDashboard}
            onInspectTrace={handleInspectTrace}
          />
        )}
        {route.page === 'agents' && (
          <AgentsPage
            agents={agents}
            isLiveDatabase={isLiveDatabase}
            isRunningSimulation={isRunningSimulation}
            onAddAgent={handleAddAgent}
            onToggleAgentStatus={handleToggleAgentStatus}
            onRunSimulatedAgent={(agentId) => {
              void handleRunSimulatedAgent(agentId);
            }}
          />
        )}
        {route.page === 'traces' && (
          <TraceExplorerPage
            traces={traces}
            selectedTraceId={selectedTraceId}
            onSelectTrace={setSelectedTraceId}
            isLiveDatabase={isLiveDatabase}
            isLoadingLiveData={isLoadingLiveData}
            isRunningSimulation={isRunningSimulation}
            onRunSimulatedAgent={() => {
              void handleRunSimulatedAgent();
            }}
            onSummarizeRun={handleSummarizeRun}
          />
        )}
        {route.page === 'approvals' && (
          <ApprovalsPage
            approvals={approvals}
            isLiveDatabase={isLiveDatabase}
            isLoadingLiveData={isLoadingLiveData}
            onDecideApproval={handleDecideApproval}
            onInspectTrace={handleInspectTrace}
          />
        )}
        {route.page === 'guardrails' && (
          <GuardrailsPage
            policies={policies}
            violations={violations}
            isLiveDatabase={isLiveDatabase}
            isLoadingLiveData={isLoadingLiveData}
            onTogglePolicy={handleTogglePolicy}
            onCreatePolicy={handleCreatePolicy}
            onUpdatePolicy={handleUpdatePolicy}
            onDeletePolicy={handleDeletePolicy}
            onLoadStarterPolicies={handleLoadStarterPolicies}
            onInspectTrace={handleInspectTrace}
          />
        )}
        {route.page === 'intelligence-lab' && (
          <IntelligenceLabPage
            traces={traces}
            violations={violations}
            evaluations={evaluations}
            datasets={evaluationDatasets}
            initialRunId={intelligenceRunId}
            isLiveDatabase={isLiveDatabase}
            phase5Ready={phase5Ready}
            isLoadingLiveData={isLoadingLiveData}
            isDark={isDark}
            onAnalyzeRun={handleAnalyzeRun}
            onDeleteEvaluation={handleDeleteEvaluation}
            onCreateDataset={handleCreateDataset}
            onDeleteDataset={handleDeleteDataset}
            onInspectTrace={handleInspectTrace}
          />
        )}
        {route.page === 'audit' && (
          <AuditCenterPage
            logs={auditLogs}
            isLiveDatabase={isLiveDatabase}
            isLoadingLiveData={isLoadingLiveData}
          />
        )}
        {route.page === 'settings' && (
          <SettingsPage
            user={user}
            isLiveDatabase={isLiveDatabase}
            phase6Ready={phase6Ready}
            apiKeys={apiKeys}
            onUpdateWorkspace={handleUpdateWorkspace}
            onCreateApiKey={handleCreateApiKey}
            onRevokeApiKey={handleRevokeApiKey}
          />
        )}
      </DashboardShell>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FCFBF8] dark:bg-[#14110F]">
      <PublicNavbar
        activePage={route.page}
        onNavigatePublic={navigatePublic}
        onOpenAuth={(p) => navigateAuth(p)}
        onOpenDemoDashboard={() => navigateDashboard('overview')}
      />
      <main className="flex-1">
        {route.page === 'landing' && (
          <LandingPage
            onNavigatePublic={navigatePublic}
            onOpenAuth={(p) => navigateAuth(p)}
            onOpenDemoDashboard={() => navigateDashboard('overview')}
          />
        )}
        {route.page === 'features' && (
          <FeaturesPage
            onOpenDemoModule={navigateDashboard}
            onOpenAuth={(p) => navigateAuth(p)}
          />
        )}
        {route.page === 'pricing' && (
          <PricingPage
            onOpenAuth={(p) => navigateAuth(p)}
            onOpenDemoDashboard={() => navigateDashboard('overview')}
          />
        )}
      </main>
      <PublicFooter
        onNavigatePublic={navigatePublic}
        onOpenAuth={(p) => navigateAuth(p)}
        onOpenDemoDashboard={() => navigateDashboard('overview')}
      />
    </div>
  );
}
