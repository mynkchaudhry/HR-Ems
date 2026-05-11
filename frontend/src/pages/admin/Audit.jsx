import { useEffect, useState } from 'react';
import {
  ClipboardList, RefreshCcw, AlertCircle, ChevronDown, ChevronRight,
  CheckCircle2, X, Pencil, Trash2, Upload as UploadIcon, Layers, LogIn, UserPlus, ShieldCheck, KeyRound,
} from 'lucide-react';
import { listAudit } from '../../api/audit.js';
import { extractError } from '../../api/client.js';
import { useAuth } from '../../contexts/AuthContext.jsx';

const ACTION_META = {
  login:          { label: 'Sign-in',         icon: LogIn,         tone: 'bg-slate2-50 text-slate2-700' },
  logout:         { label: 'Sign-out',        icon: LogIn,         tone: 'bg-slate2-50 text-slate2-700' },
  change_password:{ label: 'Password change', icon: KeyRound,      tone: 'bg-slate2-50 text-slate2-700' },
  approve:        { label: 'Approve',         icon: CheckCircle2,  tone: 'bg-sage-50 text-sage-700' },
  reject:         { label: 'Reject',          icon: X,             tone: 'bg-amber2-50 text-amber2-700' },
  edit:           { label: 'Edit employee',   icon: Pencil,        tone: 'bg-slate2-50 text-slate2-700' },
  delete:         { label: 'Delete employee', icon: Trash2,        tone: 'bg-amber2-50 text-amber2-700' },
  bulk_upload:    { label: 'Bulk upload',     icon: UploadIcon,    tone: 'bg-sage-50 text-sage-700' },
  create_field:   { label: 'Create field',    icon: Layers,        tone: 'bg-sage-50 text-sage-700' },
  update_field:   { label: 'Update field',    icon: Layers,        tone: 'bg-slate2-50 text-slate2-700' },
  delete_field:   { label: 'Archive field',   icon: Layers,        tone: 'bg-amber2-50 text-amber2-700' },
  create_user:    { label: 'Create user',     icon: UserPlus,      tone: 'bg-sage-50 text-sage-700' },
  update_user:    { label: 'Update user',     icon: ShieldCheck,   tone: 'bg-slate2-50 text-slate2-700' },
  delete_user:    { label: 'Delete user',     icon: Trash2,        tone: 'bg-amber2-50 text-amber2-700' },
};

const FILTERS = ['all', 'approve', 'reject', 'edit', 'delete', 'bulk_upload', 'create_field', 'login'];

export default function Audit() {
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [version, setVersion] = useState(0);
  const [filter, setFilter]   = useState('all');
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError(null);
    listAudit({ limit: 200 })
      .then((e) => { if (!cancelled) setEntries(e); })
      .catch((e) => { if (!cancelled) setError(extractError(e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [version]);

  const visible = filter === 'all' ? entries : entries.filter((e) => e.action === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-muted font-bold">Activity</p>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold text-ink tracking-tight">Audit log</h1>
          <p className="text-muted mt-1">
            {user?.role === 'super_admin'
              ? 'Org-wide activity. Every approval, rejection, edit, and admin action.'
              : 'Your own actions. Super Admins see the full org.'}
          </p>
        </div>
        <button onClick={() => setVersion((v) => v + 1)} className="clay-btn inline-flex items-center gap-2 text-sm py-2.5">
          <RefreshCcw className="w-4 h-4" /> Refresh
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => {
          const active = filter === f;
          const meta = ACTION_META[f];
          return (
            <button key={f} onClick={() => setFilter(f)}
                    className={`clay-chip inline-flex items-center gap-1.5 ${active ? 'bg-ink text-paper' : 'bg-paper text-muted shadow-clay-xs hover:text-ink'}`}>
              {meta?.icon && <meta.icon className="w-3 h-3" />}
              {f === 'all' ? 'All actions' : meta?.label || f}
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
        {loading ? (
          <div className="p-8 text-center text-muted text-sm">Loading…</div>
        ) : visible.length === 0 ? (
          <div className="p-12 text-center">
            <ClipboardList className="w-8 h-8 text-muted mx-auto" />
            <p className="text-ink font-semibold mt-3">No entries to show</p>
            <p className="text-muted text-sm">Try a different filter or refresh in a moment.</p>
          </div>
        ) : (
          <ul className="divide-y divide-hairline/60">
            {visible.map((e) => {
              const meta = ACTION_META[e.action] || { label: e.action, icon: ClipboardList, tone: 'bg-canvas text-muted' };
              const isOpen = expanded === e.id;
              return (
                <li key={e.id} className="px-5 py-4">
                  <button onClick={() => setExpanded(isOpen ? null : e.id)} className="w-full text-left flex items-center gap-4">
                    <div className={`h-9 w-9 rounded-2xl ${meta.tone} grid place-items-center shadow-clay-xs shrink-0`}>
                      <meta.icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink truncate">
                        <span className={`clay-chip ${meta.tone} mr-2`}>{meta.label}</span>
                        <span className="text-muted text-xs">{e.target_type} {e.target_id ? `#${e.target_id}` : ''}</span>
                      </p>
                      <p className="text-xs text-muted mt-0.5 truncate">
                        by <span className="font-semibold text-ink">{e.actor_username || 'system'}</span> · {new Date(e.timestamp).toLocaleString()}
                      </p>
                    </div>
                    {e.details ? (isOpen ? <ChevronDown className="w-4 h-4 text-muted" /> : <ChevronRight className="w-4 h-4 text-muted" />) : <span className="w-4" />}
                  </button>
                  {isOpen && e.details && (
                    <pre className="mt-3 clay-card-sm p-3 text-xs text-ink overflow-x-auto whitespace-pre-wrap break-words scrollbar-thin">
{JSON.stringify(e.details, null, 2)}
                    </pre>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
