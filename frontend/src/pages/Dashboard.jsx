import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Wifi, Cpu, ShieldAlert, KeyRound, Rocket, Activity, ListTree } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import GlassCard from '../components/GlassCard';
import ScoreGauge from '../components/ScoreGauge';
import { api } from '../lib/api';

const SEVERITY_COLORS = {
  critical: '#FF3860',
  high: '#FF8A2B',
  medium: '#FFB020',
  low: '#00C8FF',
  info: '#7C8AA6',
};

function StatusCard({ label, value, sub, icon: Icon, accent, ok, onClick }) {
  const colorMap = { green: '#00FF88', blue: '#00C8FF', orange: '#FF8A2B', purple: '#8B5CF6', red: '#FF3860' };
  const color = ok === false ? colorMap.red : colorMap[accent];
  return (
    <GlassCard hover onClick={onClick} className={`relative overflow-hidden ${onClick ? 'cursor-pointer' : ''}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-mono text-[11px] tracking-widest text-muted uppercase mb-1">{label}</div>
          <div className="text-xl font-bold font-mono truncate" style={{ color }}>{value}</div>
          {sub && <div className="text-[11px] font-mono text-dim mt-0.5 truncate">{sub}</div>}
        </div>
        <div className="w-10 h-10 rounded-xl surface-sub flex items-center justify-center shrink-0" style={{ color }}>
          <Icon size={18} />
        </div>
      </div>
    </GlassCard>
  );
}

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    api.dashboardSummary().then(setSummary).catch(() => {});
  }, []);

  if (!summary) return <div className="text-dim font-mono text-sm">Loading dashboard…</div>;

  if (!summary.has_scan) {
    return (
      <GlassCard title="No Scan Data" accent="orange">
        <div className="text-muted font-mono text-sm py-8 text-center">
          Run a scan from the Landing page or Live Scan screen to populate the dashboard.
        </div>
      </GlassCard>
    );
  }

  const pieData = Object.entries(summary.counts)
    .map(([severity, count]) => ({ name: severity, value: count }))
    .filter((d) => d.value > 0);
  const moduleFindingData = Object.entries(summary.modules).map(([mod, data]) => ({
    name: mod.replace(/_/g, ' '),
    findings: data.finding_count,
  }));

  const firewallProfiles = summary.firewall?.profiles || {};
  const defenderRunning = summary.defender?.running;
  const userCount = summary.users?.total ?? '—';
  const portCount = summary.open_ports?.total ?? '—';
  const processCount = summary.processes?.total ?? '—';
  const startupCount = summary.startup?.total ?? '—';
  const minPwLen = summary.password_policy?.min_password_length ?? '—';
  const totalFindings =
    (summary.counts.critical || 0) +
    (summary.counts.high || 0) +
    (summary.counts.medium || 0) +
    (summary.counts.low || 0) +
    (summary.counts.info || 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard title="Overall Security Score" accent="green" className="flex flex-col items-center justify-center">
          <ScoreGauge score={summary.overall_score} label={summary.overall_label} />
          <div className="font-mono text-[11px] text-dim mt-3">
            Last scan: {new Date(summary.finished_at * 1000).toLocaleString()}
          </div>
        </GlassCard>

        <GlassCard title="Findings by Severity" accent="blue" className="lg:col-span-2">
          <div className="h-56 flex items-center">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="60%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} paddingAngle={2}>
                    {pieData.map((d) => (
                      <Cell key={d.name} fill={SEVERITY_COLORS[d.name]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: 'var(--tooltip-bg)',
                      border: '1px solid var(--glass-border)',
                      borderRadius: 8,
                      fontSize: 12,
                      color: 'var(--text-primary)',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-[60%] text-center font-mono text-xs text-glow-green">
                Zero security findings detected.
              </div>
            )}
            <div className="space-y-1.5">
              {Object.entries(summary.counts).map(([sev, count]) => (
                <div key={sev} className="flex items-center gap-2 font-mono text-xs">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: SEVERITY_COLORS[sev] }} />
                  <span className="text-secondary capitalize w-16">{sev}</span>
                  <span className="text-strong font-semibold">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatusCard
          label="Firewall"
          icon={ShieldAlert}
          accent="green"
          ok={!Object.values(firewallProfiles).some((p) => p.state === 'OFF')}
          value={Object.values(firewallProfiles).some((p) => p.state === 'OFF') ? 'AT RISK' : 'PROTECTED'}
          sub={Object.entries(firewallProfiles).map(([k, v]) => `${k}: ${v.state}`).join(' · ')}
          onClick={() => navigate('/modules?tab=firewall')}
        />
        <StatusCard
          label="Defender"
          icon={ShieldAlert}
          accent="blue"
          ok={defenderRunning}
          value={defenderRunning ? 'RUNNING' : 'STOPPED'}
          onClick={() => navigate('/modules?tab=defender')}
        />
        <StatusCard
          label="Users"
          icon={Users}
          accent="purple"
          value={userCount}
          sub="local accounts"
          onClick={() => navigate('/modules?tab=users')}
        />
        <StatusCard
          label="Open Ports"
          icon={Wifi}
          accent="orange"
          value={portCount}
          sub="listening"
          onClick={() => navigate('/modules?tab=open_ports')}
        />
        <StatusCard
          label="Processes"
          icon={Cpu}
          accent="green"
          value={processCount}
          sub="running now"
          onClick={() => navigate('/modules?tab=processes')}
        />
        <StatusCard
          label="Startup Programs"
          icon={Rocket}
          accent="blue"
          value={startupCount}
          onClick={() => navigate('/modules?tab=startup')}
        />
        <StatusCard
          label="Min Password Length"
          icon={KeyRound}
          accent="purple"
          ok={Number(minPwLen) >= 8}
          value={minPwLen}
          sub="characters"
          onClick={() => navigate('/modules?tab=password_policy')}
        />
        <StatusCard
          label="Total Findings"
          icon={Activity}
          accent="red"
          value={totalFindings}
          onClick={() => navigate('/modules')}
        />
      </div>

      <GlassCard title="Findings per Module" icon={ListTree} accent="purple">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={moduleFindingData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--table-border)" />
              <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'JetBrains Mono' }} interval={0} angle={-30} textAnchor="end" height={70} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'JetBrains Mono' }} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  background: 'var(--tooltip-bg)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: 8,
                  fontSize: 12,
                  color: 'var(--text-primary)',
                }}
              />
              <Bar dataKey="findings" fill="#8B5CF6" radius={[6, 6, 0, 0]} maxBarSize={34} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>
    </div>
  );
}
