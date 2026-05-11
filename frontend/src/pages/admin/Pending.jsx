import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check, X, ChevronDown, ChevronRight, Inbox, RefreshCcw, AlertCircle,
  Briefcase, Star, MailOpen, ClipboardList,
} from 'lucide-react';
import { listSubmissions, approveSubmission, rejectSubmission, getSubmission } from '../../api/submissions.js';
import { extractError } from '../../api/client.js';

const STATUSES = [
  { value: 'pending',  label: 'Pending'  },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

function tone(tier) {
  if (tier === 'Lead')   return 'bg-amber2-50 text-amber2-700';
  if (tier === 'Senior') return 'bg-sage-50 text-sage-700';
  if (tier === 'Mid')    return 'bg-slate2-50 text-slate2-700';
  return 'bg-canvas text-muted';
}

export default function Pending() {
  const [status, setStatus] = useState('pending');
  const [rows, setRows]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState(null);
  const [version, setVersion] = useState(0);
  const [selected, setSelected] = useState(() => new Set());
  const [expanded, setExpanded] = useState(null);
  const [details, setDetails]   = useState({});
  const [rejecting, setRejecting] = useState(null);
  const [busy, setBusy]         = useState(false);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError(null);
    listSubmissions(status)
      .then((d) => { if (!cancelled) { setRows(d.submissions); setSelected(new Set()); } })
      .catch((e) => { if (!cancelled) setError(extractError(e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [status, version]);

  async function toggleExpand(id) {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id);
    if (!details[id]) {
      try {
        const d = await getSubmission(id);
        setDetails((prev) => ({ ...prev, [id]: d }));
      } catch (e) {
        setDetails((prev) => ({ ...prev, [id]: { error: extractError(e) } }));
      }
    }
  }

  function toggleSelect(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === rows.length) setSelected(new Set());
    else setSelected(new Set(rows.map((r) => r.id)));
  }

  async function approve(id) {
    setBusy(true); setError(null);
    try { await approveSubmission(id); refresh(); } catch (e) { setError(extractError(e)); } finally { setBusy(false); }
  }

  async function reject(id, reason) {
    setBusy(true); setError(null);
    try { await rejectSubmission(id, reason); setRejecting(null); refresh(); } catch (e) { setError(extractError(e)); } finally { setBusy(false); }
  }

  async function bulkApprove() {
    setBusy(true); setError(null);
    try {
      for (const id of selected) { await approveSubmission(id); }
      refresh();
    } catch (e) { setError(extractError(e)); } finally { setBusy(false); }
  }

  const pendingCount = useMemo(() => rows.filter((r) => r.status === 'pending').length, [rows]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-muted font-bold">Approval queue</p>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold text-ink tracking-tight">Pending submissions</h1>
          <p className="text-muted mt-1">Showing <span className="font-bold text-ink">{rows.length}</span> {status} submission{rows.length === 1 ? '' : 's'}.</p>
        </div>
        <div className="flex items-center gap-2">
          {status === 'pending' && selected.size > 0 && (
            <button onClick={bulkApprove} disabled={busy} className="clay-btn-primary inline-flex items-center gap-2 text-sm py-2.5">
              <Check className="w-4 h-4" /> Approve {selected.size} selected
            </button>
          )}
          <button onClick={refresh} className="clay-btn inline-flex items-center gap-2 text-sm py-2.5">
            <RefreshCcw className="w-4 h-4" /> Refresh
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {STATUSES.map((s) => {
          const active = status === s.value;
          return (
            <button key={s.value} onClick={() => setStatus(s.value)}
                    className={`clay-chip ${active ? 'bg-ink text-paper' : 'bg-paper text-muted shadow-clay-xs hover:text-ink'}`}>
              {s.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="clay-card-sm bg-amber2-50/70 px-4 py-3 flex items-start gap-3 text-sm text-amber2-700">
          <AlertCircle className="w-4 h-4 mt-0.5" /> {error}
        </div>
      )}

      <div className="clay-card overflow-hidden">
        <div className="px-5 py-3 border-b border-hairline/70 grid grid-cols-[auto_1fr_1.5fr_1fr_auto_auto] gap-3 items-center text-[11px] uppercase tracking-wider text-muted font-bold">
          {status === 'pending' ? (
            <input type="checkbox" checked={selected.size === rows.length && rows.length > 0} onChange={toggleAll} className="h-4 w-4 accent-ink" />
          ) : <span className="w-4" />}
          <span>Name</span>
          <span className="hidden md:block">Department · role</span>
          <span className="hidden md:block">Submitted</span>
          <span className="text-right">Tier</span>
          <span className="text-right">Actions</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-muted text-sm">Loading submissions…</div>
        ) : rows.length === 0 ? (
          <EmptyState status={status} />
        ) : (
          rows.map((r) => {
            const isOpen = expanded === r.id;
            const isPending = r.status === 'pending';
            return (
              <div key={r.id} className="border-b border-hairline/60 last:border-b-0">
                <div className="px-5 py-3 grid grid-cols-[auto_1fr_1.5fr_1fr_auto_auto] gap-3 items-center hover:bg-canvas/40 transition">
                  {isPending ? (
                    <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggleSelect(r.id)} className="h-4 w-4 accent-ink" />
                  ) : <span className="w-4" />}
                  <button onClick={() => toggleExpand(r.id)} className="text-left">
                    <p className="text-sm font-semibold text-ink truncate flex items-center gap-1.5">
                      {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                      {r.name}
                    </p>
                  </button>
                  <p className="text-xs text-muted truncate hidden md:block">
                    {r.department || '—'} · {r.designation || '—'}
                  </p>
                  <p className="text-xs text-muted truncate hidden md:block">
                    {new Date(r.submitted_at).toLocaleString()}
                  </p>
                  <span className={`clay-chip ${tone(r.exp_tier)} ml-auto`}>{r.exp_tier || '—'}</span>
                  <div className="flex items-center gap-1.5 justify-end">
                    {isPending ? (
                      <>
                        <button title="Approve" disabled={busy} onClick={() => approve(r.id)}
                                className="clay-card-sm p-2 hover:shadow-clay text-sage-700 hover:bg-sage-50">
                          <Check className="w-4 h-4" />
                        </button>
                        <button title="Reject" disabled={busy} onClick={() => setRejecting(r)}
                                className="clay-card-sm p-2 hover:shadow-clay text-amber2-700 hover:bg-amber2-50">
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <span className={`clay-chip ${r.status === 'approved' ? 'bg-sage-50 text-sage-700' : 'bg-amber2-50 text-amber2-700'}`}>
                        {r.status}
                      </span>
                    )}
                  </div>
                </div>

                {isOpen && (
                  <ExpandedRow data={details[r.id]} submission={r} />
                )}
              </div>
            );
          })
        )}
      </div>

      {rejecting && (
        <RejectModal
          submission={rejecting}
          onCancel={() => setRejecting(null)}
          onConfirm={(reason) => reject(rejecting.id, reason)}
          busy={busy}
        />
      )}
    </div>
  );
}

function ExpandedRow({ data, submission }) {
  if (!data) return <div className="px-5 py-4 text-sm text-muted">Loading detail…</div>;
  if (data.error) return <div className="px-5 py-4 text-sm text-amber2-700">{data.error}</div>;
  const s = data.submission;
  const custom = data.custom_fields || [];
  return (
    <div className="bg-canvas/30 border-t border-hairline/60 px-5 py-5">
      <div className="grid md:grid-cols-3 gap-5">
        <DetailGroup title="Identity">
          <Detail label="Name"        value={s.name} />
          <Detail label="Designation" value={s.designation} />
          <Detail label="Department"  value={s.department} />
          <Detail label="Manager"     value={s.manager} />
        </DetailGroup>
        <DetailGroup title="Metrics">
          <Detail label="Total exp"   value={`${Number(s.total_exp_yrs ?? 0)} y`} />
          <Detail label="At JFT"      value={`${Number(s.jft_exp_yrs ?? 0)} y`} />
          <Detail label="Comm score"  value={`${Number(s.comm_score ?? 0).toFixed(1)} / 10`} />
          <Detail label="Tier"        value={`${s.exp_tier} · ${s.comm_tier}`} />
        </DetailGroup>
        <DetailGroup title="Work">
          <Detail label="Skills"  value={s.primary_skills} />
          <Detail label="Project" value={s.current_project} />
          {s.photo_path && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted font-bold">Photo</p>
              <img src={`/${s.photo_path}`} alt={s.name} className="h-20 w-20 rounded-clay-sm object-cover mt-1 shadow-clay-xs" />
            </div>
          )}
        </DetailGroup>
      </div>
      {custom.length > 0 && (
        <div className="mt-5 pt-5 border-t border-hairline/60">
          <p className="text-[10px] uppercase tracking-wider text-muted font-bold mb-2">Custom fields</p>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
            {custom.map((c) => <Detail key={c.field_id} label={c.field_label} value={c.value} />)}
          </div>
        </div>
      )}
      {submission.status === 'rejected' && submission.rejection_reason && (
        <p className="mt-4 text-sm text-amber2-700"><span className="font-semibold">Rejection reason:</span> {submission.rejection_reason}</p>
      )}
    </div>
  );
}

function DetailGroup({ title, children }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-widest text-muted font-bold mb-2">{title}</p>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-[11px] uppercase tracking-wider text-muted font-semibold">{label}</span>
      <span className="text-sm font-semibold text-ink text-right truncate">{value || '—'}</span>
    </div>
  );
}

function RejectModal({ submission, onCancel, onConfirm, busy }) {
  const [reason, setReason] = useState('');
  return (
    <>
      <div className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-sm" onClick={onCancel} />
      <div className="fixed inset-0 z-50 grid place-items-center p-4">
        <div className="clay-card p-7 max-w-md w-full animate-fadeUp">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-amber2-50 text-amber2-700 grid place-items-center shadow-clay-xs"><X className="w-5 h-5" /></div>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-muted font-bold">Reject submission</p>
              <h3 className="font-display text-lg font-bold text-ink">{submission.name}</h3>
            </div>
          </div>
          <p className="text-sm text-muted mt-4">Add an optional reason. The submission will be marked <span className="font-semibold text-ink">rejected</span> and won't appear in the directory.</p>
          <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
                    placeholder="Reason (optional)" className="clay-input mt-3 py-3 text-sm" />
          <div className="mt-5 flex items-center justify-end gap-2">
            <button onClick={onCancel} className="clay-btn text-sm py-2.5">Cancel</button>
            <button onClick={() => onConfirm(reason)} disabled={busy} className="clay-btn-primary !bg-amber2-600 text-sm py-2.5 inline-flex items-center gap-2">
              <X className="w-4 h-4" /> {busy ? 'Rejecting…' : 'Confirm reject'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function EmptyState({ status }) {
  const isPending = status === 'pending';
  return (
    <div className="p-12 text-center">
      <div className="h-14 w-14 rounded-2xl bg-canvas grid place-items-center mx-auto shadow-clay-xs">
        {isPending ? <Inbox className="w-6 h-6 text-muted" /> : <MailOpen className="w-6 h-6 text-muted" />}
      </div>
      <h3 className="font-display text-xl font-bold text-ink mt-4">
        {isPending ? 'No pending submissions' : `No ${status} submissions`}
      </h3>
      <p className="text-muted mt-2 max-w-md mx-auto">
        {isPending
          ? 'Share the public submission link — new requests land here for review.'
          : 'Nothing to show in this view.'}
      </p>
    </div>
  );
}
