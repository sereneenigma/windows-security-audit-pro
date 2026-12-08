import { useEffect, useState } from 'react';
import { Menu, Wifi, WifiOff, Bell, Trash2, UserCheck } from 'lucide-react';
import { api, isCloudDemoActive } from '../lib/api';
import { wsClient } from '../lib/ws';
import { useAuth } from '../lib/auth';

export default function Topbar({ onMenuClick, title }) {
  const { user } = useAuth();
  const [online, setOnline] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showPanel, setShowPanel] = useState(false);

  useEffect(() => {
    let mounted = true;
    const checkHealth = () => {
      api.health()
        .then(() => mounted && setOnline(true))
        .catch(() => mounted && setOnline(false));
    };
    checkHealth();
    const timer = setInterval(checkHealth, 15000);
    const off = wsClient.on('notification', (payload) => {
      setNotifications((prev) => [{ ...payload, id: Date.now() + Math.random() }, ...prev].slice(0, 20));
    });
    return () => { mounted = false; clearInterval(timer); off(); };
  }, []);

  const critCount = notifications.filter((n) => n.severity === 'critical' || n.severity === 'high').length;

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 px-4 lg:px-8 py-4 glass border-x-0 border-t-0 rounded-none">
      <div className="flex items-center gap-3">
        <button onClick={onMenuClick} className="lg:hidden btn-ghost !p-2" aria-label="Toggle navigation">
          <Menu size={18} />
        </button>
        <h1 className="font-mono text-base lg:text-lg font-semibold tracking-wide text-strong">{title}</h1>
      </div>
      <div className="flex items-center gap-2.5 sm:gap-3">
        {user && (
          <div className="hidden sm:flex items-center gap-1.5 font-mono text-xs px-2.5 py-1.5 rounded-full surface-sub text-secondary">
            <UserCheck size={13} className="text-glow-blue" />
            <span className="text-strong font-semibold">@{user.username}</span>
            <span className="text-dim">&middot;</span>
            <span className="text-muted">{user.full_name}</span>
            <span className="text-dim hidden md:inline">&middot;</span>
            <span className="text-glow-purple hidden md:inline">{user.role}</span>
          </div>
        )}

        <div className="relative">
          <button onClick={() => setShowPanel((s) => !s)} className="btn-ghost !p-2 relative" aria-label="Notifications">
            <Bell size={16} />
            {critCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FF3860] text-white text-[9px] flex items-center justify-center font-mono font-bold">
                {critCount}
              </span>
            )}
          </button>
          {showPanel && (
            <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto glass rounded-xl p-3 z-50">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs text-muted uppercase tracking-wider">Notifications</span>
                {notifications.length > 0 && (
                  <button
                    onClick={() => setNotifications([])}
                    className="font-mono text-[10px] text-dim hover:text-strong flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 size={11} /> Clear
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <div className="text-dim text-sm font-mono py-4 text-center">No notifications yet.</div>
              ) : notifications.map((n) => (
                <div key={n.id} className="p-2.5 mb-1.5 rounded-lg surface-sub">
                  <div className={`font-mono text-xs ${n.severity === 'critical' ? 'text-glow-red' : 'text-glow-orange'}`}>
                    {n.title}
                  </div>
                  <div className="font-mono text-[10px] text-dim">{n.module}</div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className={`flex items-center gap-1.5 font-mono text-xs px-2.5 py-1.5 rounded-full border
          ${isCloudDemoActive()
            ? 'border-[#00C8FF]/35 text-glow-blue bg-[#00C8FF]/5'
            : online
              ? 'border-[#00FF88]/30 text-glow-green bg-[#00FF88]/5'
              : 'border-[#FF3860]/30 text-glow-red bg-[#FF3860]/5'}`}>
          {online || isCloudDemoActive() ? <Wifi size={13} /> : <WifiOff size={13} />}
          {isCloudDemoActive() ? 'Cloud Demo' : online === null ? 'checking…' : online ? 'API online' : 'API offline'}
        </div>
      </div>
    </header>
  );
}
