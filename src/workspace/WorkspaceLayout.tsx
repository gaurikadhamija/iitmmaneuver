import React, { useMemo, useState } from 'react';
import { NavLink, Outlet, useNavigate, Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  LayoutDashboard,
  Layers,
  FolderKanban,
  FileCode2,
  Gauge,
  FlaskConical,
  BookOpen,
  History,
  FileBarChart2,
  Settings,
  Search,
  Bell,
  LogOut,
  Menu,
  X,
  RotateCcw,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  Info,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { BrandMark, formatWorkspaceDate } from './ui';
import { AuthModal } from '../components/AuthModal';

interface NavGroup {
  label: string;
  items: { to: string; label: string; Icon: React.ElementType }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { to: '/workspace/overview', label: 'Overview', Icon: LayoutDashboard },
      { to: '/workspace/workspaces', label: 'My Workspaces', Icon: Layers },
      { to: '/workspace/projects', label: 'Projects', Icon: FolderKanban },
    ],
  },
  {
    label: 'Engineering',
    items: [
      { to: '/workspace/scenarios', label: 'Scenarios', Icon: FileCode2 },
      { to: '/workspace/simulation', label: 'Simulation', Icon: Gauge },
      { to: '/workspace/interventions', label: 'Interventions', Icon: FlaskConical },
    ],
  },
  {
    label: 'Records',
    items: [
      { to: '/workspace/dossiers', label: 'Dossiers', Icon: BookOpen },
      { to: '/workspace/history', label: 'History', Icon: History },
      { to: '/workspace/reports', label: 'Reports', Icon: FileBarChart2 },
    ],
  },
];

const ALL_NAV = [
  ...NAV_GROUPS.flatMap((g) => g.items),
  { to: '/workspace/settings', label: 'Settings', Icon: Settings },
];

