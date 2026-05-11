import { useEffect, useState } from 'react';
import {
  Shield, Plus, Pencil, Trash2, AlertCircle, X, Save, KeyRound, Copy, CheckCircle2,
  Power, RefreshCcw, ShieldCheck,
} from 'lucide-react';
import { listUsers, createUser, updateUser, deleteUser } from '../../api/users.js';
import { extractError } from '../../api/client.js';
import { useAuth } from '../../contexts/AuthContext.jsx';

export default function Users() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState(null);
  const [version, setVersion] = useState(0);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing]   = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [tempPassword, setTempPassword]   = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError(null);
    listUsers()
      .then((u) => { if (!cancelled) setUsers(u); })
      .catch((e) => { if (!cancelled) setError(extractError(e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [version]);

  const refresh = () => setVersion((v) => v + 1);

  async function deactivate(u) {
    setBusy(true); setError(null);
    try { await updateUser(u.id, { is_active: !u.is_active }); refresh(); }
    catch (e) { setError(extractError(e)); } finally { setBusy(false); }
  }

  async function doDelete(u) {
    setBusy(true); setError(null);
    try { await deleteUser(u.id); setConfirmDelete(null); refresh(); }
    catch (e) { setError(extractError(e)); } finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-muted font-bold">Access control</p>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold text-ink tracking-tight">Manage HR users</h1>
          <p className="text-muted mt-1">Create accounts for your HR team. Super Admin only. Newly created users will be forced to change password on first login.</p>
        </div>
        <button onClick={() => setCreating(true)} className="clay-btn-primary inline-flex items-center gap-2 text-sm py-2.5">
          <Plus className="w-4 h-4" /> Add HR user
        </button>
      </div>

      {error && (
        <div className="clay-card-sm bg-amber2-50/70 px-4 py-3 flex items-start gap-3 text-sm text-amber2-700">
          <AlertCircle className="w-4 h-4 mt-0.5" /> {error}
        </div>
      )}

      <div className="clay-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-muted text-sm">Loading users…</div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center">
            <Shield className="w-8 h-8 text-muted mx-auto" />
            <p className="text-ink font-semibold mt-3">No HR users yet</p>
            <p className="text-muted text-sm">You're the only admin — add HR accounts for your team.</p>
          </div>
        ) : (
          <ul className="divide-y divide-hairline/60">
            {users.map((u) => {
              const isSelf = u.id === me?.id;
              return (
                <li key={u.id} className={`px-5 py-4 flex flex-wrap items-center gap-4 ${u.is_active ? '' : 'opacity-60'}`}>
                  <div className="h-10 w-10 rounded-full bg-gradient-to-br from-slate2-100 to-slate2-200 text-slate2-700 grid place-items-center font-display font-bold shadow-clay-xs shrink-0">
                    {u.username.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-ink truncate">{u.username}</p>
                      {u.role === 'super_admin' && <span className="clay-chip bg-slate2-50 text-slate2-700 inline-flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> Super</span>}
                      {!u.is_active && <span className="clay-chip bg-amber2-50 text-amber2-700">Inactive</span>}
                      {u.must_change_password && <span className="clay-chip bg-amber2-50 text-amber2-700">Must reset password</span>}
                      {isSelf && <span className="clay-chip bg-canvas text-muted">You</span>}
                    </div>
                    <p className="text-xs text-muted mt-0.5">
                      Created {new Date(u.created_at).toLocaleDateString()}
                      {u.last_login ? ` · Last login ${new Date(u.last_login).toLocaleDateString()}` : ' · Never signed in'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => setEditing(u)} className="clay-card-sm p-2 hover:shadow-clay text-muted hover:text-ink" title="Edit / reset password">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => deactivate(u)} disabled={busy || isSelf} className="clay-card-sm p-2 hover:shadow-clay text-muted hover:text-ink disabled:opacity-40" title={u.is_active ? 'Deactivate' : 'Reactivate'}>
                      <Power className="w-4 h-4" />
                    </button>
                    <button onClick={() => setConfirmDelete(u)} disabled={busy || isSelf} className="clay-card-sm p-2 hover:shadow-clay text-amber2-700 hover:bg-amber2-50 disabled:opacity-40" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {creating && (
        <UserEditor
          mode="create"
          onCancel={() => setCreating(false)}
          onSaved={(tempPw) => {
            setCreating(false);
            if (tempPw) setTempPassword(tempPw);
            refresh();
          }}
        />
      )}

      {editing && (
        <UserEditor
          mode="edit"
          user={editing}
          onCancel={() => setEditing(null)}
          onSaved={(tempPw) => {
            setEditing(null);
            if (tempPw) setTempPassword(tempPw);
            refresh();
          }}
        />
      )}

      {confirmDelete && (
        <ConfirmDelete user={confirmDelete} onCancel={() => setConfirmDelete(null)} onConfirm={() => doDelete(confirmDelete)} busy={busy} />
      )}

      {tempPassword && (
        <TempPasswordReveal username={tempPassword.username} password={tempPassword.password} onClose={() => setTempPassword(null)} />
      )}
    </div>
  );
}

function generatePassword() {
  const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 12; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function UserEditor({ mode, user, onCancel, onSaved }) {
  const isCreate = mode === 'create';
  const [username, setUsername] = useState(user?.username || '');
  const [password, setPassword] = useState(isCreate ? generatePassword() : '');
  const [role, setRole]         = useState(user?.role || 'hr');
  const [mustReset, setMustReset] = useState(isCreate ? true : !!user?.must_change_password);
  const [isActive, setIsActive] = useState(user?.is_active ?? true);
  const [error, setError]       = useState(null);
  const [saving, setSaving]     = useState(false);

  async function submit() {
    setError(null);
    if (isCreate) {
      if (!username.trim()) { setError('Username is required.'); return; }
      if (password.length < 8) { setError('Temp password must be at least 8 characters.'); return; }
    }
    setSaving(true);
    try {
      if (isCreate) {
        await createUser({
          username: username.trim(),
          password,
          role,
          must_change_password: mustReset,
        });
        onSaved({ username: username.trim(), password });
      } else {
        const payload = {};
        if (password) { payload.password = password; payload.must_change_password = mustReset; }
        else if (mustReset !== !!user.must_change_password) payload.must_change_password = mustReset;
        if (isActive !== !!user.is_active) payload.is_active = isActive;
        if (role !== user.role) payload.role = role;
        if (Object.keys(payload).length === 0) { onCancel(); return; }
        await updateUser(user.id, payload);
        onSaved(password ? { username: user.username, password } : null);
      }
    } catch (e) {
      setError(extractError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-sm" onClick={onCancel} />
      <div className="fixed inset-0 z-50 grid place-items-center p-4 overflow-y-auto">
        <div className="clay-card p-7 max-w-md w-full animate-fadeUp my-8">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[11px] uppercase tracking-widest text-muted font-bold">{isCreate ? 'New HR user' : 'Edit user'}</p>
            <button onClick={onCancel} className="p-1.5 text-muted hover:text-ink"><X className="w-4 h-4" /></button>
          </div>
          <h2 className="font-display text-2xl font-bold text-ink">{isCreate ? 'Create account' : user.username}</h2>

          <div className="mt-5 space-y-4">
            <Row label="Username">
              <input value={username} onChange={(e) => setUsername(e.target.value)} disabled={!isCreate}
                     placeholder="e.g. j.smith" className="clay-input py-2.5 text-sm disabled:opacity-60" />
            </Row>
            <Row label="Role">
              <div className="flex gap-2">
                {[{ v: 'hr', label: 'HR' }, { v: 'super_admin', label: 'Super Admin' }].map((r) => (
                  <button key={r.v} type="button" onClick={() => setRole(r.v)}
                          className={`clay-chip ${role === r.v ? 'bg-ink text-paper' : 'bg-paper text-muted shadow-clay-xs hover:text-ink'}`}>
                    {r.label}
                  </button>
                ))}
              </div>
            </Row>
            <Row label={isCreate ? 'Temporary password' : 'New password (optional)'}>
              <div className="flex gap-2">
                <input value={password} onChange={(e) => setPassword(e.target.value)}
                       placeholder={isCreate ? '' : 'Leave blank to keep current'} className="clay-input py-2.5 text-sm font-mono" />
                <button type="button" onClick={() => setPassword(generatePassword())} className="clay-btn text-sm py-2 px-3 shrink-0">
                  <RefreshCcw className="w-4 h-4" />
                </button>
              </div>
            </Row>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Force password change on next login</span>
              <button onClick={() => setMustReset((s) => !s)} className={`clay-chip ${mustReset ? 'bg-ink text-paper' : 'bg-paper text-muted shadow-clay-xs'}`}>
                {mustReset ? 'Yes' : 'No'}
              </button>
            </div>
            {!isCreate && (
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Account active</span>
                <button onClick={() => setIsActive((s) => !s)} className={`clay-chip ${isActive ? 'bg-sage-50 text-sage-700' : 'bg-amber2-50 text-amber2-700'} shadow-clay-xs`}>
                  {isActive ? 'Active' : 'Disabled'}
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 clay-card-sm bg-amber2-50/70 px-4 py-2.5 flex items-start gap-2 text-xs text-amber2-700">
              <AlertCircle className="w-3.5 h-3.5 mt-0.5" /> {error}
            </div>
          )}

          <div className="mt-6 flex items-center justify-end gap-2">
            <button onClick={onCancel} className="clay-btn text-sm py-2.5">Cancel</button>
            <button onClick={submit} disabled={saving} className="clay-btn-primary text-sm py-2.5 inline-flex items-center gap-2">
              <Save className="w-4 h-4" /> {saving ? 'Saving…' : isCreate ? 'Create user' : 'Save changes'}
            </button>
          </div>
        </div>
      </div>
    </>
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

function TempPasswordReveal({ username, password, onClose }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(password).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }
  return (
    <>
      <div className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed inset-0 z-50 grid place-items-center p-4">
        <div className="clay-card p-7 max-w-md w-full animate-fadeUp">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-12 w-12 rounded-2xl bg-sage-50 text-sage-700 grid place-items-center shadow-clay-sm"><KeyRound className="w-5 h-5" /></div>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-muted font-bold">One-time password</p>
              <h2 className="font-display text-lg font-bold text-ink">{username}</h2>
            </div>
          </div>
          <p className="text-sm text-muted">Share this with {username}. They'll be required to change it on first login.</p>
          <div className="mt-4 clay-card-sm p-4 flex items-center gap-3">
            <code className="flex-1 font-mono text-lg font-bold text-ink tracking-wide">{password}</code>
            <button onClick={copy} className="clay-btn text-sm py-2 px-3 inline-flex items-center gap-1.5">
              {copied ? <><CheckCircle2 className="w-4 h-4 text-sage-600" /> Copied</> : <><Copy className="w-4 h-4" /> Copy</>}
            </button>
          </div>
          <div className="mt-5 flex justify-end">
            <button onClick={onClose} className="clay-btn-primary text-sm py-2.5">Done</button>
          </div>
        </div>
      </div>
    </>
  );
}

function ConfirmDelete({ user, onCancel, onConfirm, busy }) {
  return (
    <>
      <div className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-sm" onClick={onCancel} />
      <div className="fixed inset-0 z-50 grid place-items-center p-4">
        <div className="clay-card p-7 max-w-md w-full animate-fadeUp">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-10 w-10 rounded-2xl bg-amber2-50 text-amber2-700 grid place-items-center shadow-clay-xs"><Trash2 className="w-5 h-5" /></div>
            <h2 className="font-display text-lg font-bold text-ink">Delete {user.username}?</h2>
          </div>
          <p className="text-sm text-muted">This permanently removes the account. The user's audit log entries remain attributed to their username.</p>
          <div className="mt-5 flex items-center justify-end gap-2">
            <button onClick={onCancel} className="clay-btn text-sm py-2.5">Cancel</button>
            <button onClick={onConfirm} disabled={busy} className="clay-btn-primary !bg-amber2-600 text-sm py-2.5 inline-flex items-center gap-2">
              <Trash2 className="w-4 h-4" /> {busy ? 'Deleting…' : 'Confirm delete'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
