import React, { useState, useRef, useEffect } from 'react';
import {
  LayoutDashboard,
  Bot,
  GitBranch,
  UserCheck,
  ShieldCheck,
  FlaskConical,
  FileSearch,
  Settings,
  Bell,
  Menu,
  X,
  LogOut,
  Calendar,
  ExternalLink,
} from 'lucide-react';
import { BrandLogo } from '../brand/BrandLogo';
import { Avatar } from '../ui/Avatar';
import { ThemeToggle } from '../ui/ThemeToggle';
import { DashboardRoute, DateRangeOption, DemoUser, NotificationItem } from '../../types';
import { RANGE_MULTIPLIERS } from '../../data/demoData';

interface DashboardShellProps {
  activeRoute: DashboardRoute;
  onNavigate: (route: DashboardRoute) => void;
  onExitToPublic: () => void;
  user: DemoUser;
  dateRange: DateRangeOption;
  onChangeDateRange: (range: DateRangeOption) => void;
  pendingApprovalCount: number;
  notifications: NotificationItem[];
  onMarkAllNotificationsRead: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: DashboardRoute; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'agents', label: 'Agents', Icon: Bot },
  { id: 'traces', label: 'Trace Explorer', Icon: GitBranch },
  { id: 'approvals', label: 'Approvals', Icon: UserCheck },
  { id: 'guardrails', label: 'Guardrails', Icon: ShieldCheck },
  { id: 'intelligence-lab', label: 'Intelligence Lab', Icon: FlaskConical },
  { id: 'audit', label: 'Audit Center', Icon: FileSearch },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export const DashboardShell: React.FC<DashboardShellProps> = ({
  activeRoute,
  onNavigate,
  onExitToPublic,
  user,
  dateRange,
  onChangeDateRange,
  pendingApprovalCount,
  notifications,
  onMarkAllNotificationsRead,
  isDark,
  onToggleTheme,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const SidebarContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800/80">
        <button
          type="button"
          onClick={onExitToPublic}
          className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7256E8] rounded-md"
          title="Back to AgentPilot public site"
        >
          <BrandLogo size="sm" />
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Workspace modules">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = activeRoute === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onNavigate(id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#7256E8]/10 text-[#7256E8] dark:bg-[#7256E8]/20 dark:text-[#C4B5FD]'
                  : 'text-slate-600 hover:text-[#151A2B] hover:bg-slate-100/80 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/70'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </span>
              {id === 'approvals' && pendingApprovalCount > 0 && (
                <span className="font-mono text-[11px] tabular-nums font-semibold text-amber-700 dark:text-amber-400">
                  {pendingApprovalCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200/80 dark:border-slate-800/80 space-y-2">
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          Phase 1 Workspace Preview · Simulated Demo Data
        </p>
        <button
          type="button"
          onClick={onExitToPublic}
          className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Public Website</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F4EE] dark:bg-[#14110F] text-[#2B2118] dark:text-[#F3EFE8]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#FCFBF8] dark:bg-[#1D1815] border-r border-[#E4DDD0] dark:border-[#322923] z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#14110F]/50 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] bg-[#FCFBF8] dark:bg-[#1D1815] h-full shadow-2xl border-r border-[#E4DDD0] dark:border-[#322923]">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-[#FCFBF8]/95 dark:bg-[#1D1815]/95 backdrop-blur-md border-b border-[#E4DDD0] dark:border-[#322923] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-display font-semibold text-[#151A2B] dark:text-white truncate">
                Welcome back, {user.name.split(' ')[0]}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate hidden sm:block">
                {user.organization} · {user.workspace}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Date range selector */}
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F7F8FC] dark:bg-[#101522] border border-slate-200 dark:border-slate-700/80">
              <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <select
                value={dateRange}
                onChange={(e) => onChangeDateRange(e.target.value as DateRangeOption)}
                aria-label="Select date range"
                className="bg-transparent text-xs font-medium text-[#151A2B] dark:text-slate-200 focus:outline-none cursor-pointer pr-1"
              >
                {(Object.keys(RANGE_MULTIPLIERS) as DateRangeOption[]).map((key) => (
                  <option key={key} value={key} className="bg-white dark:bg-[#151A2B]">
                    {RANGE_MULTIPLIERS[key].label}
                  </option>
                ))}
              </select>
            </div>

            <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Open notifications"
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 hover:text-[#151A2B] hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#7256E8] text-white text-[10px] font-mono font-semibold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#151A2B] dark:text-white">Demo Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllNotificationsRead}
                        className="text-[11px] font-medium text-[#7256E8] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          onNavigate(n.route);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer ${
                          !n.read ? 'bg-[#7256E8]/[0.04]' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-[#151A2B] dark:text-white">{n.title}</p>
                          <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">{n.time}</span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{n.detail}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="User profile menu"
              >
                <Avatar src={user.avatarUrl} name={user.name} size="sm" />
                <span className="hidden sm:block text-left">
                  <span className="block text-xs font-semibold text-[#151A2B] dark:text-white leading-tight">{user.name}</span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 leading-tight">{user.role}</span>
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#151A2B] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl py-1.5 z-40">
                  <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-[#151A2B] dark:text-white truncate">{user.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate('settings');
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer flex items-center gap-2"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Workspace Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onExitToPublic();
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer flex items-center gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Exit Demo View</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
