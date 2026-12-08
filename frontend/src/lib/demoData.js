/**
 * Realistic sample Windows 11 endpoint snapshot used ONLY when the frontend
 * is deployed to a static cloud host (such as Vercel) with no local Windows
 * backend attached. Never used when running locally via npm start / Electron.
 */

export const DEMO_USER = {
  id: 1,
  username: 'admin',
  full_name: 'Anushka Pachori',
  role: 'Security Administrator',
  created_at: 1730000000,
};

export const DEMO_SCAN = {
  id: '99659cb71c7f',
  scan_type: 'full',
  status: 'completed',
  started_at: 1731240000,
  finished_at: 1731240014,
  overall_score: 54,
  overall_label: 'Fair',
  findings: [
    {
      module: 'password_policy',
      severity: 'high',
      title: 'Minimum password length is 0 characters',
      description: 'Accounts can be configured without a minimum password length requirement. Set minimum password length to at least 8-12 characters.',
    },
    {
      module: 'password_policy',
      severity: 'high',
      title: 'Account lockout threshold is disabled (0)',
      description: 'No brute-force lockout threshold is enforced. Configure account lockout after 5-10 invalid logon attempts.',
    },
    {
      module: 'open_ports',
      severity: 'high',
      title: 'SMB port 445 is listening on all interfaces',
      description: 'TCP port 445 (Microsoft-DS) is exposed on 0.0.0.0. Restrict SMB via Windows Firewall unless file sharing is required.',
    },
    {
      module: 'open_ports',
      severity: 'medium',
      title: 'NetBIOS port 139 is listening',
      description: 'Legacy NetBIOS Session Service is active on local interface.',
    },
    {
      module: 'open_ports',
      severity: 'low',
      title: 'RPC Endpoint Mapper port 135 is listening',
      description: 'Standard Windows RPC endpoint mapper is listening for local/LAN services.',
    },
    {
      module: 'users',
      severity: 'medium',
      title: 'Disabled built-in Administrator account has no password required',
      description: 'The built-in Administrator account is disabled, but password requirement is set to No.',
    },
    {
      module: 'users',
      severity: 'low',
      title: 'Built-in Guest account does not require a password',
      description: 'Account is currently disabled; ensure it remains disabled and password-protected.',
    },
    {
      module: 'users',
      severity: 'low',
      title: 'DefaultAccount has password requirement disabled',
      description: 'System DefaultAccount should keep a password policy enforced before any activation.',
    },
    {
      module: 'users',
      severity: 'low',
      title: 'WDAGUtilityAccount inactive audit notice',
      description: 'Windows Defender Application Guard utility account present.',
    },
    {
      module: 'scheduled_tasks',
      severity: 'low',
      title: 'Third-party updater scheduled task runs at logon',
      description: 'Review scheduled background updater tasks periodically for least privilege.',
    },
  ],
  results: {
    users: {
      available: true,
      data: {
        total: 6,
        usernames: ['Administrator', 'anush', 'DefaultAccount', 'Guest', 'WDAGUtilityAccount', 'WsiAccount'],
        details: {
          Administrator: { account_active: 'No', password_required: 'No', last_logon: '15-04-2022 19:26:45' },
          anush: { account_active: 'Yes', password_required: 'Yes', last_logon: '08-12-2026 14:05:12' },
          DefaultAccount: { account_active: 'No', password_required: 'No', last_logon: 'Never' },
          Guest: { account_active: 'No', password_required: 'No', last_logon: 'Never' },
          WDAGUtilityAccount: { account_active: 'No', password_required: 'Yes', last_logon: 'Never' },
          WsiAccount: { account_active: 'No', password_required: 'No', last_logon: '20-04-2026 13:09:52' },
        },
      },
    },
    admin_group: {
      available: true,
      data: { members: ['Administrator', 'anush'] },
    },
    firewall: {
      available: true,
      data: {
        profiles: {
          Domain: { state: 'ON', policy: 'BlockInbound,AllowOutbound' },
          Private: { state: 'ON', policy: 'BlockInbound,AllowOutbound' },
          Public: { state: 'ON', policy: 'BlockInbound,AllowOutbound' },
        },
      },
    },
    defender: {
      available: true,
      data: { running: true, state: 'RUNNING' },
    },
    open_ports: {
      available: true,
      data: {
        total: 6,
        ports: [
          { protocol: 'TCP', local_address: '0.0.0.0:135', foreign_address: '0.0.0.0:0', state: 'LISTENING', pid: 944 },
          { protocol: 'TCP', local_address: '0.0.0.0:445', foreign_address: '0.0.0.0:0', state: 'LISTENING', pid: 4 },
          { protocol: 'TCP', local_address: '192.168.1.12:139', foreign_address: '0.0.0.0:0', state: 'LISTENING', pid: 4 },
          { protocol: 'TCP', local_address: '127.0.0.1:8000', foreign_address: '0.0.0.0:0', state: 'LISTENING', pid: 12200 },
          { protocol: 'TCP', local_address: '127.0.0.1:11434', foreign_address: '0.0.0.0:0', state: 'LISTENING', pid: 22796 },
          { protocol: 'TCP', local_address: '[::]:445', foreign_address: '[::]:0', state: 'LISTENING', pid: 4 },
        ],
      },
    },
    processes: {
      available: true,
      data: {
        total: 6,
        processes: [
          { name: 'System', pid: 4, mem_kb: 4096, status: 'Running', user: 'NT AUTHORITY\\SYSTEM' },
          { name: 'MsMpEng.exe', pid: 3420, mem_kb: 215040, status: 'Running', user: 'SYSTEM' },
          { name: 'python.exe', pid: 12200, mem_kb: 98304, status: 'Running', user: 'anush' },
          { name: 'ollama.exe', pid: 22796, mem_kb: 1126400, status: 'Running', user: 'anush' },
          { name: 'electron.exe', pid: 18420, mem_kb: 184320, status: 'Running', user: 'anush' },
          { name: 'explorer.exe', pid: 7112, mem_kb: 143360, status: 'Running', user: 'anush' },
        ],
      },
    },
    scheduled_tasks: {
      available: true,
      data: {
        total: 3,
        tasks: [
          { task_name: '\\Microsoft\\Windows\\Defender\\Windows Defender Scheduled Scan', author: 'Microsoft', status: 'Ready', next_run: 'Daily' },
          { task_name: '\\Microsoft\\Windows\\WindowsUpdate\\Scheduled Start', author: 'Microsoft', status: 'Ready', next_run: 'At Logon' },
          { task_name: '\\OneDrive Standalone Update Task', author: 'Microsoft OneDrive', status: 'Ready', next_run: 'Hourly' },
        ],
      },
    },
    startup: {
      available: true,
      data: {
        total: 3,
        items: [
          { caption: 'SecurityHealth', command: '%windir%\\system32\\SecurityHealthSystray.exe', location: 'HKLM\\Run', user: 'Public', hive: 'HKLM' },
          { caption: 'OneDrive', command: 'OneDrive.exe /background', location: 'HKCU\\Run', user: 'anush', hive: 'HKCU' },
          { caption: 'Ollama', command: 'ollama app.exe', location: 'Startup Folder', user: 'anush' },
        ],
      },
    },
    password_policy: {
      available: true,
      data: {
        min_password_length: 0,
        max_password_age: 42,
        min_password_age: 0,
        password_history: 'None',
        lockout_threshold: 'Never',
        lockout_duration: 30,
      },
    },
    shares: {
      available: true,
      data: {
        total: 3,
        shares: [
          { name: 'ADMIN$', resource: 'C:\\WINDOWS', remark: 'Remote Admin', is_admin_share: true },
          { name: 'C$', resource: 'C:\\', remark: 'Default share', is_admin_share: true },
          { name: 'IPC$', resource: '', remark: 'Remote IPC', is_admin_share: true },
        ],
      },
    },
    software: {
      available: true,
      data: {
        total: 4,
        software: [
          { name: 'Python 3.14.0 (64-bit)', vendor: 'Python Software Foundation', version: '3.14.0' },
          { name: 'Node.js', vendor: 'OpenJS Foundation', version: '22.x' },
          { name: 'Ollama', vendor: 'Ollama', version: '0.40.21' },
          { name: 'Microsoft VS Code', vendor: 'Microsoft Corporation', version: '1.x' },
        ],
      },
    },
    arp_table: {
      available: true,
      data: {
        total: 2,
        entries: [
          { interface: '192.168.1.12', ip: '192.168.1.1', mac: 'dc-ef-09-12-4a-10', type: 'dynamic' },
          { interface: '192.168.1.12', ip: '192.168.1.255', mac: 'ff-ff-ff-ff-ff-ff', type: 'static' },
        ],
      },
    },
    system_info: {
      available: true,
      data: {
        hostname: 'SERENEENIGMA',
        os_name: 'Microsoft Windows 11 Home Single Language',
        os_version: '10.0.26100 N/A Build 26100',
        architecture: 'x64-based PC',
        domain: 'WORKGROUP',
        boot_time: '08-12-2026, 09:15:22',
        bios_version: 'AMI F.34',
        total_ram: '8,192 MB',
      },
    },
  },
};

