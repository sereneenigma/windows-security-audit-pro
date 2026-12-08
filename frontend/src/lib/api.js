import { DEMO_SCAN, DEMO_USER, buildDemoHtmlReport, getDemoDashboardSummary } from './demoData';

const BACKEND_FALLBACK = 'http://127.0.0.1:8000';
const ENV_API_BASE = import.meta.env?.VITE_API_BASE || '';

export function isRemoteCloudHost() {
  if (typeof window === 'undefined' || ENV_API_BASE) return false;
  const { protocol, hostname } = window.location;
  if (protocol === 'file:') return false;
  return hostname !== 'localhost' && hostname !== '127.0.0.1';
}

function resolveApiBase() {
  if (ENV_API_BASE) {
    const clean = ENV_API_BASE.replace(/\/+$/, '');
    return clean.endsWith('/api') ? clean : `${clean}/api`;
  }
  if (typeof window === 'undefined') return '/api';
  const { protocol, host } = window.location;
  if (!host || protocol === 'file:') {
    return `${BACKEND_FALLBACK}/api`;
  }
  return '/api';
}

const BASE = resolveApiBase();
let _cloudDemoActive = false;

export function isCloudDemoActive() {
  return _cloudDemoActive;
}

async function request(path, options = {}) {
  const isCloud = isRemoteCloudHost();
  const isAuthOrHealth = path === '/health' || path.startsWith('/auth/');

  if (isCloud) {
    _cloudDemoActive = true;
    if (!isAuthOrHealth) {
      return handleDemoRequest(path, options);
    }
  }

  const token = typeof window !== 'undefined' ? sessionStorage.getItem('winsec_token') : null;
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...(options.headers || {}),
    },
  });
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : await res.blob();
  if (!res.ok) {
    const message = isJson ? (data.detail || data.error || 'Request failed') : 'Request failed';
    throw new Error(typeof message === 'string' ? message : JSON.stringify(message));
  }
  return data;
}

function _getDemoUsers() {
  try {
    return JSON.parse(localStorage.getItem('winsec_demo_users') || '[]');
  } catch {
    return [];
  }
}

function handleDemoRequest(path, options = {}) {
  const body = options.body ? JSON.parse(options.body) : {};
  const token = 'demo-session-token';

  if (path === '/health') {
    return { status: 'demo', service: 'Cloud Demo Snapshot (Static Vercel UI)' };
  }
  if (path === '/auth/login') {
    const u = (body.username || '').trim().toLowerCase();
    if (u === 'admin' && body.password === 'admin123') {
      sessionStorage.setItem('winsec_demo_active_user', JSON.stringify(DEMO_USER));
      return { token, user: DEMO_USER };
    }
    const found = _getDemoUsers().find((x) => x.username === u && x.password === body.password);
    if (found) {
      sessionStorage.setItem('winsec_demo_active_user', JSON.stringify(found.profile));
      return { token, user: found.profile };
    }
    throw new Error('Invalid username or password (In Cloud Demo, local SQLite PC accounts are not synced—use admin / admin123 or Create Account here)');
  }
  if (path === '/auth/register') {
    const u = (body.username || '').trim().toLowerCase();
    if (u.length < 3) throw new Error('Username must be at least 3 characters');
    if ((body.password || '').length < 6) throw new Error('Password must be at least 6 characters');
    const existing = _getDemoUsers();
    if (u === 'admin' || existing.some((x) => x.username === u)) {
      throw new Error('Username already exists');
    }
    const profile = {
      id: existing.length + 2,
      username: u,
      full_name: (body.full_name || u).trim(),
      role: 'Security Analyst (Demo)',
      created_at: Math.floor(Date.now() / 1000),
    };
    const next = [...existing, { username: u, password: body.password, profile }];
    try { localStorage.setItem('winsec_demo_users', JSON.stringify(next)); } catch {}
    sessionStorage.setItem('winsec_demo_active_user', JSON.stringify(profile));
    return { token, user: profile };
  }
  if (path === '/auth/me') {
    const saved = sessionStorage.getItem('winsec_demo_active_user');
    return { user: saved ? JSON.parse(saved) : DEMO_USER };
  }
  if (path === '/auth/logout') {
    return { ok: true };
  }
  if (path === '/dashboard/summary') {
    return getDemoDashboardSummary();
  }
  if (path === '/scan/latest') {
    return { scan: DEMO_SCAN };
  }
  if (path.startsWith('/scan/history')) {
    return { items: getDemoDashboardSummary().recent_scans };
  }
  if (path.startsWith('/scan/') && !path.endsWith('/modules')) {
    return DEMO_SCAN;
  }
  if (path === '/scan/modules') {
    return {
      available: Object.fromEntries(Object.keys(DEMO_SCAN.results).map((k) => [k, true])),
      labels: {},
      profiles: { quick: [], deep: [], full: Object.keys(DEMO_SCAN.results) },
    };
  }
  if (path === '/settings') {
    const saved = sessionStorage.getItem('winsec_demo_settings');
    const base = saved
      ? JSON.parse(saved)
      : { theme: 'Cyber', notifications_enabled: true, automatic_scans: false, export_location: 'C:\\WinSecReports', ai_provider: 'ollama', ai_base_url: 'http://127.0.0.1:11434', ai_model: 'llama3.2:1b', ai_api_key_set: false };
    if (options.method === 'PUT') {
      const next = { ...base, ...body };
      sessionStorage.setItem('winsec_demo_settings', JSON.stringify(next));
      return next;
    }
    return base;
  }
  if (path === '/ai/status') {
    return {
      provider: 'demo',
      available: true,
      message: 'Cloud Demo Snapshot Mode (sample findings analysis active).',
    };
  }
  if (path === '/ai/chat') {
    const q = (body.messages?.[body.messages.length - 1]?.content || '').toLowerCase();
    let reply =
      '[Cloud Demo Mode — Sample Scan Summary]\n' +
      'Overall Score: 54/100 (Fair) with 3 High, 2 Medium, and 5 Low findings.\n\n' +
      'Top Priorities:\n' +
      '1. Enforce Minimum Password Length >= 12 and Account Lockout Threshold = 5.\n' +
      '2. Restrict SMB port 445 via Windows Defender Firewall unless required.\n' +
      '3. Set passwords on disabled built-in accounts before any re-activation.\n\n' +
      '(Run locally with `npm start` to use live Windows scans + local Ollama AI.)';
    if (q.includes('445')) {
      reply =
        '[Cloud Demo Mode] TCP Port 445 (SMB / Microsoft-DS) is open on 0.0.0.0. ' +
        'On untrusted networks, SMB exposure increases lateral movement risk. ' +
        'Block inbound TCP 445 on Public profiles via Windows Defender Firewall when file sharing is not needed.';
    } else if (q.includes('password')) {
      reply =
        '[Cloud Demo Mode] Current sample policy shows Minimum Password Length = 0 and Lockout Threshold = Never. ' +
        'Recommended hardening: `net accounts /minpwlen:12 /lockoutthreshold:5 /lockoutduration:15`.';
    }
    return { reply };
  }
  throw new Error('This action requires running the local Windows desktop backend (`npm start`).');
}