export function WorkspaceLayout() {
  const { user, profile, authReady, logout } = useAuth();
  const {
    isDemo,
    enterDemoMode,
    exitDemoMode,
    resetDemoData,
    workspaces,
    activeWorkspace,
    selectWorkspace,
    projects,
    scenarios,
    runs,
    experiments,
    dossiers,
    activity,
    invitations,
    searchQuery,
    setSearchQuery,
    loadScenarioIntoSim,
    loadRunIntoSim,
    toasts,
    dismissToast,
    confirmState,
    closeConfirm,
    error,
    clearError,
  } = useWorkspace();

  const navigate = useNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotion();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const initials = isDemo
    ? 'DM'
    : (profile?.displayName || user?.displayName || user?.email || 'M')
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

  const currentNav =
    ALL_NAV.find((n) => location.pathname.startsWith(n.to)) || ALL_NAV[0];

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    return {
      projects: projects.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.location || '').toLowerCase().includes(q)
      ),
      scenarios: scenarios.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.description || '').toLowerCase().includes(q)
      ),
      runs: runs.filter((r) => r.name.toLowerCase().includes(q)),
      experiments: experiments.filter((e) => e.name.toLowerCase().includes(q)),
      dossiers: dossiers.filter((d) => d.title.toLowerCase().includes(q)),
    };
  }, [searchQuery, projects, scenarios, runs, experiments, dossiers]);

  const canEnterApp = isDemo || Boolean(user);
  const pendingInvites = invitations.filter((i) => i.status === 'pending').length;
  const notifCount = activity.length + pendingInvites;

  const handleLogout = async () => {
    setProfileOpen(false);
    if (isDemo) {
      exitDemoMode();
      navigate('/');
      return;
    }
    await logout();
    navigate('/');
  };

  const closeAllPopovers = () => {
    setSearchOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  };

  const renderSidebarLinks = (collapsed: boolean, onSelect?: () => void) => (
    <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="space-y-1">
          {!collapsed && (
            <div className="px-3 pb-1 text-[11px] font-medium text-[#A9C0C2]/70 tracking-[0.03em]">
              {group.label}
            </div>
          )}
          {group.items.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onSelect}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `group flex items-center ${
                  collapsed ? 'justify-center px-2' : 'gap-3 px-3'
                } py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150 whitespace-nowrap ${
                  isActive
                    ? 'bg-[rgba(232,196,154,0.14)] text-[#E8C49A] border border-[rgba(232,196,154,0.28)] shadow-[inset_0_1px_0_rgba(245,240,232,0.08)]'
                    : 'text-[#A9C0C2] border border-transparent hover:text-[#F5F0E8] hover:bg-[rgba(31,83,88,0.42)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                      isActive ? 'text-[#E8C49A]' : 'text-[#A9C0C2]/80 group-hover:text-[#F5F0E8]'
                    }`}
                  />
                  {!collapsed && <span className="truncate">{label}</span>}
                </>
              )}
            </NavLink>
          ))}
        </div>
      ))}
    </div>
  );

  const renderSidebarFooter = (collapsed: boolean, onSelect?: () => void) => (
    <div className="px-3 pb-4 pt-3 border-t border-[rgba(160,195,190,0.14)] space-y-1">
      <NavLink
        to="/workspace/settings"
        onClick={onSelect}
        title={collapsed ? 'Settings' : undefined}
        className={({ isActive }) =>
          `group flex items-center ${
            collapsed ? 'justify-center px-2' : 'gap-3 px-3'
          } py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150 whitespace-nowrap ${
            isActive
              ? 'bg-[rgba(232,196,154,0.14)] text-[#E8C49A] border border-[rgba(232,196,154,0.28)]'
              : 'text-[#A9C0C2] border border-transparent hover:text-[#F5F0E8] hover:bg-[rgba(31,83,88,0.42)]'
          }`
        }
      >
        <Settings className="w-[17px] h-[17px] shrink-0" />
        {!collapsed && <span>Settings</span>}
      </NavLink>

      <Link
        to="/"
        onClick={onSelect}
        title={collapsed ? '3D Explorer' : undefined}
        className={`flex items-center ${
          collapsed ? 'justify-center px-2' : 'justify-between px-3'
        } py-2.5 rounded-xl text-[13px] font-medium text-[#A9C0C2] hover:text-[#E8C49A] hover:bg-[rgba(31,83,88,0.42)] transition-colors whitespace-nowrap`}
      >
        {!collapsed ? (
          <>
            <span>3D Explorer</span>
            <ArrowUpRight className="w-4 h-4 shrink-0" />
          </>
        ) : (
          <ArrowUpRight className="w-[17px] h-[17px] shrink-0" />
        )}
      </Link>

      {canEnterApp && (
        <button
          onClick={handleLogout}
          title={collapsed ? (isDemo ? 'Exit Demo' : 'Log out') : undefined}
          className={`w-full flex items-center ${
            collapsed ? 'justify-center px-2' : 'gap-3 px-3'
          } py-2.5 rounded-xl text-[13px] font-medium text-[#A9C0C2] hover:text-[#D9A6A0] hover:bg-[rgba(217,166,160,0.10)] transition-colors cursor-pointer whitespace-nowrap`}
        >
          <LogOut className="w-[17px] h-[17px] shrink-0" />
          {!collapsed && <span>{isDemo ? 'Exit Demo' : 'Log out'}</span>}
        </button>
      )}
    </div>
  );

  return (
    <div className="mm-ws min-h-screen w-full flex text-[#F5F0E8]">
      {/* Desktop Collapsible Vertical Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen z-30 border-r border-[rgba(160,195,190,0.16)] bg-[rgba(9,41,49,0.84)] backdrop-blur-xl transition-[width] duration-200 ease-out ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        {/* Brand Row */}
        <div
          className={`h-16 px-4 flex items-center border-b border-[rgba(160,195,190,0.14)] shrink-0 ${
            sidebarCollapsed ? 'justify-center' : 'justify-between gap-2'
          }`}
        >
          <Link
            to="/"
            className="flex items-center gap-2.5 min-w-0 group"
            title="Return to 3D Exploration Landing"
          >
            <BrandMark className="w-8 h-8 shrink-0" />
            {!sidebarCollapsed && (
              <span className="font-display text-[15px] font-semibold tracking-[-0.01em] text-[#F5F0E8] group-hover:text-[#E8C49A] transition-colors truncate whitespace-nowrap">
                ManeuverMargin
              </span>
            )}
          </Link>
          {!sidebarCollapsed && (
            <button
              onClick={() => setSidebarCollapsed(true)}
              className="p-1.5 rounded-lg text-[#A9C0C2] hover:text-[#F5F0E8] hover:bg-[rgba(31,83,88,0.45)] transition-colors cursor-pointer shrink-0"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Expand button when collapsed */}
        {sidebarCollapsed && (
          <div className="pt-3 px-3 flex justify-center">
            <button
              onClick={() => setSidebarCollapsed(false)}
              className="p-2 rounded-xl text-[#A9C0C2] hover:text-[#E8C49A] hover:bg-[rgba(31,83,88,0.45)] transition-colors cursor-pointer"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Active Workspace Switcher */}
        {canEnterApp && activeWorkspace && !sidebarCollapsed && (
          <div className="px-3 pt-4">
            <div className="rounded-xl bg-[rgba(16,59,67,0.68)] border border-[rgba(160,195,190,0.18)] p-2.5 space-y-1.5">
              <div className="text-[10px] font-medium text-[#A9C0C2] px-1">
                Active Workspace
              </div>
              {workspaces.length > 1 ? (
                <select
                  value={activeWorkspace.id}
                  onChange={(e) => selectWorkspace(e.target.value)}
                  aria-label="Switch active workspace"
                  className="w-full bg-[rgba(9,45,53,0.72)] border border-[rgba(160,195,190,0.22)] rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#F5F0E8] focus:outline-none focus:border-[#E8C49A]"
                >
                  {workspaces.map(({ workspace: ws }) => (
                    <option key={ws.id} value={ws.id} className="bg-[#0D333B]">
                      {ws.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="px-1 text-xs font-semibold text-[#F5F0E8] truncate">
                  {activeWorkspace.name}
                </div>
              )}
            </div>
          </div>
        )}

        {renderSidebarLinks(sidebarCollapsed)}
        {renderSidebarFooter(sidebarCollapsed)}
      </aside>

      {/* Mobile / Tablet Slide-out Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 z-50 bg-[#05181D]/75 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 z-50 w-[276px] max-w-[85vw] flex flex-col bg-[#0A3038] border-r border-[rgba(160,195,190,0.22)] shadow-2xl lg:hidden"
            >
              <div className="h-16 px-4 flex items-center justify-between border-b border-[rgba(160,195,190,0.16)]">
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5"
                >
                  <BrandMark className="w-8 h-8" />
                  <span className="font-display text-[15px] font-semibold text-[#F5F0E8]">
                    ManeuverMargin
                  </span>
                </Link>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-xl text-[#A9C0C2] hover:text-[#F5F0E8] cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {canEnterApp && workspaces.length > 0 && (
                <div className="px-3 pt-4">
                  <select
                    value={activeWorkspace?.id || ''}
                    onChange={(e) => {
                      selectWorkspace(e.target.value);
                      setMobileMenuOpen(false);
                    }}
                    aria-label="Switch active workspace"
                    className="mm-input text-xs"
                  >
                    {workspaces.map(({ workspace: ws }) => (
                      <option key={ws.id} value={ws.id}>
                        {ws.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {renderSidebarLinks(false, () => setMobileMenuOpen(false))}
              {renderSidebarFooter(false, () => setMobileMenuOpen(false))}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Header */}
        <header className="sticky top-0 z-30 h-16 border-b border-[rgba(160,195,190,0.16)] bg-[rgba(9,45,53,0.78)] backdrop-blur-xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
          {/* Left: Mobile Drawer Trigger + Contextual Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden mm-btn-icon"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs min-w-0">
              <span className="hidden sm:inline text-[#A9C0C2] truncate max-w-[180px]">
                {activeWorkspace?.name || 'Workspace'}
              </span>
              <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-[#A9C0C2]/50 shrink-0" />
              <span className="font-display text-sm font-semibold text-[#F5F0E8] truncate whitespace-nowrap">
                {currentNav.label}
              </span>
            </div>
          </div>

          {/* Right: Search, Notifications, Profile */}
          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              onClick={() => {
                setSearchOpen((v) => !v);
                setNotifOpen(false);
                setProfileOpen(false);
              }}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[rgba(16,59,67,0.58)] border border-[rgba(160,195,190,0.20)] text-xs text-[#A9C0C2] hover:text-[#F5F0E8] hover:border-[rgba(232,196,154,0.4)] transition-colors cursor-pointer"
              title="Search workspace records"
              aria-label="Search workspace records"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden md:inline whitespace-nowrap">Search</span>
            </button>

            <button
              onClick={() => {
                setNotifOpen((v) => !v);
                setSearchOpen(false);
                setProfileOpen(false);
              }}
              className="relative mm-btn-icon"
              title="Activity & Alerts"
              aria-label="Activity & Alerts"
            >
              <Bell className="w-4 h-4" />
              {canEnterApp && notifCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#E8C49A] text-[#092D35] font-mono-num text-[10px] font-semibold flex items-center justify-center">
                  {notifCount > 9 ? '9+' : notifCount}
                </span>
              )}
            </button>

            {canEnterApp ? (
              <button
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setSearchOpen(false);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-xl bg-[rgba(16,59,67,0.68)] border border-[rgba(160,195,190,0.22)] hover:border-[rgba(232,196,154,0.45)] transition-colors cursor-pointer"
                aria-label="User profile menu"
              >
                <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#E8C49A] to-[#E8B8A5] text-[#092D35] font-mono-num text-[10px] font-semibold flex items-center justify-center">
                  {initials}
                </span>
                <span className="hidden sm:inline text-xs font-medium text-[#F5F0E8] max-w-[120px] truncate whitespace-nowrap">
                  {isDemo ? 'Demo' : profile?.displayName?.split(' ')[0] || 'Account'}
                </span>
              </button>
            ) : (
              <button onClick={() => setAuthModalOpen(true)} className="mm-btn-primary">
                Sign In
              </button>
            )}

            {/* Backdrop click-away for header popovers */}
            {(searchOpen || notifOpen || profileOpen) && (
              <div
                className="fixed inset-0 z-40"
                onClick={closeAllPopovers}
                aria-hidden="true"
              />
            )}

            {/* Search Popover */}
            {searchOpen && (
              <div className="fixed sm:absolute top-16 sm:top-12 right-4 sm:right-0 left-4 sm:left-auto sm:w-96 mm-card-solid p-4 z-50 space-y-3">
                <div className="flex items-center gap-2.5 border-b border-[rgba(160,195,190,0.18)] pb-2.5">
                  <Search className="w-4 h-4 text-[#E8C49A] shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search projects, scenarios, runs, dossiers..."
                    autoFocus
                    className="w-full bg-transparent text-xs text-[#F5F0E8] placeholder:text-[#A9C0C2]/60 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="text-[#A9C0C2] hover:text-[#F5F0E8] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto space-y-1 text-xs">
                  {!searchResults ? (
                    <p className="text-[#A9C0C2] py-2">
                      Search across {activeWorkspace?.name || 'your workspace'}.
                    </p>
                  ) : (
                    <>
                      {searchResults.projects.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => {
                            setSearchOpen(false);
                            navigate('/workspace/projects');
                          }}
                          className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[rgba(31,83,88,0.55)] flex items-center gap-2.5 cursor-pointer"
                        >
                          <FolderKanban className="w-3.5 h-3.5 text-[#E8C49A] shrink-0" />
                          <span className="truncate text-[#F5F0E8]">{p.title}</span>
                          <span className="ml-auto text-[10px] text-[#A9C0C2]">Project</span>
                        </button>
                      ))}
                      {searchResults.scenarios.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => {
                            loadScenarioIntoSim(s);
                            setSearchOpen(false);
                            navigate('/workspace/simulation');
                          }}
                          className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[rgba(31,83,88,0.55)] flex items-center gap-2.5 cursor-pointer"
                        >
                          <FileCode2 className="w-3.5 h-3.5 text-[#E8C49A] shrink-0" />
                          <span className="truncate text-[#F5F0E8]">{s.name}</span>
                          <span className="ml-auto text-[10px] text-[#A9C0C2]">Scenario</span>
                        </button>
                      ))}
                      {searchResults.runs.map((r) => (
                        <button
                          key={r.id}
                          onClick={() => {
                            loadRunIntoSim(r);
                            setSearchOpen(false);
                            navigate('/workspace/simulation');
                          }}
                          className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[rgba(31,83,88,0.55)] flex items-center gap-2.5 cursor-pointer"
                        >
                          <History className="w-3.5 h-3.5 text-[#A9C5A0] shrink-0" />
                          <span className="truncate text-[#F5F0E8]">{r.name}</span>
                          <span className="ml-auto text-[10px] text-[#A9C0C2]">Run</span>
                        </button>
                      ))}
                      {searchResults.experiments.map((e) => (
                        <button
                          key={e.id}
                          onClick={() => {
                            setSearchOpen(false);
                            navigate('/workspace/interventions');
                          }}
                          className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[rgba(31,83,88,0.55)] flex items-center gap-2.5 cursor-pointer"
                        >
                          <FlaskConical className="w-3.5 h-3.5 text-[#E8B8A5] shrink-0" />
                          <span className="truncate text-[#F5F0E8]">{e.name}</span>
                          <span className="ml-auto text-[10px] text-[#A9C0C2]">Study</span>
                        </button>
                      ))}
                      {searchResults.dossiers.map((d) => (
                        <button
                          key={d.id}
                          onClick={() => {
                            setSearchOpen(false);
                            navigate('/workspace/dossiers');
                          }}
                          className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[rgba(31,83,88,0.55)] flex items-center gap-2.5 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-[#D9A6A0] shrink-0" />
                          <span className="truncate text-[#F5F0E8]">{d.title}</span>
                          <span className="ml-auto text-[10px] text-[#A9C0C2]">Dossier</span>
                        </button>
                      ))}
                      {searchResults.projects.length === 0 &&
                        searchResults.scenarios.length === 0 &&
                        searchResults.runs.length === 0 &&
                        searchResults.experiments.length === 0 &&
                        searchResults.dossiers.length === 0 && (
                          <p className="text-[#A9C0C2] py-2">No matching records found.</p>
                        )}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Notifications Popover */}
            {notifOpen && (
              <div className="fixed sm:absolute top-16 sm:top-12 right-4 sm:right-0 left-4 sm:left-auto sm:w-80 mm-card-solid p-4 z-50 space-y-3">
                <div className="flex items-center justify-between border-b border-[rgba(160,195,190,0.18)] pb-2">
                  <span className="font-display text-xs font-semibold text-[#F5F0E8]">
                    Activity &amp; Alerts
                  </span>
                  <button
                    onClick={() => setNotifOpen(false)}
                    className="text-[#A9C0C2] hover:text-[#F5F0E8] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto space-y-2.5 text-xs">
                  {pendingInvites > 0 && (
                    <button
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/workspace/workspaces');
                      }}
                      className="w-full text-left p-2.5 rounded-xl bg-[rgba(232,196,154,0.12)] border border-[rgba(232,196,154,0.34)] text-[#E8C49A] cursor-pointer"
                    >
                      {pendingInvites} pending workspace invitation(s)
                    </button>
                  )}
                  {activity.length === 0 ? (
                    <p className="text-[#A9C0C2] py-2">No recent workspace activity yet.</p>
                  ) : (
                    activity.slice(0, 8).map((a) => (
                      <div
                        key={a.id}
                        className="pb-2.5 border-b border-[rgba(160,195,190,0.12)] last:border-0"
                      >
                        <div className="text-[#F5F0E8]">{a.action}</div>
                        {a.target && (
                          <div className="text-[#E8C49A]/85 truncate">{a.target}</div>
                        )}
                        <div className="text-[11px] text-[#A9C0C2] mt-0.5 font-mono-num">
                          {a.userName} · {formatWorkspaceDate(a.timestamp)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Profile Popover */}
            {profileOpen && (
              <div className="absolute top-12 right-0 w-64 mm-card-solid p-3 z-50 space-y-1.5 text-xs">
                <div className="px-2.5 py-2 border-b border-[rgba(160,195,190,0.16)] mb-1">
                  <div className="font-display font-semibold text-[#F5F0E8] truncate">
                    {isDemo
                      ? 'Demo Engineer'
                      : profile?.displayName || user?.displayName || 'Engineer'}
                  </div>
                  <div className="text-[11px] text-[#A9C0C2] truncate">
                    {isDemo ? 'Local browser storage (Demo)' : user?.email}
                  </div>
                </div>
                <button
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/workspace/settings');
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg text-[#F5F0E8] hover:bg-[rgba(31,83,88,0.55)] cursor-pointer"
                >
                  Settings &amp; Profile
                </button>
                <button
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/');
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg text-[#F5F0E8] hover:bg-[rgba(31,83,88,0.55)] flex items-center justify-between cursor-pointer"
                >
                  <span>3D Exploration View</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#E8C49A]" />
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-2.5 py-2 rounded-lg text-[#D9A6A0] hover:bg-[rgba(217,166,160,0.12)] cursor-pointer"
                >
                  {isDemo ? 'Exit Demo Mode' : 'Log out'}
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Demo Mode Notice Strip */}
        {isDemo && (
          <div className="bg-[rgba(22,71,80,0.62)] border-b border-[rgba(232,196,154,0.24)] px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-[#E8C49A]">
              <span className="font-mono-num font-semibold tracking-wider text-[11px]">
                Demo Mode
              </span>
              <span aria-hidden="true" className="text-[#A9C0C2]">·</span>
              <span className="text-[#F5F0E8]/85">
                Illustrative data saved locally in your browser.
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 text-[11px] text-[#E8C49A] hover:text-[#F5F0E8] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Demo</span>
              </button>
              <button
                onClick={() => setAuthModalOpen(true)}
                className="text-[11px] font-medium text-[#E8B8A5] hover:text-[#F5F0E8] cursor-pointer whitespace-nowrap"
              >
                Sign in for Cloud Sync
              </button>
              <button
                onClick={() => {
                  exitDemoMode();
                  navigate('/');
                }}
                className="text-[11px] text-[#A9C0C2] hover:text-[#F5F0E8] cursor-pointer whitespace-nowrap"
              >
                Exit
              </button>
            </div>
          </div>
        )}

        {/* Main Workspace Content */}
        <main className="flex-1 w-full">
          {!authReady && !isDemo ? (
            <div className="max-w-3xl mx-auto px-6 py-24 text-center text-sm text-[#A9C0C2]">
              Checking session...
            </div>
          ) : !canEnterApp ? (
            <div className="max-w-xl mx-auto px-6 py-20">
              <div className="mm-card p-8 md:p-10 space-y-6">
                <div className="flex items-center gap-3">
                  <BrandMark className="w-9 h-9" />
                  <span className="text-xs font-medium text-[#E8C49A]">
                    ManeuverMargin Workspace
                  </span>
                </div>
                <h1 className="font-display text-3xl font-semibold text-[#F5F0E8] leading-tight tracking-[-0.02em] text-balance">
                  Your engineering command centre.
                </h1>
                <p className="text-sm text-[#A9C0C2] leading-relaxed">
                  Sign in to access your persistent Firestore workspaces, projects, saved road scenarios,
                  simulation history, and team collaborations — or launch the pre-populated Demo Workspace
                  immediately with no sign-in required.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    onClick={() => {
                      enterDemoMode();
                      navigate('/workspace/overview');
                    }}
                    className="mm-btn-primary px-6 py-3"
                  >
                    Open Demo Workspace
                  </button>
                  <button
                    onClick={() => setAuthModalOpen(true)}
                    className="mm-btn-secondary px-5 py-3"
                  >
                    Sign In or Create Account
                  </button>
                </div>
                <div className="pt-4 border-t border-[rgba(160,195,190,0.16)] flex items-center justify-between text-xs text-[#A9C0C2]">
                  <span>Demo loads Campus Road Safety Study locally.</span>
                  <Link to="/" className="text-[#E8C49A] hover:underline whitespace-nowrap">
                    Back to 3D Explorer
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 space-y-6">
              {error && (
                <div className="p-3.5 rounded-xl bg-[rgba(217,166,160,0.14)] border border-[rgba(217,166,160,0.45)] flex items-center justify-between gap-3 text-xs text-[#F5F0E8]">
                  <span>{error}</span>
                  <button onClick={clearError} className="text-[#E8C49A] cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              <motion.div
                key={location.pathname}
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              >
                <Outlet />
              </motion.div>
            </div>
          )}
        </main>
      </div>

      {/* Toasts */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto mm-card-solid px-4 py-3 text-xs flex items-center gap-2.5 shadow-2xl ${
              t.kind === 'error'
                ? 'border-[rgba(217,166,160,0.55)] text-[#F5F0E8]'
                : t.kind === 'info'
                  ? 'border-[rgba(232,196,154,0.45)] text-[#F5F0E8]'
                  : 'border-[rgba(169,197,160,0.5)] text-[#F5F0E8]'
            }`}
          >
            {t.kind === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-[#D9A6A0] shrink-0" />
            ) : t.kind === 'info' ? (
              <Info className="w-4 h-4 text-[#E8C49A] shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#A9C5A0] shrink-0" />
            )}
            <span className="flex-1">{t.text}</span>
            <button
              onClick={() => dismissToast(t.id)}
              className="text-[#A9C0C2] hover:text-[#F5F0E8] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Confirmation Dialog */}
      {confirmState && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05181D]/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md mm-card-solid p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#F5F0E8]">
              {confirmState.title}
            </h3>
            <p className="text-xs text-[#A9C0C2] leading-relaxed">
              {confirmState.description}
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button onClick={closeConfirm} className="mm-btn-secondary">
                Cancel
              </button>
              <button
                onClick={async () => {
                  const fn = confirmState.onConfirm;
                  closeConfirm();
                  await fn();
                }}
                className={confirmState.danger ? 'mm-btn-danger' : 'mm-btn-primary'}
              >
                {confirmState.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => {
          exitDemoMode();
          navigate('/workspace/overview');
        }}
        initialPrompt="Sign in to sync your engineering workspaces and simulation runs with Firestore."
      />
    </div>
  );
}
