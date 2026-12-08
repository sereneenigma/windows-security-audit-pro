import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home, LayoutDashboard, ScanLine, ListChecks, Terminal, Bot, FileText,
  Search, Settings, ShieldCheck, LogOut, User, X,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { isCloudDemoActive } from '../lib/api';

const NAV_GROUPS = [
  { label: 'Overview', items: [
    { to: '/', label: 'Landing', icon: Home },
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  ]},
  { label: 'Audit', items: [
    { to: '/scan', label: 'Live Scan', icon: ScanLine },
    { to: '/modules', label: 'Audit Modules', icon: ListChecks },
    { to: '/terminal', label: 'Live Terminal', icon: Terminal },
    { to: '/search', label: 'Global Search', icon: Search },
  ]},
  { label: 'Insights', items: [
    { to: '/ai', label: 'AI Assistant', icon: Bot },
    { to: '/reports', label: 'Reports', icon: FileText },
  ]},
  { label: 'System', items: [
    { to: '/settings', label: 'Settings', icon: Settings },
  ]},
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showProfile, setShowProfile] = useState(false);

  const handleLogout = async () => {
    setShowProfile(false);
    await logout();
    onClose?.();
    navigate('/login', { replace: true });
  };

  const initials = (user?.full_name || user?.username || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/60 z-30 lg:hidden" onClick={onClose} />}
      <aside className={`fixed lg:sticky top-0 left-0 h-screen w-64 shrink-0 z-40 transition-transform duration-300
        glass-panel flex flex-col
        ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="flex items-center gap-2.5 px-5 py-5 border-b border-[var(--glass-border)]">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#00FF88] to-[#00C8FF] flex items-center justify-center shadow-[0_0_18px_rgba(0,255,136,0.4)]">
            <ShieldCheck size={18} className="text-[#06120c]" />
          </div>
          <div>
            <div className="font-mono font-bold text-sm tracking-wider text-strong leading-tight">
              WIN SEC AUDIT<span className="text-glow-green">.</span>
            </div>
            <div className="font-mono text-[10px] tracking-[0.2em] text-dim">PRO EDITION</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-2">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-5">
              <div className="px-3 mb-1.5 font-mono text-[10px] tracking-[0.2em] text-dim uppercase">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon }) => (
                  <NavLink key={to} to={to} end={to === '/'} onClick={onClose}
                    className={({ isActive }) => `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                      ${isActive ? 'nav-active' : 'text-muted hover:bg-[var(--surface-sub)] hover:text-strong'}`}>
                    <Icon size={16} />
                    {label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="px-4 py-3.5 border-t border-[var(--glass-border)] space-y-3">
          {user && (
            <div
              onClick={() => setShowProfile(true)}
              title="Click to view full account details"
              className="p-2.5 rounded-xl surface-sub hover:border-[#00C8FF]/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00FF88]/25 to-[#00C8FF]/25 border border-[#00FF88]/30 flex items-center justify-center font-mono text-xs font-bold text-glow-green shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-semibold text-strong truncate">{user.full_name}</div>
                    <div className="font-mono text-[10px] text-glow-blue truncate">@{user.username} &middot; #{user.id}</div>
                  </div>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); handleLogout(); }}
                  title="Sign out"
                  className="btn-ghost !p-1.5 text-muted hover:text-glow-red shrink-0"
                >
                  <LogOut size={14} />
                </button>
              </div>
              <div className="mt-2 pt-1.5 border-t border-[var(--glass-border)] flex items-center justify-between font-mono text-[10px] text-dim">
                <span className="truncate">{user.role}</span>
                <span className="text-glow-green shrink-0">Details</span>
              </div>
            </div>
          )}
          <div className="flex items-center gap-2 font-mono text-[11px] text-dim">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00FF88] pulse-glow" />
            v1.0.2 &middot; read-only audit engine
          </div>
        </div>
      </aside>

      {showProfile && user && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowProfile(false)}>
          <div className="glass rounded-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--glass-border)]">
              <div className="flex items-center gap-2 font-mono text-sm font-bold text-glow-blue uppercase">
                <User size={16} /> User Account Details
              </div>
              <button onClick={() => setShowProfile(false)} className="btn-ghost !p-1.5"><X size={15} /></button>
            </div>
            <div className="space-y-2.5 font-mono text-xs">
              <DetailRow label="Username" value={`@${user.username}`} accent="text-glow-green" />
              <DetailRow label="Full Name" value={user.full_name} />
              <DetailRow label="Role" value={user.role} accent="text-glow-blue" />
              <DetailRow label="Account ID" value={`#${user.id}`} />
              <DetailRow label="Created" value={user.created_at ? new Date(user.created_at * 1000).toLocaleString() : 'Active'} />
              <DetailRow
                label="Session"
                value={isCloudDemoActive() ? 'Authenticated (Cloud Postgres)' : 'Authenticated (Local SQLite)'}
                accent="text-glow-green"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setShowProfile(false)} className="btn-ghost text-xs">Close</button>
              <button onClick={handleLogout} className="btn-danger text-xs flex items-center gap-1.5">
                <LogOut size={13} /> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function DetailRow({ label, value, accent = 'text-strong' }) {
  return (
    <div className="flex items-center justify-between gap-4 p-2.5 rounded-lg surface-sub">
      <span className="text-muted uppercase text-[10px] tracking-wider">{label}</span>
      <span className={`font-semibold text-right break-all ${accent}`}>{value}</span>
    </div>
  );
}
