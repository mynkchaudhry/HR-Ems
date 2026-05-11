import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard, Inbox, FileSpreadsheet, Layers, ClipboardList, Shield,
  LogOut, ChevronDown, Menu, X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';

const NAV = [
  { to: '/admin/dashboard',    label: 'Dashboard',     icon: LayoutDashboard },
  { to: '/admin/pending',      label: 'Pending',       icon: Inbox,           badgeKey: 'pending' },
  { to: '/admin/upload',       label: 'Bulk upload',   icon: FileSpreadsheet },
  { to: '/admin/form-builder', label: 'Form builder',  icon: Layers },
  { to: '/admin/audit',        label: 'Audit log',     icon: ClipboardList },
  { to: '/admin/users',        label: 'Manage users',  icon: Shield, superOnly: true },
];

export default function AdminLayout() {
  const { user, ready, logout } = useAuth();
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);

  useEffect(() => {
    if (ready && !user) navigate('/login', { replace: true });
    if (ready && user?.must_change_password) navigate('/login', { replace: true });
  }, [ready, user, navigate]);

  if (!ready || !user) {
    return (
      <div className="min-h-screen grid place-items-center">
        <div className="clay-card p-8 flex items-center gap-3">
          <div className="h-5 w-5 rounded-full border-2 border-hairline border-t-ink animate-spin" />
          <span className="text-sm text-muted">Loading admin console…</span>
        </div>
      </div>
    );
  }

  const visibleNav = NAV.filter((n) => !n.superOnly || user.role === 'super_admin');

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen flex">
      {/* sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-30 w-72 md:translate-x-0 transition-transform ${mobileNav ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="m-4 md:m-6 clay-card p-5 h-[calc(100%-2rem)] md:h-[calc(100%-3rem)] flex flex-col">
          <Link to="/" className="flex items-center gap-3 pb-5 border-b border-hairline/70">
            <div className="h-10 w-10 rounded-2xl bg-ink text-paper grid place-items-center font-display font-extrabold shadow-clay-sm">JF</div>
            <div className="leading-tight">
              <p className="font-display font-bold text-ink">JFT EMS</p>
              <p className="text-[11px] text-muted -mt-0.5">Admin Console</p>
            </div>
          </Link>

          <nav className="mt-5 flex-1 space-y-1.5 overflow-y-auto scrollbar-thin pr-1">
            {visibleNav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                onClick={() => setMobileNav(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-clay-sm font-semibold text-sm transition ${
                    isActive
                      ? 'bg-ink text-paper shadow-clay-sm'
                      : 'text-muted hover:text-ink hover:bg-canvas'
                  }`
                }
              >
                <n.icon className="w-4 h-4" />
                <span>{n.label}</span>
                {n.superOnly && (
                  <span className="ml-auto text-[10px] uppercase tracking-wider clay-chip bg-slate2-50 text-slate2-700">Super</span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="pt-4 mt-4 border-t border-hairline/70">
            <div className="clay-card-sm p-3 flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-gradient-to-br from-slate2-100 to-slate2-200 text-slate2-700 grid place-items-center font-display font-bold text-sm shadow-clay-xs">
                {user.username.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink truncate">{user.username}</p>
                <p className="text-[11px] text-muted">{user.role === 'super_admin' ? 'Super Admin' : 'HR'}</p>
              </div>
              <button onClick={handleLogout} className="p-2 rounded-clay-sm text-muted hover:text-ink hover:bg-canvas" title="Sign out">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* mobile overlay */}
      {mobileNav && (
        <div className="md:hidden fixed inset-0 z-20 bg-ink/30 backdrop-blur-sm" onClick={() => setMobileNav(false)} />
      )}

      {/* main */}
      <div className="flex-1 md:pl-72 min-w-0">
        <header className="sticky top-0 z-10 backdrop-blur-md bg-canvas/70 border-b border-hairline/60">
          <div className="px-4 md:px-8 py-3.5 flex items-center justify-between gap-3">
            <button onClick={() => setMobileNav(true)} className="md:hidden p-2 rounded-clay-sm text-muted hover:text-ink hover:bg-paper">
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden md:block">
              <p className="text-[11px] uppercase tracking-widest text-muted font-bold">Signed in as</p>
              <p className="text-sm font-semibold text-ink">{user.username} · <span className="text-muted">{user.role === 'super_admin' ? 'Super Admin' : 'HR'}</span></p>
            </div>
            <div className="ml-auto relative">
              <button onClick={() => setOpenMenu((s) => !s)} className="clay-card-sm px-3 py-2 flex items-center gap-2 text-sm">
                <span className="h-7 w-7 rounded-full bg-gradient-to-br from-slate2-100 to-slate2-200 text-slate2-700 grid place-items-center font-bold text-xs shadow-clay-xs">
                  {user.username.slice(0, 2).toUpperCase()}
                </span>
                <span className="hidden sm:inline font-semibold text-ink">{user.username}</span>
                <ChevronDown className="w-4 h-4 text-muted" />
              </button>
              {openMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setOpenMenu(false)} />
                  <div className="absolute right-0 mt-2 w-52 clay-card p-2 z-20">
                    <Link to="/" onClick={() => setOpenMenu(false)} className="block px-3 py-2 text-sm rounded-clay-sm text-ink hover:bg-canvas">Landing page</Link>
                    <Link to="/submit" onClick={() => setOpenMenu(false)} className="block px-3 py-2 text-sm rounded-clay-sm text-ink hover:bg-canvas">Employee submission form</Link>
                    <button onClick={handleLogout} className="w-full text-left px-3 py-2 text-sm rounded-clay-sm text-amber2-700 hover:bg-amber2-50 inline-flex items-center gap-2 mt-1 border-t border-hairline/60 pt-2">
                      <LogOut className="w-4 h-4" /> Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="px-4 md:px-8 xl:px-12 py-6 md:py-8 pb-16 w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
