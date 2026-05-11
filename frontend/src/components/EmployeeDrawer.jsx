import { useEffect, useState } from 'react';
import { X, Briefcase, Star, BadgeCheck, Trash2, Pencil, Save, AlertCircle, GraduationCap, Layers } from 'lucide-react';
import { fetchEmployee, updateEmployee, deleteEmployee } from '../api/employees.js';
import { extractError } from '../api/client.js';

function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((s) => s[0]).join('').toUpperCase();
}

function avatarTone(tier) {
  if (tier === 'Lead')   return 'from-amber2-100 to-amber2-200 text-amber2-700';
  if (tier === 'Senior') return 'from-sage-100 to-sage-200 text-sage-700';
  return 'from-slate2-100 to-slate2-200 text-slate2-700';
}

function TierBadge({ value }) {
  const map = {
    Lead:   'bg-amber2-50 text-amber2-700',
    Senior: 'bg-sage-50  text-sage-700',
    Mid:    'bg-slate2-50 text-slate2-700',
    Junior: 'bg-canvas   text-muted',
  };
  return <span className={`clay-chip ${map[value] || map.Mid}`}>{value || '—'}</span>;
}

function CommBadge({ value }) {
  const map = {
    Excellent:  'bg-sage-50 text-sage-700',
    Strong:     'bg-slate2-50 text-slate2-700',
    Good:       'bg-amber2-50 text-amber2-700',
    Developing: 'bg-canvas text-muted',
  };
  return <span className={`clay-chip ${map[value] || map.Good}`}>{value || '—'}</span>;
}