export const DEMO_MODULES = {
  users: { label: 'User Accounts', cmd: 'net user', findings: 4 },
  admin_group: { label: 'Administrator Group', cmd: 'net localgroup administrators', findings: 0 },
  firewall: { label: 'Windows Firewall', cmd: 'netsh advfirewall show allprofiles', findings: 0 },
  defender: { label: 'Microsoft Defender', cmd: 'sc query WinDefend', findings: 0 },
  open_ports: { label: 'Open Ports', cmd: 'netstat -ano', findings: 3 },
  password_policy: { label: 'Password Policy', cmd: 'net accounts', findings: 2 },
  processes: { label: 'Running Processes', cmd: 'tasklist /v /fo csv', findings: 0 },
  scheduled_tasks: { label: 'Scheduled Tasks', cmd: 'schtasks /query /fo csv /v', findings: 1 },
  startup: { label: 'Startup Programs', cmd: 'Get-CimInstance Win32_StartupCommand', findings: 0 },
  shares: { label: 'Shared Folders', cmd: 'net share', findings: 0 },
  software: { label: 'Installed Software', cmd: 'Registry Uninstall Inventory', findings: 0 },
  arp_table: { label: 'ARP Table', cmd: 'arp -a', findings: 0 },
  system_info: { label: 'System Info', cmd: 'systeminfo', findings: 0 },
};

