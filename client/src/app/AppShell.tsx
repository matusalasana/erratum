import {
  Activity,
  Bell,
  ChevronDown,
  CircleHelp,
  FolderKanban,
  Gauge,
  LogOut,
  Search,
  Settings,
  Terminal,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useLogout, useCurrentUser } from "../features/auth/index.js";
import { monitoringApi } from "../features/monitoring/api.js";
import { useWorkspaceQuery } from "../features/monitoring/hooks/useWorkspaceQuery.js";
import { useWorkspace } from "../shared/context/workspace-context.js";
import { formatNumber } from "../shared/lib/format.js";

const primaryNavigation = [
  { to: "/overview", label: "Overview", icon: Gauge, end: true },
  { to: "/incidents", label: "Incidents", icon: Activity },
  { to: "/logs", label: "Logs", icon: Terminal },
  { to: "/projects", label: "Projects", icon: FolderKanban },
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/members", label: "Members", icon: Users },
];

export function AppShell() {
  const user = useCurrentUser().data;
  const { organizations, organization, selectOrganization } = useWorkspace();
  const { data: notifications = [] } = useWorkspaceQuery("notifications", monitoringApi.notifications);
  const logout = useLogout();
  const navigate = useNavigate();
  const searchRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate(`/incidents?search=${encodeURIComponent(search.trim())}`);
  }

  const unread = notifications.filter((notification) => !notification.readAt).length;
  const initials = user?.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() ?? "ER";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink className="brand" to="/overview" aria-label="Erratum overview">
          <span className="brand-mark"><Terminal size={16} /></span><span className="brand__name">ERRATUM</span><span className="version">v1.0</span>
        </NavLink>
        <div className="organization-picker">
          <label className="sr-only" htmlFor="organization">Current organization</label>
          <select
            id="organization"
            value={organization?.id ?? ""}
            onChange={(event) => selectOrganization(event.target.value)}
            aria-label="Select organization"
          >
            {organizations.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.role.toUpperCase()}</option>)}
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </div>
        <nav className="side-nav" aria-label="Main navigation">
          {primaryNavigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link${isActive ? " nav-link--active" : ""}`}>
              <Icon size={16} strokeWidth={1.8} /><span>{label}</span>
              {label === "Incidents" && <span className="nav-count">live</span>}
              {label === "Notifications" && unread > 0 && <span className="nav-count nav-count--alert">{unread}</span>}
            </NavLink>
          ))}
          <span className="nav-section">WORKSPACE</span>
          <NavLink to="/settings/organization" className={({ isActive }) => `nav-link${isActive ? " nav-link--active" : ""}`}>
            <Settings size={16} strokeWidth={1.8} /><span>Settings</span>
          </NavLink>
          <NavLink to="/settings/account" className={({ isActive }) => `nav-link${isActive ? " nav-link--active" : ""}`}>
            <CircleHelp size={16} strokeWidth={1.8} /><span>Account</span>
          </NavLink>
        </nav>
        <div className="sidebar__bottom">
          <div className="telemetry-state"><span className="status-dot status-dot--healthy" />Ingestion API ready</div>
          <div className="user-card">
            <span className="avatar">{initials}</span>
            <span className="user-card__info"><strong>{user?.name}</strong><small>{user?.email}</small></span>
            <button
              className="icon-button"
              type="button"
              aria-label="Sign out"
              title="Sign out"
              disabled={logout.isPending}
              onClick={() => logout.mutate(undefined, { onSuccess: () => navigate("/login", { replace: true }) })}
            ><LogOut size={15} /></button>
          </div>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="topbar__scope"><span className="scope-mark">◈</span> All projects <ChevronDown size={13} /></div>
          <div className="topbar__environments" aria-label="Environments">
            <span className="env-badge env-badge--prod"><i />prod</span>
            <span className="env-badge env-badge--stage"><i />stage</span>
            <span className="env-badge env-badge--dev"><i />dev</span>
          </div>
          <form className="global-search" onSubmit={submitSearch}>
            <Search size={15} />
            <input ref={searchRef} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search incidents, traces, logs…" aria-label="Search incidents, traces, and logs" />
            <kbd>Ctrl K</kbd>
          </form>
          <button className="topbar__notification" type="button" aria-label={`${unread} unread notifications`} onClick={() => navigate("/notifications")}>
            <Bell size={17} />{unread > 0 && <span>{formatNumber(unread)}</span>}
          </button>
          <span className="topbar__user">{initials}</span>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  );
}
