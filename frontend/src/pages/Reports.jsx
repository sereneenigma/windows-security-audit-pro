import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FileText, FileJson, FileSpreadsheet, FileCode, Eye, X, Download, ShieldAlert,
} from 'lucide-react';
import GlassCard from '../components/GlassCard';
import ScoreGauge from '../components/ScoreGauge';
import SeverityBadge from '../components/SeverityBadge';
import { api, downloadDemoReport, getDemoReportContent, isCloudDemoActive } from '../lib/api';

const FORMATS = [
  { key: 'pdf', label: 'PDF', icon: FileText },
  { key: 'html', label: 'HTML', icon: FileCode },
  { key: 'json', label: 'JSON', icon: FileJson },
  { key: 'csv', label: 'CSV', icon: FileSpreadsheet },
];

const PREVIEW_TABS = [
  { key: 'summary', label: 'Summary' },
  { key: 'pdf', label: 'PDF' },
  { key: 'html', label: 'HTML' },
  { key: 'json', label: 'JSON' },
  { key: 'csv', label: 'CSV' },
];

export default function Reports() {
  const [params, setParams] = useSearchParams();
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewingScanId, setViewingScanId] = useState(() => params.get('view') || null);

  useEffect(() => {
    api.scanHistory(100)
      .then((res) => setScans(res.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const viewParam = params.get('view');
    if (viewParam) setViewingScanId(viewParam);
  }, [params]);

  const openViewer = (scanId) => {
    setViewingScanId(scanId);
    setParams({ view: scanId }, { replace: true });
  };

  const closeViewer = () => {
    setViewingScanId(null);
    if (params.get('view')) setParams({}, { replace: true });
  };

  return (
    <>
      <GlassCard title="Scan Reports" icon={FileText} accent="green">
        {loading ? (
          <div className="text-dim font-mono text-sm py-12 text-center">Loading scan reports…</div>
        ) : scans.length === 0 ? (
          <div className="text-dim font-mono text-sm py-12 text-center">No scans recorded yet — run an audit first.</div>
        ) : (
          <div className="space-y-2">
            {scans.map((s) => (
              <div key={s.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg surface-sub">
                <div className="font-mono text-xs">
                  <div className="text-strong text-sm">
                    {s.scan_type.toUpperCase()} scan &middot; <span className="text-muted">{s.id}</span>
                  </div>
                  <div className="text-dim mt-0.5">
                    {new Date(s.started_at * 1000).toLocaleString()} &middot;
                    <span className={s.status === 'completed' ? ' text-glow-green' : s.status === 'failed' ? ' text-glow-red' : ' text-glow-orange'}>
                      {' '}{s.status}
                    </span>
                    {s.overall_score != null && <> &middot; score {s.overall_score}/100 ({s.overall_label})</>}
                  </div>
                </div>
                {s.status === 'completed' && (
                  <div className="flex gap-1.5 flex-wrap">
                    <button
                      onClick={() => openViewer(s.id)}
                      className="btn-neon !py-1.5 !px-3 text-[11px] flex items-center gap-1.5"
                    >
                      <Eye size={13} /> View
                    </button>
                    {FORMATS.map(({ key, label, icon: Icon }) => (
                      isCloudDemoActive() ? (
                        <button
                          key={key}
                          onClick={() => {
                            if (key === 'pdf') openViewer(s.id);
                            else downloadDemoReport(s.id, key);
                          }}
                          className="btn-ghost !py-1.5 !px-2.5 text-[11px] flex items-center gap-1"
                        >
                          <Icon size={12} /> {label}
                        </button>
                      ) : (
                        <a key={key} href={api.reportUrl(s.id, key)} className="btn-ghost !py-1.5 !px-2.5 text-[11px] flex items-center gap-1">
                          <Icon size={12} /> {label}
                        </a>
                      )
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {viewingScanId && (
        <ReportViewerModal scanId={viewingScanId} onClose={closeViewer} />
      )}
    </>
  );
}

function ReportViewerModal({ scanId, onClose }) {
  const [tab, setTab] = useState('summary');
  const [scan, setScan] = useState(null);
  const [rawText, setRawText] = useState('');
  const [htmlContent, setHtmlContent] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    setLoading(true);
    setError('');
    api.getScan(scanId)
      .then((res) => setScan(res?.scan || res))
      .catch((e) => setError(e.message || 'Failed to load report'))
      .finally(() => setLoading(false));
  }, [scanId]);

  useEffect(() => {
    let active = true;
    let objectUrl = '';

    if (tab === 'summary') return undefined;

    setPreviewLoading(true);
    if (isCloudDemoActive()) {
      if (tab === 'pdf') {
        setPreviewLoading(false);
        return undefined;
      }
      const txt = getDemoReportContent(tab);
      if (tab === 'html') setHtmlContent(txt);
      else setRawText(txt);
      setPreviewLoading(false);
      return undefined;
    }

    if (tab === 'pdf') {
      fetch(api.reportViewUrl(scanId, 'pdf'))
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('Failed to load PDF preview'))))
        .then((buf) => {
          if (!active) return;
          objectUrl = URL.createObjectURL(new Blob([buf], { type: 'application/pdf' }));
          setPdfUrl(objectUrl);
        })
        .catch((e) => active && setError(e.message))
        .finally(() => active && setPreviewLoading(false));
    } else if (tab === 'html') {
      fetch(api.reportViewUrl(scanId, 'html'))
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error('Failed to load HTML preview'))))
        .then((txt) => active && setHtmlContent(txt))
        .catch((e) => active && setError(e.message))
        .finally(() => active && setPreviewLoading(false));
    } else {
      setRawText('Loading…');
      fetch(api.reportViewUrl(scanId, tab))
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error('Failed to load preview'))))
        .then((txt) => active && setRawText(txt))
        .catch((e) => active && setRawText(`Error: ${e.message}`))
        .finally(() => active && setPreviewLoading(false));
    }

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [scanId, tab]);

  const findings = scan?.findings || [];
  const sysInfo = scan?.results?.system_info?.data || {};
  const counts = ['critical', 'high', 'medium', 'low', 'info'].reduce((acc, sev) => {
    acc[sev] = findings.filter((f) => f.severity === sev).length;
    return acc;
  }, {});

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="glass w-full max-w-5xl h-[88vh] rounded-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[var(--glass-border)]">
          <div>
            <div className="font-mono text-sm font-bold text-strong flex items-center gap-2">
              <FileText size={16} className="text-glow-green" />
              Audit Report Preview &middot; <span className="text-glow-blue">{scanId}</span>
            </div>
            {scan && (
              <div className="font-mono text-[11px] text-dim mt-0.5">
                {String(scan.scan_type || '').toUpperCase()} scan &middot; {new Date(scan.started_at * 1000).toLocaleString()}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {FORMATS.map(({ key, label }) => (
              isCloudDemoActive() ? (
                key !== 'pdf' && (
                  <button
                    key={key}
                    onClick={() => downloadDemoReport(scanId, key)}
                    className="btn-ghost !py-1.5 !px-2.5 text-[11px] flex items-center gap-1"
                  >
                    <Download size={12} /> {label}
                  </button>
                )
              ) : (
                <a
                  key={key}
                  href={api.reportUrl(scanId, key)}
                  className="btn-ghost !py-1.5 !px-2.5 text-[11px] flex items-center gap-1"
                >
                  <Download size={12} /> {label}
                </a>
              )
            ))}
            <button onClick={onClose} className="btn-ghost !p-1.5" aria-label="Close preview">
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 px-5 py-2.5 border-b border-[var(--glass-border)] bg-[var(--surface-sub)]">
          {PREVIEW_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => { setError(''); setTab(t.key); }}
              className={`font-mono text-xs px-3 py-1.5 rounded-lg border transition-colors cursor-pointer
                ${tab === t.key
                  ? 'border-[#00FF88]/50 text-glow-green bg-[#00FF88]/10'
                  : 'border-transparent text-muted hover:text-strong'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-auto p-5">
          {error ? (
            <div className="text-glow-red font-mono text-sm text-center py-12">{error}</div>
          ) : tab === 'summary' ? (
            loading || !scan ? (
              <div className="text-dim font-mono text-sm text-center py-12">Loading report…</div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                  <div className="flex flex-col items-center justify-center p-4 rounded-xl surface-sub">
                    <ScoreGauge score={scan.overall_score || 0} label={scan.overall_label || ''} size={150} />
                  </div>

                  <div className="md:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl surface-sub">
                      <div className="font-mono text-[10px] text-dim uppercase">Host</div>
                      <div className="font-mono text-xs text-strong mt-1">{sysInfo.hostname || 'Local Windows Host'}</div>
                    </div>
                    <div className="p-3 rounded-xl surface-sub">
                      <div className="font-mono text-[10px] text-dim uppercase">Operating System</div>
                      <div className="font-mono text-xs text-strong mt-1">{sysInfo.os_name || 'Microsoft Windows'}</div>
                    </div>
                    <div className="p-3 rounded-xl surface-sub">
                      <div className="font-mono text-[10px] text-dim uppercase">Total Findings</div>
                      <div className="font-mono text-sm text-glow-blue font-bold mt-1">{findings.length}</div>
                    </div>
                    {Object.entries(counts).map(([sev, count]) => (
                      <div key={sev} className="p-3 rounded-xl surface-sub flex items-center justify-between">
                        <SeverityBadge severity={sev} />
                        <span className="font-mono text-sm font-bold text-strong">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-mono text-xs uppercase tracking-wider text-glow-orange flex items-center gap-1.5 mb-3">
                    <ShieldAlert size={14} /> Security Findings ({findings.length})
                  </h4>
                  {findings.length === 0 ? (
                    <div className="p-6 rounded-xl surface-sub text-center font-mono text-xs text-glow-green">
                      No security findings recorded for this scan.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {findings.map((f, idx) => (
                        <div key={idx} className="p-3 rounded-xl surface-sub">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <SeverityBadge severity={f.severity} />
                            <span className="font-mono text-[11px] text-glow-blue uppercase">{f.module}</span>
                            <span className="font-mono text-xs font-semibold text-strong">{f.title}</span>
                          </div>
                          <div className="font-mono text-xs text-muted leading-relaxed">{f.description}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          ) : previewLoading ? (
            <div className="text-dim font-mono text-sm text-center py-12">Loading {tab.toUpperCase()} preview…</div>
          ) : tab === 'pdf' ? (
            isCloudDemoActive() ? (
              <div className="p-8 rounded-xl surface-sub text-center font-mono text-xs text-muted space-y-2">
                <div className="text-glow-blue font-semibold">PDF Rendering Requires Local Backend</div>
                <div>Switch to the <b>Summary</b>, <b>HTML</b>, <b>JSON</b>, or <b>CSV</b> tabs above to preview this report in Cloud Demo mode.</div>
              </div>
            ) : (
              <iframe
                title="PDF Report Preview"
                src={pdfUrl}
                className="w-full h-full min-h-[500px] rounded-xl border border-[var(--glass-border)] bg-white"
              />
            )
          ) : tab === 'html' ? (
            <iframe
              title="HTML Report Preview"
              srcDoc={htmlContent}
              className="w-full h-full min-h-[500px] rounded-xl border border-[var(--glass-border)] bg-[#0B0F19]"
            />
          ) : (
            <pre className="p-4 rounded-xl bg-[#060A11] border border-[var(--glass-border)] text-[#B7F5CE] font-mono text-xs overflow-auto h-full whitespace-pre-wrap break-words">
              {rawText}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
