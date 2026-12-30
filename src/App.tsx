import { useEffect, useState } from 'react';
import {
  AgentRecord,
  AppRoute,
  ApprovalItem,
  AuditLogEntry,
  AuthRoute,
  DashboardRoute,
  DateRangeOption,
  DemoUser,
  GuardrailPolicy,
  NotificationItem,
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
} from './data/demoData';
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

  // Client-side Phase 1 Demo State
  const [user, setUser] = useState<DemoUser>(DEMO_USER);
  const [dateRange, setDateRange] = useState<DateRangeOption>('30d');
  const [agents, setAgents] = useState<AgentRecord[]>(INITIAL_AGENTS);
  const [approvals, setApprovals] = useState<ApprovalItem[]>(INITIAL_APPROVALS);
  const [policies, setPolicies] = useState<GuardrailPolicy[]>(INITIAL_POLICIES);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(INITIAL_TRACES[0]?.id || null);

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

  const handleEnterDashboard = (orgName?: string, workspaceName?: string) => {
    if (orgName || workspaceName) {
      setUser((prev) => ({
        ...prev,
        organization: orgName || prev.organization,
        workspace: workspaceName || prev.workspace,
      }));
    }
    navigateDashboard('overview');
  };

  const handleAddAgent = (agent: AgentRecord) => {
    setAgents((prev) => [agent, ...prev]);
    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now().toString().slice(-5)}`,
        timestamp: 'Just now (demo)',
        category: 'User Activity',
        actor: user.name,
        actorType: 'User',
        action: `Added demo agent "${agent.name}" (${agent.framework})`,
        target: agent.environment,
        riskLevel: 'low',
        outcome: 'Client-side demo state',
      },
      ...prev,
    ]);
  };

  const handleToggleAgentStatus = (agentId: string) => {
    setAgents((prev) =>
      prev.map((a) =>
        a.id === agentId
          ? { ...a, status: a.status === 'active' ? 'paused' : 'active' }
          : a
      )
    );
  };

  const handleDecideApproval = (id: string, decision: 'approved' | 'rejected', note: string) => {
    const targetItem = approvals.find((a) => a.id === id);
    setApprovals((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: decision,
              reviewer: user.name,
              reviewerAvatar: ASSET_PATHS.avatarAdmin,
              reviewedAt: 'Just now (demo)',
              reviewNote: note,
            }
          : item
      )
    );

    if (targetItem) {
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now().toString().slice(-5)}`,
          timestamp: 'Just now (demo)',
          category: decision === 'approved' ? 'Approval' : 'Rejected Action',
          actor: user.name,
          actorType: 'User',
          action: `${decision === 'approved' ? 'Approved' : 'Rejected'} ${targetItem.id} — ${targetItem.requestedAction}`,
          target: targetItem.agentName,
          riskLevel: targetItem.riskLevel,
          outcome: `${decision === 'approved' ? 'Approved' : 'Rejected'} (demo)`,
        },
        ...prev,
      ]);
    }
  };

  const handleTogglePolicy = (policyId: string) => {
    const target = policies.find((p) => p.id === policyId);
    setPolicies((prev) =>
      prev.map((p) => (p.id === policyId ? { ...p, enabled: !p.enabled } : p))
    );
    if (target) {
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now().toString().slice(-5)}`,
          timestamp: 'Just now (demo)',
          category: 'Policy Change',
          actor: user.name,
          actorType: 'User',
          action: `${target.enabled ? 'Paused' : 'Enabled'} policy ${target.id} (${target.name})`,
          target: `Policy ${target.id}`,
          riskLevel: target.severity,
          outcome: 'Demo UI only',
        },
        ...prev,
      ]);
    }
  };

  const handleInspectTrace = (traceId: string) => {
    setSelectedTraceId(traceId);
    navigateDashboard('traces');
  };

  const pendingApprovalCount = approvals.filter((a) => a.status === 'pending').length;

  if (route.section === 'auth') {
    return (
      <AuthPages
        page={route.page}
        onNavigateAuth={navigateAuth}
        onBackToPublic={() => navigatePublic('landing')}
        onEnterDashboard={handleEnterDashboard}
      />
    );
  }

  if (route.section === 'dashboard') {
    return (
      <DashboardShell
        activeRoute={route.page}
        onNavigate={navigateDashboard}
        onExitToPublic={() => navigatePublic('landing')}
        user={user}
        dateRange={dateRange}
        onChangeDateRange={setDateRange}
        pendingApprovalCount={pendingApprovalCount}
        notifications={notifications}
        onMarkAllNotificationsRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        }
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      >
        {route.page === 'overview' && (
          <OverviewPage
            agents={agents}
            traces={INITIAL_TRACES}
            pendingApprovalCount={pendingApprovalCount}
            dateRange={dateRange}
            isDark={isDark}
            onNavigate={navigateDashboard}
            onInspectTrace={handleInspectTrace}
          />
        )}
        {route.page === 'agents' && (
          <AgentsPage
            agents={agents}
            onAddAgent={handleAddAgent}
            onToggleAgentStatus={handleToggleAgentStatus}
          />
        )}
        {route.page === 'traces' && (
          <TraceExplorerPage
            traces={INITIAL_TRACES}
            selectedTraceId={selectedTraceId}
            onSelectTrace={setSelectedTraceId}
          />
        )}
        {route.page === 'approvals' && (
          <ApprovalsPage
            approvals={approvals}
            onDecideApproval={handleDecideApproval}
          />
        )}
        {route.page === 'guardrails' && (
          <GuardrailsPage
            policies={policies}
            onTogglePolicy={handleTogglePolicy}
          />
        )}
        {route.page === 'intelligence-lab' && <IntelligenceLabPage />}
        {route.page === 'audit' && <AuditCenterPage logs={auditLogs} />}
        {route.page === 'settings' && (
          <SettingsPage
            user={user}
            onUpdateWorkspace={(org, workspace) =>
              setUser((prev) => ({ ...prev, organization: org, workspace }))
            }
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
