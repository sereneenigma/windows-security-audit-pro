import { useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import { ThemeProvider } from './lib/theme';
import { AuthProvider, useAuth } from './lib/auth';

import LoginPage from './pages/LoginPage';
import Landing from './pages/Landing';
import ScanScreen from './pages/ScanScreen';
import Dashboard from './pages/Dashboard';
import AuditModules from './pages/AuditModules';
import LiveTerminal from './pages/LiveTerminal';
import AIAssistant from './pages/AIAssistant';
import Reports from './pages/Reports';
import SearchPage from './pages/SearchPage';
import SettingsPage from './pages/SettingsPage';

const TITLES = {
  '/': 'Windows Security Audit Pro',
  '/dashboard': 'Dashboard',
  '/scan': 'Live Security Audit',
  '/modules': 'Audit Modules',
  '/terminal': 'Live Terminal',
  '/ai': 'AI Security Assistant',
  '/reports': 'Reports',
  '/search': 'Global Search',
  '/settings': 'Settings',
};

function ProtectedShell() {
  const { user, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const title = TITLES[location.pathname] || 'Windows Security Audit Pro';

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="cyber-bg" />
        <div className="cyber-grid" />
        <div className="font-mono text-sm text-glow-green">Verifying session…</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen flex">
      <div className="cyber-bg" />
      <div className="cyber-grid" />
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar onMenuClick={() => setSidebarOpen(true)} title={title} />
        <main className="flex-1 p-4 lg:p-8 max-w-[1500px] w-full mx-auto">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/scan" element={<ScanScreen />} />
            <Route path="/modules" element={<AuditModules />} />
            <Route path="/terminal" element={<LiveTerminal />} />
            <Route path="/ai" element={<AIAssistant />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { user, loading } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={!loading && user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/*" element={<ProtectedShell />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </ThemeProvider>
  );
}
