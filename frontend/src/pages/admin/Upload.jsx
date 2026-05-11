import { useEffect, useRef, useState } from 'react';
import {
  FileSpreadsheet, Upload as UploadIcon, AlertCircle, CheckCircle2, X, ArrowRight,
  Sparkles, Wand2, Columns3, Cpu, Activity, Pause, ListTree, RotateCcw, Scissors, Clock, Send,
} from 'lucide-react';
import { previewExcel, confirmExcel, streamingExtract } from '../../api/upload.js';
import { extractError } from '../../api/client.js';

const REQUIRED = ['name', 'designation', 'department', 'manager', 'total_exp_yrs', 'jft_exp_yrs', 'comm_score', 'primary_skills', 'current_project'];

export default function Upload() {
  const [stage, setStage]     = useState('idle'); // idle | running | preview | done
  const [file, setFile]       = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError]     = useState(null);
  const [busy, setBusy]       = useState(false);
  const [confirmed, setConfirmed] = useState(0);
  const [dragOver, setDragOver]   = useState(false);
  const [useAi, setUseAi]         = useState(true);
  const [events, setEvents]       = useState([]);
  const [startedAt, setStartedAt] = useState(null);
  const cancelRef = useRef(null);
  const fileRef = useRef();

  useEffect(() => () => { try { cancelRef.current?.(); } catch {} }, []);

  function reset() {
    try { cancelRef.current?.(); } catch {}
    cancelRef.current = null;
    setFile(null); setPreview(null); setError(null); setStage('idle');
    setConfirmed(0); setEvents([]); setStartedAt(null);
  }

  async function onFile(f) {
    if (!f) return;
    setError(null);
    if (!/\.xlsx$/i.test(f.name)) { setError('Please choose an .xlsx file.'); return; }
    if (f.size > 5 * 1024 * 1024) { setError('File is too large (max 5 MB).'); return; }
    setFile(f);
    setStage('running');
    setStartedAt(Date.now());
    setEvents([{ type: 'queued', fileName: f.name, fileSize: f.size, useAi, ts: Date.now() }]);

    try {
      const { cancel } = await streamingExtract(f, {
        useAi,
        onEvent: (evt) => {
          if (evt.type === '__closed__') return;
          setEvents((prev) => [...prev, evt]);
          if (evt.type === 'complete') {
            setPreview(evt.payload);
            setStage('preview');
          } else if (evt.type === 'error') {
            setError(evt.error);
            setStage('idle');
          }
        },
      });
      cancelRef.current = cancel;
    } catch (e) {
      setError(extractError(e));
      setStage('idle');
    }
  }

  async function commit() {
    if (!preview?.token) return;
    setBusy(true); setError(null);
    try {
      const r = await confirmExcel(preview.token);
      setConfirmed(r.inserted);
      setStage('done');
    } catch (e) {
      setError(extractError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-muted font-bold">Bulk import</p>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold text-ink tracking-tight">Upload Excel</h1>
          <p className="text-muted mt-1">Pick a parser, drop your <code className="clay-chip bg-paper text-ink shadow-clay-xs text-[11px]">.xlsx</code>, watch the live log, review the preview, then commit.</p>
        </div>
      </div>

      {error && (
        <div className="clay-card-sm bg-amber2-50/70 px-4 py-3 flex items-start gap-3 text-sm text-amber2-700">
          <AlertCircle className="w-4 h-4 mt-0.5" /> {error}
        </div>
      )}

      {stage === 'idle' && (
        <>
          <ParserToggle useAi={useAi} setUseAi={setUseAi} />

          <div
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); onFile(e.dataTransfer.files?.[0]); }}
            className={`clay-card p-12 text-center cursor-pointer transition ${dragOver ? 'shadow-clay-press' : ''}`}
          >
            <div className="h-16 w-16 rounded-2xl grid place-items-center mx-auto shadow-clay-xs"
                 style={{ background: useAi ? 'linear-gradient(135deg, #EDF3EF, #E9EDF4)' : '#EEF0F5' }}>
              {useAi ? <Wand2 className="w-7 h-7 text-sage-700" /> : <FileSpreadsheet className="w-7 h-7 text-muted" />}
            </div>
            <h3 className="font-display text-xl font-bold text-ink mt-4">Drop your .xlsx here</h3>
            <p className="text-muted mt-1">or click to browse — max 5 MB</p>
            <input ref={fileRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                   className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          </div>

          {!useAi && (
            <div className="clay-card-sm p-5">
              <p className="text-[11px] uppercase tracking-widest text-muted font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Strict mode · expected columns
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {REQUIRED.map((c) => <span key={c} className="clay-chip bg-paper text-ink shadow-clay-xs font-mono text-[11px]">{c}</span>)}
              </div>
              <p className="text-xs text-muted mt-4">Column names must match exactly. Tiers (exp_tier, comm_tier) are auto-calculated.</p>
            </div>
          )}
          {useAi && (
            <div className="clay-card-sm p-5">
              <p className="text-[11px] uppercase tracking-widest text-muted font-bold flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5" /> AI mode · powered by Groq
              </p>
              <p className="text-sm text-ink mt-2">Drop a sheet with <em>any</em> column layout — Groq (Llama 3.3 70b) maps the columns, normalises numeric fields, and flags rows it had to skip.</p>
              <div className="mt-3 grid sm:grid-cols-3 gap-3 text-xs">
                <Hint title="Smart column mapping" body='"Full Name" → name · "Tenure (yrs)" → total_exp_yrs · "Score /5" auto-scales to /10.' />
                <Hint title="Batched + rate-aware" body="20 rows per call. Groq's TPM headers throttle the next call automatically." />
                <Hint title="Live progress log" body="You'll see every batch, throttle, and retry as it happens — no silent waits." />
              </div>
            </div>
          )}
        </>
      )}

      {stage === 'running' && (
        <RunningPanel events={events} fileName={file?.name} useAi={useAi} startedAt={startedAt} onCancel={reset} />
      )}

      {stage === 'preview' && preview && (
        <PreviewPanel preview={preview} fileName={file?.name} events={events} startedAt={startedAt}
                      onCancel={reset} onCommit={commit} busy={busy} />
      )}

      {stage === 'done' && (
        <div className="clay-card p-10 text-center">
          <div className="h-16 w-16 rounded-full bg-sage-50 text-sage-600 grid place-items-center mx-auto shadow-clay-sm">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="font-display text-2xl md:text-3xl font-extrabold text-ink mt-4">Imported {confirmed} {confirmed === 1 ? 'employee' : 'employees'}.</h2>
          <p className="text-muted mt-2">They're already visible in the dashboard.</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a href="/admin/dashboard" className="clay-btn-primary inline-flex items-center gap-2">View dashboard <ArrowRight className="w-4 h-4" /></a>
            <button onClick={reset} className="clay-btn inline-flex items-center gap-2"><UploadIcon className="w-4 h-4" /> Upload another</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────── Sub-views ───────────── */

function RunningPanel({ events, fileName, useAi, startedAt, onCancel }) {
  const lastEvent = events[events.length - 1];
  const totalBatches = events.find((e) => e.type === 'plan')?.batches || null;
  const lastBatch = [...events].reverse().find((e) => e.type === 'batch_done' || e.type === 'batch_start');
  const currentBatch = lastBatch?.batch || 0;
  const pct = totalBatches ? Math.min(100, Math.round(((events.filter((e) => e.type === 'batch_done').length) / totalBatches) * 100)) : 0;
  const elapsed = startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0;
  const [, setTick] = useState(0);
  useEffect(() => { const id = setInterval(() => setTick((n) => n + 1), 1000); return () => clearInterval(id); }, []);

  const extractedSoFar = events.filter((e) => e.type === 'batch_done').reduce((s, e) => s + (e.extracted || 0), 0);
  const tokensSoFar    = events.filter((e) => e.type === 'batch_done').reduce((s, e) => s + (e.tokensInBatch || 0), 0);

  return (
    <div className="space-y-5">
      <div className="clay-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`h-12 w-12 rounded-2xl grid place-items-center shadow-clay-sm ${useAi ? 'bg-sage-50 text-sage-700' : 'bg-slate2-50 text-slate2-700'}`}>
              <Activity className="w-5 h-5 animate-shimmer" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-widest text-muted font-bold">Live processing</p>
              <p className="font-display text-lg font-bold text-ink truncate">{fileName || 'Extracting…'}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="clay-chip bg-paper text-ink shadow-clay-xs">{useAi ? 'AI · Groq' : 'Strict'}</span>
            {totalBatches && <span className="clay-chip bg-paper text-ink shadow-clay-xs">Batch {currentBatch}/{totalBatches}</span>}
            <span className="clay-chip bg-paper text-ink shadow-clay-xs"><Clock className="w-3 h-3 mr-1 inline" />{elapsed}s</span>
            <button onClick={onCancel} className="clay-btn text-sm py-2 px-3 inline-flex items-center gap-1.5 ml-2"><X className="w-3.5 h-3.5" /> Cancel</button>
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-xs text-muted mb-1.5">
            <span className="font-semibold text-ink">{pct}% complete</span>
            <span>{extractedSoFar} rows extracted · {tokensSoFar.toLocaleString()} tokens</span>
          </div>
          <div className="h-2 rounded-full bg-canvas overflow-hidden shadow-clay-press">
            <div className="h-full rounded-full bg-gradient-to-r from-sage-400 to-slate2-400 transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      <EventTimeline events={events} live />
    </div>
  );
}

function PreviewPanel({ preview, fileName, events, startedAt, onCancel, onCommit, busy }) {
  const elapsed = startedAt ? ((Date.now() - startedAt) / 1000).toFixed(1) : null;
  return (
    <div className="space-y-5">
      <div className="clay-card p-5 flex flex-wrap items-center gap-3">
        <div className={`h-10 w-10 rounded-2xl ${preview.source === 'ai' ? 'bg-sage-50 text-sage-700' : 'bg-slate2-50 text-slate2-700'} grid place-items-center shadow-clay-xs`}>
          {preview.source === 'ai' ? <Wand2 className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-ink flex flex-wrap items-center gap-2">
            {fileName}
            <span className={`clay-chip ${preview.source === 'ai' ? 'bg-sage-50 text-sage-700' : 'bg-slate2-50 text-slate2-700'}`}>
              {preview.source === 'ai' ? 'AI extraction' : 'Strict columns'}
            </span>
          </p>
          <p className="text-xs text-muted mt-0.5">
            {preview.total_rows} rows ready · {preview.warnings?.length || 0} warnings
            {preview.source === 'ai' && preview.model && <> · {preview.model}</>}
            {preview.batches && <> · {preview.batches} batch{preview.batches === 1 ? '' : 'es'}</>}
            {preview.tokens_used && <> · {preview.tokens_used.total_tokens.toLocaleString()} tokens</>}
            {elapsed && <> · {elapsed}s</>}
          </p>
        </div>
        <button onClick={onCancel} className="clay-btn text-sm py-2.5 inline-flex items-center gap-2"><X className="w-4 h-4" /> Cancel</button>
        <button onClick={onCommit} disabled={busy} className="clay-btn-primary text-sm py-2.5 inline-flex items-center gap-2">
          {busy ? 'Importing…' : <>Import {preview.total_rows} rows <ArrowRight className="w-4 h-4" /></>}
        </button>
      </div>

      <EventTimeline events={events} collapsedDefault />

      {preview.warnings?.length > 0 && (
        <div className="clay-card p-5">
          <p className="text-[11px] uppercase tracking-widest text-muted font-bold mb-3">Warnings ({preview.warnings.length})</p>
          <ul className="space-y-1.5 text-sm text-amber2-700 max-h-48 overflow-y-auto scrollbar-thin">
            {preview.warnings.map((w, i) => (
              <li key={i} className="flex items-start gap-2">
                <AlertCircle className="w-3.5 h-3.5 mt-1 shrink-0" />
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="clay-card overflow-hidden">
        <div className="px-5 py-3 border-b border-hairline/70 text-[11px] uppercase tracking-wider text-muted font-bold">
          Preview · first {preview.preview.length} rows (of {preview.total_rows})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-canvas/40 text-[11px] uppercase tracking-wider text-muted">
                {REQUIRED.map((c) => <th key={c} className="px-4 py-2 text-left font-bold whitespace-nowrap">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {preview.preview.map((r, i) => (
                <tr key={i} className="border-t border-hairline/60">
                  {REQUIRED.map((c) => (
                    <td key={c} className="px-4 py-2 text-ink whitespace-nowrap max-w-[260px] truncate">{r[c] ?? '—'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function EventTimeline({ events, live = false, collapsedDefault = false }) {
  const [collapsed, setCollapsed] = useState(collapsedDefault);
  const scrollRef = useRef(null);
  useEffect(() => { if (live && scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [events, live]);

  const visibleEvents = events.filter((e) => e.type !== '__closed__' && e.type !== '__end__');

  return (
    <div className="clay-card overflow-hidden">
      <button onClick={() => setCollapsed((c) => !c)} className="w-full px-5 py-3 border-b border-hairline/70 flex items-center justify-between text-left">
        <p className="text-[11px] uppercase tracking-widest text-muted font-bold flex items-center gap-1.5">
          <ListTree className="w-3.5 h-3.5" /> Live extraction log · {visibleEvents.length} event{visibleEvents.length === 1 ? '' : 's'}
        </p>
        <span className="text-xs font-semibold text-muted">{collapsed ? 'Show' : 'Hide'}</span>
      </button>
      {!collapsed && (
        <div ref={scrollRef} className="max-h-80 overflow-y-auto scrollbar-thin">
          <ul className="divide-y divide-hairline/40">
            {visibleEvents.map((e, i) => <EventRow key={i} event={e} index={i} />)}
            {visibleEvents.length === 0 && <li className="px-5 py-6 text-sm text-muted">Waiting for first event…</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

function EventRow({ event: e, index }) {
  const t = new Date(e.ts || Date.now()).toLocaleTimeString();
  const cfg = eventCfg(e);
  return (
    <li className="px-5 py-2.5 flex items-start gap-3 text-sm">
      <span className="text-[10px] font-mono text-muted shrink-0 mt-0.5 w-12 tabular-nums">{String(index + 1).padStart(3, '0')}</span>
      <span className="text-[10px] font-mono text-muted shrink-0 mt-0.5 tabular-nums">{t}</span>
      <span className={`h-6 w-6 rounded-lg ${cfg.tone} grid place-items-center shrink-0 shadow-clay-xs`}>
        <cfg.icon className="w-3.5 h-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-ink font-semibold text-[13px]">{cfg.title}</p>
        {cfg.detail && <p className="text-muted text-[12px] mt-0.5">{cfg.detail}</p>}
      </div>
    </li>
  );
}

function eventCfg(e) {
  switch (e.type) {
    case 'queued':      return { icon: UploadIcon,    tone: 'bg-slate2-50 text-slate2-700', title: 'Job queued',           detail: `${e.fileName} · ${fmtBytes(e.fileSize)} · ${e.useAi ? 'AI mode' : 'Strict mode'}` };
    case 'parse':       return { icon: FileSpreadsheet, tone: 'bg-slate2-50 text-slate2-700', title: 'Sheet parsed',         detail: `"${e.sheetName}" — ${e.totalRows} rows discovered` };
    case 'plan':        return { icon: ListTree,      tone: 'bg-slate2-50 text-slate2-700', title: 'Extraction plan',       detail: `${e.batches} batch${e.batches === 1 ? '' : 'es'} × ${e.batchSize} rows · model ${e.model}` };
    case 'batch_start': return { icon: Send,          tone: 'bg-slate2-50 text-slate2-700', title: `Batch ${e.batch}/${e.totalBatches} → Groq`, detail: `${e.rows} rows in this slice` };
    case 'batch_done':  return { icon: CheckCircle2,  tone: 'bg-sage-50 text-sage-700',     title: `Batch ${e.batch}/${e.totalBatches} ← extracted`,
                                  detail: `${e.extracted} rows extracted${e.skipped ? `, ${e.skipped} skipped` : ''} · ${e.tokensInBatch?.toLocaleString() || 0} tokens${e.tokensRemaining !== null ? ` · ${Math.round(e.tokensRemaining).toLocaleString()} tokens remaining in TPM window` : ''}` };
    case 'throttle':    return { icon: Pause,         tone: 'bg-amber2-50 text-amber2-700', title: `Throttling ${e.waitSeconds.toFixed(1)}s`, detail: `${e.reason} · need ~${e.need.toLocaleString()}, have ${Math.round(e.have).toLocaleString()}` };
    case 'retry':       return { icon: RotateCcw,     tone: 'bg-amber2-50 text-amber2-700', title: `Retrying batch ${e.batch}`, detail: `Attempt ${e.attempt} · waiting ${e.waitSeconds.toFixed(1)}s (429 rate limit)` };
    case 'shrink':      return { icon: Scissors,      tone: 'bg-amber2-50 text-amber2-700', title: `Shrinking batch ${e.batch}`, detail: `${e.from} → ${e.to} rows (413 too large)` };
    case 'complete':    return { icon: CheckCircle2,  tone: 'bg-sage-50 text-sage-700',     title: 'Extraction complete',  detail: `${e.payload?.total_rows ?? '?'} rows · ${e.payload?.batches || 1} batch${(e.payload?.batches || 1) === 1 ? '' : 'es'} · ${e.payload?.tokens_used?.total_tokens?.toLocaleString() || 0} tokens` };
    case 'error':       return { icon: AlertCircle,   tone: 'bg-amber2-50 text-amber2-700', title: 'Error',                detail: e.error };
    default:            return { icon: Activity,      tone: 'bg-canvas text-muted',         title: e.type,                 detail: '' };
  }
}

function fmtBytes(n) {
  if (!n) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function ParserToggle({ useAi, setUseAi }) {
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <button type="button" onClick={() => setUseAi(true)} className={`clay-card p-5 text-left transition relative overflow-hidden ${useAi ? '' : 'opacity-70 hover:opacity-90'}`}>
        {useAi && <span className="absolute top-4 right-4 clay-chip bg-sage-50 text-sage-700 text-[10px]">Selected</span>}
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-2xl bg-sage-50 text-sage-700 grid place-items-center shadow-clay-xs"><Wand2 className="w-5 h-5" /></div>
          <div className="min-w-0">
            <p className="font-display text-lg font-bold text-ink">AI extraction</p>
            <p className="text-xs text-muted">Groq · Llama 3.3 70b · streamed log</p>
          </div>
        </div>
        <p className="text-sm text-muted mt-3 leading-relaxed">Any column layout. Maps "Full Name" → name, "Tenure (yrs)" → total_exp_yrs, normalises scales, and skips rows it can't read.</p>
      </button>

      <button type="button" onClick={() => setUseAi(false)} className={`clay-card p-5 text-left transition relative overflow-hidden ${!useAi ? '' : 'opacity-70 hover:opacity-90'}`}>
        {!useAi && <span className="absolute top-4 right-4 clay-chip bg-slate2-50 text-slate2-700 text-[10px]">Selected</span>}
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-2xl bg-slate2-50 text-slate2-700 grid place-items-center shadow-clay-xs"><Columns3 className="w-5 h-5" /></div>
          <div className="min-w-0">
            <p className="font-display text-lg font-bold text-ink">Strict columns</p>
            <p className="text-xs text-muted">Deterministic · no API call</p>
          </div>
        </div>
        <p className="text-sm text-muted mt-3 leading-relaxed">Requires exact column names. Fastest, works offline, scales to any file size up to 5 MB.</p>
      </button>
    </div>
  );
}

function Hint({ title, body }) {
  return (
    <div className="clay-card-sm p-3">
      <p className="font-semibold text-ink text-[11px] uppercase tracking-wider">{title}</p>
      <p className="text-muted text-[11px] mt-1 leading-relaxed">{body}</p>
    </div>
  );
}
