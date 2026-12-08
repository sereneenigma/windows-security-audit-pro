import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, Lock, User, Eye, EyeOff, LogIn, UserPlus, Wifi, WifiOff, AlertTriangle } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { api, isCloudDemoActive } from '../lib/api';

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [apiOnline, setApiOnline] = useState(null);
  const [cloudDbState, setCloudDbState] = useState(null);

  useEffect(() => {
    api.health()
      .then((res) => {
        setApiOnline(true);
        if (res?.database) setCloudDbState(res.database);
      })
      .catch(() => setApiOnline(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(username, password);
      } else {
        await register(username, password, fullName);
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    setMode('login');
    setUsername('admin');
    setPassword('admin123');
    setError('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative">
      <div className="cyber-bg" />
      <div className="cyber-grid" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="glass rounded-2xl w-full max-w-md p-7 sm:p-8 relative z-10"
      >
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#00FF88] via-[#00C8FF] to-[#8B5CF6] flex items-center justify-center shadow-[0_0_36px_rgba(0,255,136,0.35)] mb-4">
            <ShieldCheck size={32} className="text-[#06120c]" />
          </div>
          <h1 className="font-mono text-2xl font-bold text-strong tracking-tight">
            Windows Security <span className="text-glow-green">Audit</span> <span className="text-glow-blue">Pro</span>
          </h1>
          <p className="font-mono text-xs text-muted mt-1.5">
            {mode === 'login' ? 'Sign in to access the security console' : 'Create a local operator account'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl surface-sub mb-5">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); }}
            className={`font-mono text-xs py-2 rounded-lg transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-[#00FF88]/15 text-glow-green font-semibold' : 'text-muted hover:text-strong'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); }}
            className={`font-mono text-xs py-2 rounded-lg transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-[#00C8FF]/15 text-glow-blue font-semibold' : 'text-muted hover:text-strong'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="font-mono text-xs text-muted mb-1 block">Full Name</label>
              <div className="relative">
                <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
                <input
                  className="input-cyber !pl-9"
                  placeholder="Anushka Pachori"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div>
            <label className="font-mono text-xs text-muted mb-1 block">Username</label>
            <div className="relative">
              <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
              <input
                className="input-cyber !pl-9"
                placeholder="admin"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label className="font-mono text-xs text-muted mb-1 block">Password</label>
            <div className="relative">
              <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
              <input
                type={showPassword ? 'text' : 'password'}
                className="input-cyber !pl-9 !pr-10"
                placeholder="••••••••"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-dim hover:text-strong cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-[#FF3860]/10 border border-[#FF3860]/30 text-xs font-mono text-glow-red">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={submitting} className="btn-neon w-full flex items-center justify-center gap-2 !py-2.5">
            {mode === 'login' ? <LogIn size={15} /> : <UserPlus size={15} />}
            {submitting ? 'Authenticating…' : mode === 'login' ? 'Sign In to Console' : 'Create Account'}
          </button>
        </form>

        {mode === 'login' && (
          <div className="mt-4 p-3 rounded-xl surface-sub flex items-center justify-between gap-2 font-mono text-[11px]">
            <div className="text-muted">
              Default: <span className="text-strong">admin</span> / <span className="text-strong">admin123</span>
            </div>
            <button type="button" onClick={fillDemo} className="text-glow-blue hover:underline cursor-pointer shrink-0">
              Auto-fill
            </button>
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-[var(--glass-border)] flex items-center justify-between font-mono text-[11px]">
          <span className="text-dim">
            {isCloudDemoActive()
              ? cloudDbState === 'postgres'
                ? 'Cloud Postgres Auth (PBKDF2-SHA256)'
                : 'Cloud DB: Connect Neon in Vercel Storage'
              : 'Local SQLite Auth (PBKDF2-SHA256)'}
          </span>
          <span className={`flex items-center gap-1 ${
            apiOnline
              ? cloudDbState === 'not-configured'
                ? 'text-glow-orange'
                : isCloudDemoActive()
                  ? 'text-glow-blue'
                  : 'text-glow-green'
              : 'text-glow-red'
          }`}>
            {apiOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
            {apiOnline === null
              ? 'checking…'
              : cloudDbState === 'not-configured'
                ? 'DB not linked'
                : isCloudDemoActive()
                  ? 'Cloud API'
                  : apiOnline
                    ? 'API online'
                    : 'API offline'}
          </span>
        </div>
      </motion.div>
    </div>
  );
}