export function getDemoReportContent(fmt) {
  if (fmt === 'html') return buildDemoHtmlReport();
  if (fmt === 'json') return JSON.stringify(DEMO_SCAN, null, 2);
  if (fmt === 'csv') {
    const header = 'module,severity,title,description';
    const rows = DEMO_SCAN.findings.map(
      (f) => `"${f.module}","${f.severity}","${f.title.replace(/"/g, '""')}","${f.description.replace(/"/g, '""')}"`,
    );
    return [header, ...rows].join('\n');
  }
  return '';
}

export const api = {
  health: () => request('/health'),

  scanModules: () => request('/scan/modules'),
  startScan: (scan_type) => request('/scan/start', { method: 'POST', body: JSON.stringify({ scan_type }) }),
  cancelScan: (scanId) => request(`/scan/${scanId}/cancel`, { method: 'POST' }),
  getScan: (scanId) => request(`/scan/${scanId}`),
  latestScan: () => request('/scan/latest'),
  scanHistory: (limit = 50) => request(`/scan/history?limit=${limit}`),

  dashboardSummary: () => request('/dashboard/summary'),

  reportUrl: (scanId, fmt) => `${BASE}/reports/${scanId}/${fmt}`,
  reportViewUrl: (scanId, fmt) => `${BASE}/reports/${scanId}/${fmt}?inline=true`,

  killProcess: (pid, confirm) => request('/actions/kill-process', { method: 'POST', body: JSON.stringify({ pid, confirm }) }),
  disableStartup: (hive, value_name, confirm) => request('/actions/disable-startup', { method: 'POST', body: JSON.stringify({ hive, value_name, confirm }) }),

  getSettings: () => request('/settings'),
  updateSettings: (payload) => request('/settings', { method: 'PUT', body: JSON.stringify(payload) }),

  aiChat: (messages) => request('/ai/chat', { method: 'POST', body: JSON.stringify({ messages }) }),
  aiContext: () => request('/ai/context'),
  aiStatus: () => request('/ai/status'),

  login: (username, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  register: (username, password, full_name) => request('/auth/register', { method: 'POST', body: JSON.stringify({ username, password, full_name }) }),
  me: () => request('/auth/me'),
  logout: () => request('/auth/logout', { method: 'POST' }),
};