export const DEMO_PROFILES = {
  quick: ['users', 'admin_group', 'firewall', 'defender', 'open_ports', 'password_policy'],
  deep: ['processes', 'scheduled_tasks', 'startup', 'shares', 'software', 'arp_table', 'system_info'],
  full: [
    'users', 'admin_group', 'firewall', 'defender', 'open_ports', 'password_policy',
    'processes', 'scheduled_tasks', 'startup', 'shares', 'software', 'arp_table', 'system_info',
  ],
};

export function getDemoDashboardSummary() {
  const counts = { critical: 0, high: 3, medium: 2, low: 5, info: 0 };
  const modules = {};
  Object.keys(DEMO_SCAN.results).forEach((mod) => {
    modules[mod] = {
      finding_count: DEMO_SCAN.findings.filter((f) => f.module === mod).length,
    };
  });

  return {
    has_scan: true,
    scan_id: DEMO_SCAN.id,
    finished_at: DEMO_SCAN.finished_at,
    overall_score: DEMO_SCAN.overall_score,
    overall_label: DEMO_SCAN.overall_label,
    counts,
    modules,
    firewall: DEMO_SCAN.results.firewall.data,
    defender: DEMO_SCAN.results.defender.data,
    users: { total: DEMO_SCAN.results.users.data.total },
    open_ports: { total: DEMO_SCAN.results.open_ports.data.total },
    processes: { total: DEMO_SCAN.results.processes.data.total },
    startup: { total: DEMO_SCAN.results.startup.data.total },
    password_policy: DEMO_SCAN.results.password_policy.data,
    recent_scans: [
      {
        id: 'a1c37ef9cf76',
        scan_type: 'quick',
        status: 'completed',
        started_at: DEMO_SCAN.started_at + 1800,
        overall_score: 57,
        overall_label: 'Fair',
      },
      {
        id: DEMO_SCAN.id,
        scan_type: 'full',
        status: 'completed',
        started_at: DEMO_SCAN.started_at,
        overall_score: DEMO_SCAN.overall_score,
        overall_label: DEMO_SCAN.overall_label,
      },
    ],
  };
}

export function buildDemoHtmlReport() {
  const rows = DEMO_SCAN.findings
    .map(
      (f) => `<tr><td><b>${f.severity.toUpperCase()}</b></td><td>${f.module}</td><td>${f.title}</td><td>${f.description}</td></tr>`,
    )
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Windows Security Audit Report (Demo)</title>
<style>body{font-family:system-ui,sans-serif;background:#0B0F19;color:#E7ECF5;padding:2rem}h1{color:#00FF88}table{width:100%;border-collapse:collapse;margin-top:1rem}th,td{border:1px solid #263042;padding:.6rem;text-align:left;font-size:.9rem}th{background:#141c2e;color:#00C8FF}</style>
</head><body><h1>Windows Security Audit Report (Cloud Demo Snapshot)</h1>
<p>Host: SERENEENIGMA &middot; OS: Microsoft Windows 11 &middot; Score: 54/100 (Fair)</p>
<table><thead><tr><th>Severity</th><th>Module</th><th>Title</th><th>Description</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
}
