import { useEffect, useState } from 'react';
import { Palette, Bell, Bot, Save, CheckCircle2, PlugZap, XCircle, Loader2 } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';

const PROVIDER_DEFAULTS = {
  ollama: { base_url: 'http://127.0.0.1:11434', model: 'llama3.2:1b' },
  openai: { base_url: 'https://api.openai.com', model: 'gpt-4o-mini' },
  anthropic: { base_url: '', model: 'claude-sonnet-4-6' },
};

const QUICK_PRESETS = [
  {
    label: 'Groq (Free Cloud API)',
    provider: 'openai',
    base_url: 'https://api.groq.com/openai',
    model: 'llama-3.1-8b-instant',
    hint: 'Get free key at console.groq.com/keys',
  },
  {
    label: 'Google Gemini (Free API)',
    provider: 'openai',
    base_url: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-2.5-flash',
    hint: 'Get free key at aistudio.google.com/apikey',
  },
  {
    label: 'Ollama (Local, No Key)',
    provider: 'ollama',
    base_url: 'http://127.0.0.1:11434',
    model: 'llama3.2:1b',
    hint: 'Install Ollama locally and run: ollama pull llama3.2:1b',
  },
];

export default function SettingsPage() {
  const { setTheme } = useTheme();
  const [settings, setSettings] = useState(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    api.getSettings().then((res) => {
      if (res.ai_provider !== 'ollama' && res.ai_base_url === PROVIDER_DEFAULTS.ollama.base_url) {
        res.ai_base_url = PROVIDER_DEFAULTS[res.ai_provider]?.base_url ?? res.ai_base_url;
      }
      if (!res.theme || !['Light', 'Dark', 'Cyber'].includes(res.theme)) {
        res.theme = 'Cyber';
      }
      setSettings(res);
    }).catch(() => {});
  }, []);

  const update = (patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    if (patch.theme) setTheme(patch.theme);
    setTestResult(null);
  };

  const changeProvider = (newProvider) => {
    const oldDefaults = PROVIDER_DEFAULTS[settings.ai_provider] || {};
    const newDefaults = PROVIDER_DEFAULTS[newProvider] || {};
    const patch = { ai_provider: newProvider };
    if (!settings.ai_base_url || settings.ai_base_url === oldDefaults.base_url) {
      patch.ai_base_url = newDefaults.base_url;
    }
    if (!settings.ai_model || settings.ai_model === oldDefaults.model) {
      patch.ai_model = newDefaults.model;
    }
    update(patch);
  };

  const save = async () => {
    const payload = { ...settings };
    if (apiKeyInput) payload.ai_api_key = apiKeyInput;
    delete payload.ai_api_key_set;
    const res = await api.updateSettings(payload);
    setSettings(res);
    setTheme(res.theme || 'Cyber');
    setApiKeyInput('');
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const testConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const payload = { ...settings };
      if (apiKeyInput) payload.ai_api_key = apiKeyInput;
      delete payload.ai_api_key_set;
      const updated = await api.updateSettings(payload);
      setSettings(updated);
      setApiKeyInput('');
      const res = await api.aiStatus();
      setTestResult(res);
    } catch (e) {
      setTestResult({ available: false, message: e.message });
    } finally {
      setTesting(false);
    }
  };

  if (!settings) return <div className="text-dim font-mono text-sm">Loading settings…</div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <GlassCard title="Appearance" icon={Palette} accent="purple">
        <div className="space-y-4">
          <div>
            <label className="font-mono text-xs text-muted mb-1 block">Theme</label>
            <select className="input-cyber" value={settings.theme} onChange={(e) => update({ theme: e.target.value })}>
              <option value="Cyber">Cyber</option>
              <option value="Dark">Dark</option>
              <option value="Light">Light</option>
            </select>
          </div>
          <div>
            <label className="font-mono text-xs text-muted mb-1 block">Export Location</label>
            <input
              className="input-cyber font-mono text-xs"
              placeholder="C:\Users\you\Documents\WinSecReports"
              value={settings.export_location}
              onChange={(e) => update({ export_location: e.target.value })}
            />
          </div>
        </div>
      </GlassCard>

      <GlassCard title="Behavior" icon={Bell} accent="blue">
        <div className="space-y-3">
          <Toggle
            label="Enable Notifications"
            desc="Popups for critical findings (firewall/Defender disabled, weak policy, etc.)"
            checked={settings.notifications_enabled}
            onChange={(v) => update({ notifications_enabled: v })}
          />
          <Toggle
            label="Automatic Scans"
            desc="Periodically run a quick scan in the background"
            checked={settings.automatic_scans}
            onChange={(v) => update({ automatic_scans: v })}
          />
        </div>
      </GlassCard>

      <GlassCard title="AI Assistant Configuration" icon={Bot} accent="green" className="lg:col-span-2">
        <div className="mb-4 pb-4 border-b border-[var(--glass-border)]">
          <div className="font-mono text-[10px] uppercase tracking-wider text-muted mb-2">
            Quick Setup Presets (Free Options)
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                title={p.hint}
                onClick={() => update({ ai_provider: p.provider, ai_base_url: p.base_url, ai_model: p.model })}
                className="btn-ghost !py-1.5 !px-3 text-xs"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="font-mono text-xs text-muted mb-1 block">Provider</label>
            <select className="input-cyber" value={settings.ai_provider} onChange={(e) => changeProvider(e.target.value)}>
              <option value="ollama">Ollama (local, free)</option>
              <option value="openai">OpenAI-compatible endpoint</option>
              <option value="anthropic">Anthropic (Claude)</option>
            </select>
          </div>
          <div>
            <label className="font-mono text-xs text-muted mb-1 block">Model</label>
            <input className="input-cyber font-mono text-xs" value={settings.ai_model} onChange={(e) => update({ ai_model: e.target.value })} />
          </div>
          {settings.ai_provider !== 'anthropic' && (
            <div className="sm:col-span-2">
              <label className="font-mono text-xs text-muted mb-1 block">
                Base URL {settings.ai_provider === 'openai' && <span className="text-dim normal-case">(only change this if you're using a proxy - otherwise leave as-is)</span>}
              </label>
              <input className="input-cyber font-mono text-xs" value={settings.ai_base_url} onChange={(e) => update({ ai_base_url: e.target.value })} />
            </div>
          )}
          {settings.ai_provider !== 'ollama' && (
            <div className="sm:col-span-2">
              <label className="font-mono text-xs text-muted mb-1 block">
                API Key {settings.ai_api_key_set && <span className="text-glow-green">(currently set)</span>}
              </label>
              <input
                type="password"
                className="input-cyber font-mono text-xs"
                placeholder={settings.ai_api_key_set ? '••••••••••••••••' : 'Enter your own API key'}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
              />
              <p className="text-[10px] font-mono text-dim mt-1">
                Your key stays local in this app's SQLite database - it's never sent anywhere except your chosen provider.
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 mt-4 pt-4 border-t border-[var(--glass-border)]">
          <button onClick={testConnection} disabled={testing} className="btn-ghost flex items-center gap-2">
            {testing ? <Loader2 size={14} className="animate-spin" /> : <PlugZap size={14} />}
            Test Connection
          </button>
          {testResult && (
            <span className={`flex items-center gap-1.5 font-mono text-xs ${testResult.available ? 'text-glow-green' : 'text-glow-red'}`}>
              {testResult.available ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
              {testResult.message}
            </span>
          )}
        </div>
      </GlassCard>

      <div className="lg:col-span-2 flex items-center gap-3">
        <button onClick={save} className="btn-neon flex items-center gap-2">
          <Save size={15} /> Save Settings
        </button>
        {saved && (
          <span className="flex items-center gap-1.5 font-mono text-xs text-glow-green">
            <CheckCircle2 size={14} /> Saved
          </span>
        )}
      </div>
    </div>
  );
}

function Toggle({ label, desc, checked, onChange }) {
  return (
    <label className="flex items-start gap-3 p-3 rounded-lg surface-sub cursor-pointer">
      <div className="flex-1">
        <div className="font-mono text-sm text-strong">{label}</div>
        <div className="font-mono text-[11px] text-dim">{desc}</div>
      </div>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-[#00FF88] mt-1" />
    </label>
  );
}