export default function EmployeeDrawer({ employeeId, open, onClose, onChanged }) {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft]   = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open || !employeeId) return;
    let cancelled = false;
    setLoading(true); setError(null); setEditing(false); setConfirmDelete(false);
    fetchEmployee(employeeId)
      .then((d) => { if (!cancelled) { setData(d); setDraft({ ...d.employee }); } })
      .catch((e) => { if (!cancelled) setError(extractError(e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [open, employeeId]);

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose(); }
    if (open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  async function save() {
    if (!draft) return;
    setSaving(true); setError(null);
    try {
      const numOrNull = (v) => v === '' || v === null || v === undefined ? null : Number(v);
      const patch = {
        name: draft.name,
        designation: draft.designation || null,
        department:  draft.department  || null,
        manager:     draft.manager     || null,
        total_exp_yrs: numOrNull(draft.total_exp_yrs),
        jft_exp_yrs:   numOrNull(draft.jft_exp_yrs),
        comm_score:    numOrNull(draft.comm_score),
        primary_skills: draft.primary_skills || null,
        current_project: draft.current_project || null,
      };
      const res = await updateEmployee(employeeId, patch);
      setData(res);
      setDraft({ ...res.employee });
      setEditing(false);
      onChanged?.();
    } catch (e) {
      setError(extractError(e));
    } finally {
      setSaving(false);
    }
  }

  async function doDelete() {
    setSaving(true); setError(null);
    try {
      await deleteEmployee(employeeId);
      onChanged?.();
      onClose();
    } catch (e) {
      setError(extractError(e));
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-sm animate-fadeUp" onClick={onClose} />
      <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-lg p-4 md:p-6 animate-fadeUp">
        <div className="clay-card h-full overflow-hidden flex flex-col">
          <div className="p-5 md:p-6 border-b border-hairline/70 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-widest text-muted font-bold">Game-card profile</p>
              <h2 className="font-display text-xl font-bold text-ink truncate">{data?.employee?.name || (loading ? 'Loading…' : 'Profile')}</h2>
            </div>
            <button onClick={onClose} className="p-2 rounded-clay-sm text-muted hover:text-ink hover:bg-canvas" aria-label="Close">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-6 scrollbar-thin">
            {error && (
              <div className="clay-card-sm bg-amber2-50/70 px-4 py-3 flex items-start gap-3 text-sm text-amber2-700">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {loading || !data ? (
              <Skeleton />
            ) : editing ? (
              <EditForm draft={draft} setDraft={setDraft} />
            ) : (
              <ProfileBody data={data} />
            )}
          </div>

          <footer className="p-5 md:p-6 border-t border-hairline/70 flex flex-wrap items-center gap-2 justify-between">
            {confirmDelete ? (
              <>
                <p className="text-sm font-semibold text-ink">Delete this record permanently?</p>
                <div className="flex gap-2">
                  <button onClick={() => setConfirmDelete(false)} className="clay-btn text-sm py-2.5">Cancel</button>
                  <button onClick={doDelete} disabled={saving} className="clay-btn-primary !bg-amber2-600 text-sm py-2.5 inline-flex items-center gap-2">
                    <Trash2 className="w-4 h-4" /> {saving ? 'Deleting…' : 'Confirm delete'}
                  </button>
                </div>
              </>
            ) : editing ? (
              <>
                <button onClick={() => { setEditing(false); setDraft({ ...data.employee }); }} className="clay-btn text-sm py-2.5">Cancel</button>
                <button onClick={save} disabled={saving} className="clay-btn-primary text-sm py-2.5 inline-flex items-center gap-2">
                  <Save className="w-4 h-4" /> {saving ? 'Saving…' : 'Save changes'}
                </button>
              </>
            ) : (
              <>
                <button onClick={() => setConfirmDelete(true)} className="clay-btn text-sm py-2.5 inline-flex items-center gap-2 text-amber2-700">
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
                <button onClick={() => setEditing(true)} className="clay-btn-primary text-sm py-2.5 inline-flex items-center gap-2">
                  <Pencil className="w-4 h-4" /> Edit
                </button>
              </>
            )}
          </footer>
        </div>
      </aside>
    </>
  );
}

function ProfileBody({ data }) {
  const e = data.employee;
  const custom = data.custom_fields || [];
  const photo = e.photo_path ? `/${e.photo_path}` : null;

  return (
    <>
      <div className="flex items-start gap-4 relative">
        {photo ? (
          <img src={photo} alt={e.name}
               className="h-24 w-24 rounded-2xl object-cover shadow-clay-sm"
               onError={(ev) => { ev.currentTarget.style.display = 'none'; }} />
        ) : (
          <div className={`h-24 w-24 rounded-2xl bg-gradient-to-br ${avatarTone(e.exp_tier)} grid place-items-center font-display font-extrabold text-2xl shadow-clay-sm`}>
            {initials(e.name)}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-widest text-muted font-bold">{e.department || '—'} · reports to {e.manager || '—'}</p>
          <h3 className="font-display text-2xl md:text-3xl font-extrabold text-ink leading-tight mt-1">{e.name}</h3>
          <p className="text-muted font-semibold mt-0.5">{e.designation || '—'}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <TierBadge value={e.exp_tier} />
            <CommBadge value={e.comm_tier} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Total exp"   value={`${Number(e.total_exp_yrs ?? 0)} y`} />
        <Stat label="At JFT"      value={`${Number(e.jft_exp_yrs ?? 0)} y`} />
        <Stat label="Comm score"  value={`${Number(e.comm_score ?? 0).toFixed(1)} / 10`} />
        <Stat label="Tier"        value={e.exp_tier || '—'} />
      </div>

      {e.primary_skills && (
        <div>
          <p className="text-[11px] uppercase tracking-wider text-muted font-bold mb-2">Primary skills</p>
          <div className="flex flex-wrap gap-2">
            {e.primary_skills.split(',').map((s) => s.trim()).filter(Boolean).map((s) => (
              <span key={s} className="clay-chip bg-paper text-ink shadow-clay-xs">{s}</span>
            ))}
          </div>
        </div>
      )}

      {e.current_project && (() => {
        const projects = e.current_project.split(',').map((s) => s.trim()).filter(Boolean);
        const multi = projects.length > 1;
        return (
          <div className="clay-card-sm p-4 flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber2-50 text-amber2-700 grid place-items-center shadow-clay-xs shrink-0">
              <Briefcase className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] uppercase tracking-wider text-muted font-bold">
                Current project{multi ? `s · ${projects.length}` : ''}
              </p>
              {multi ? (
                <ul className="mt-1.5 space-y-1">
                  {projects.map((p, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm font-semibold text-ink">
                      <span className="mt-[7px] h-1.5 w-1.5 rounded-full bg-amber2-400 shrink-0" />
                      <span className="break-words leading-snug">{p}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="font-semibold text-ink break-words">{projects[0]}</p>
              )}
            </div>
          </div>
        );
      })()}

      {custom.length > 0 && (
        <div>
          <p className="text-[11px] uppercase tracking-wider text-muted font-bold mb-2 flex items-center gap-1.5"><Layers className="w-3.5 h-3.5" /> Custom fields</p>
          <div className="space-y-2">
            {custom.map((c) => (
              <div key={c.field_id} className="clay-card-sm px-3.5 py-2.5 flex items-center justify-between gap-3">
                <span className="text-[11px] uppercase tracking-wider text-muted font-semibold">{c.field_label}</span>
                <span className="text-sm font-semibold text-ink truncate">{c.value || '—'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="text-xs text-muted pt-1 flex items-center gap-2 border-t border-hairline/70 pt-3">
        <BadgeCheck className="w-3.5 h-3.5" /> Tiers are computed from experience and comm score · last updated {new Date(e.updated_at).toLocaleString()}
      </div>
    </>
  );
}

function Stat({ label, value }) {
  return (
    <div className="clay-card-sm p-4">
      <p className="text-[10px] uppercase tracking-wider text-muted font-bold">{label}</p>
      <p className="font-display text-xl font-extrabold text-ink mt-1">{value}</p>
    </div>
  );
}

function EditForm({ draft, setDraft }) {
  const set = (k) => (e) => setDraft({ ...draft, [k]: e.target.value });
  return (
    <div className="space-y-4">
      <p className="text-xs text-muted">Tiers will recompute on save based on the new experience and comm score.</p>
      <Row label="Name">       <input className="clay-input py-2.5 text-sm" value={draft.name || ''} onChange={set('name')} /></Row>
      <Row label="Designation"><input className="clay-input py-2.5 text-sm" value={draft.designation || ''} onChange={set('designation')} /></Row>
      <Row label="Department"> <input className="clay-input py-2.5 text-sm" value={draft.department || ''} onChange={set('department')} /></Row>
      <Row label="Manager">    <input className="clay-input py-2.5 text-sm" value={draft.manager || ''} onChange={set('manager')} /></Row>
      <div className="grid grid-cols-2 gap-3">
        <Row label="Total exp (years)"><input type="number" step="0.1" className="clay-input py-2.5 text-sm" value={draft.total_exp_yrs ?? ''} onChange={set('total_exp_yrs')} /></Row>
        <Row label="At JFT (years)">   <input type="number" step="0.1" className="clay-input py-2.5 text-sm" value={draft.jft_exp_yrs ?? ''}   onChange={set('jft_exp_yrs')} /></Row>
      </div>
      <Row label="Comm score (0–10)"><input type="number" step="0.1" min="0" max="10" className="clay-input py-2.5 text-sm" value={draft.comm_score ?? ''} onChange={set('comm_score')} /></Row>
      <Row label="Primary skills (comma-separated)"><input className="clay-input py-2.5 text-sm" value={draft.primary_skills || ''} onChange={set('primary_skills')} /></Row>
      <Row label="Current project"><input className="clay-input py-2.5 text-sm" value={draft.current_project || ''} onChange={set('current_project')} /></Row>
    </div>
  );
}

function Row({ label, children }) {
  return (
    <label className="block">
      <span className="text-[11px] font-bold uppercase tracking-wider text-muted">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

function Skeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="flex gap-4">
        <div className="h-24 w-24 rounded-2xl bg-canvas" />
        <div className="flex-1 space-y-2">
          <div className="h-3 bg-canvas rounded w-1/2" />
          <div className="h-6 bg-canvas rounded w-3/4" />
          <div className="h-4 bg-canvas rounded w-1/3" />
          <div className="h-6 bg-canvas rounded-full w-32" />
        </div>
      </div>
      <div className="grid grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="clay-card-sm p-4 h-20 bg-canvas/60" />)}
      </div>
    </div>
  );
}
