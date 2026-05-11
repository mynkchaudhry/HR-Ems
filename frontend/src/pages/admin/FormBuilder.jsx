import { useEffect, useState } from 'react';
import {
  Plus, Pencil, Trash2, Lock, ChevronUp, ChevronDown, AlertCircle, Layers, X, Save, GripVertical, Hash, Type, AlignLeft, Calendar, ListChecks, FileText, ToggleRight,
} from 'lucide-react';
import { listAdminFields, createField, updateField, deleteField } from '../../api/form-fields.js';
import { extractError } from '../../api/client.js';

const TYPES = [
  { value: 'text',     label: 'Short text',  icon: Type },
  { value: 'textarea', label: 'Long text',   icon: AlignLeft },
  { value: 'number',   label: 'Number',      icon: Hash },
  { value: 'date',     label: 'Date',        icon: Calendar },
  { value: 'dropdown', label: 'Dropdown',    icon: ListChecks },
  { value: 'file',     label: 'File',        icon: FileText },
  { value: 'yesno',    label: 'Yes / No',    icon: ToggleRight },
];

const typeIcon = (t) => TYPES.find((x) => x.value === t)?.icon || Type;
const typeLabel = (t) => TYPES.find((x) => x.value === t)?.label || t;

export default function FormBuilder() {
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState(null); // null | 'new' | field-id
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listAdminFields()
      .then((f) => { if (!cancelled) setFields(f); })
      .catch((e) => { if (!cancelled) setError(extractError(e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [version]);

  const refresh = () => setVersion((v) => v + 1);

  async function reorder(field, dir) {
    const sorted = [...fields].sort((a, b) => a.display_order - b.display_order);
    const idx = sorted.findIndex((f) => f.id === field.id);
    const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const swap = sorted[swapIdx];
    setBusy(true);
    try {
      await Promise.all([
        updateField(field.id, { display_order: swap.display_order }),
        updateField(swap.id,  { display_order: field.display_order }),
      ]);
      refresh();
    } catch (e) { setError(extractError(e)); } finally { setBusy(false); }
  }

  async function softDelete(id) {
    setBusy(true);
    try { await deleteField(id); setConfirmDelete(null); refresh(); }
    catch (e) { setError(extractError(e)); } finally { setBusy(false); }
  }

  const sorted = [...fields].sort((a, b) => a.display_order - b.display_order);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-muted font-bold">Schema</p>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold text-ink tracking-tight">Form builder</h1>
          <p className="text-muted mt-1">Compose the public submission form. Core fields are locked; custom fields can be reordered or removed.</p>
        </div>
        <button onClick={() => setEditing('new')} className="clay-btn-primary inline-flex items-center gap-2 text-sm py-2.5">
          <Plus className="w-4 h-4" /> Add field
        </button>
      </div>

      {error && (
        <div className="clay-card-sm bg-amber2-50/70 px-4 py-3 flex items-start gap-3 text-sm text-amber2-700">
          <AlertCircle className="w-4 h-4 mt-0.5" /> {error}
        </div>
      )}

      <div className="clay-card divide-y divide-hairline/60 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-muted text-sm">Loading schema…</div>
        ) : sorted.length === 0 ? (
          <div className="p-12 text-center">
            <Layers className="w-8 h-8 text-muted mx-auto" />
            <p className="text-ink font-semibold mt-3">No fields yet</p>
            <p className="text-muted text-sm">Add a field to start shaping the submission form.</p>
          </div>
        ) : (
          sorted.map((f, i) => {
            const Icon = typeIcon(f.field_type);
            return (
              <div key={f.id} className={`px-5 py-4 flex items-center gap-4 ${f.is_active ? '' : 'opacity-60'}`}>
                <div className="flex flex-col gap-0.5 text-muted">
                  <button disabled={busy || i === 0} onClick={() => reorder(f, 'up')}   className="hover:text-ink disabled:opacity-30"><ChevronUp className="w-4 h-4" /></button>
                  <button disabled={busy || i === sorted.length - 1} onClick={() => reorder(f, 'down')} className="hover:text-ink disabled:opacity-30"><ChevronDown className="w-4 h-4" /></button>
                </div>
                <div className="h-10 w-10 rounded-2xl bg-canvas grid place-items-center shadow-clay-xs text-muted shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-ink truncate">{f.field_label}</p>
                    {f.is_core && <span className="clay-chip bg-slate2-50 text-slate2-700 inline-flex items-center gap-1"><Lock className="w-3 h-3" /> Core</span>}
                    {f.is_required && <span className="clay-chip bg-amber2-50 text-amber2-700">Required</span>}
                    {!f.is_active && <span className="clay-chip bg-canvas text-muted">Archived</span>}
                  </div>
                  <p className="text-xs text-muted mt-0.5">
                    <span className="font-mono">{f.field_name}</span> · {typeLabel(f.field_type)}
                    {f.options?.length ? ` · ${f.options.length} options` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => setEditing(f.id)} disabled={f.is_core}
                          className="clay-card-sm p-2 hover:shadow-clay text-muted hover:text-ink disabled:opacity-40 disabled:hover:shadow-clay-sm disabled:hover:text-muted"
                          title={f.is_core ? 'Core field — locked' : 'Edit'}>
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => setConfirmDelete(f)} disabled={f.is_core || !f.is_active}
                          className="clay-card-sm p-2 hover:shadow-clay text-amber2-700 hover:bg-amber2-50 disabled:opacity-40 disabled:hover:shadow-clay-sm"
                          title={f.is_core ? 'Cannot delete core field' : f.is_active ? 'Archive' : 'Already archived'}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {editing === 'new' && (
        <FieldEditor
          onCancel={() => setEditing(null)}
          onSave={async (payload) => {
            try {
              await createField(payload);
              setEditing(null);
              refresh();
            } catch (e) {
              throw new Error(extractError(e));
            }
          }}
        />
      )}

      {typeof editing === 'number' && (
        (() => {
          const field = fields.find((f) => f.id === editing);
          if (!field) return null;
          return (
            <FieldEditor
              field={field}
              onCancel={() => setEditing(null)}
              onSave={async (payload) => {
                try {
                  const updatePayload = {
                    field_label: payload.field_label,
                    is_required: payload.is_required,
                    options: payload.options,
                  };
                  await updateField(field.id, updatePayload);
                  setEditing(null);
                  refresh();
                } catch (e) {
                  throw new Error(extractError(e));
                }
              }}
            />
          );
        })()
      )}

      {confirmDelete && (
        <ConfirmDelete
          field={confirmDelete}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={() => softDelete(confirmDelete.id)}
          busy={busy}
        />
      )}
    </div>
  );
}

function FieldEditor({ field, onCancel, onSave }) {
  const isEdit = !!field;
  const [label, setLabel]     = useState(field?.field_label || '');
  const [name, setName]       = useState(field?.field_name || '');
  const [type, setType]       = useState(field?.field_type || 'text');
  const [required, setRequired] = useState(!!field?.is_required);
  const [options, setOptions] = useState((field?.options || []).join('\n'));
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState(null);

  function autoSlug(v) {
    return v.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^[^a-z]/, 'f_$&').slice(0, 64);
  }

  async function submit() {
    setError(null);
    if (!label.trim()) { setError('Label is required.'); return; }
    const slug = (isEdit ? field.field_name : (name || autoSlug(label))).trim();
    if (!/^[a-z][a-z0-9_]*$/.test(slug)) { setError('Field name must be lowercase letters, numbers, and underscores, starting with a letter.'); return; }
    const opts = type === 'dropdown' ? options.split('\n').map((s) => s.trim()).filter(Boolean) : undefined;
    if (type === 'dropdown' && (!opts || opts.length === 0)) { setError('Dropdown needs at least one option.'); return; }

    const payload = isEdit
      ? { field_label: label.trim(), is_required: required, options: opts }
      : { field_name: slug, field_label: label.trim(), field_type: type, is_required: required, options: opts };

    setSaving(true);
    try { await onSave(payload); }
    catch (e) { setError(e.message); }
    finally { setSaving(false); }
  }

  return (
    <>
      <div className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-sm" onClick={onCancel} />
      <div className="fixed inset-0 z-50 grid place-items-center p-4 overflow-y-auto">
        <div className="clay-card p-7 max-w-lg w-full animate-fadeUp my-8">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[11px] uppercase tracking-widest text-muted font-bold">{isEdit ? 'Edit field' : 'Add field'}</p>
            <button onClick={onCancel} className="p-1.5 text-muted hover:text-ink"><X className="w-4 h-4" /></button>
          </div>
          <h2 className="font-display text-2xl font-bold text-ink">{isEdit ? field.field_label : 'New custom field'}</h2>

          <div className="mt-5 space-y-4">
            <Row label="Label">
              <input value={label} onChange={(e) => { setLabel(e.target.value); if (!isEdit && !name) setName(autoSlug(e.target.value)); }}
                     placeholder="e.g. Date of joining" className="clay-input py-2.5 text-sm" />
            </Row>
            <Row label="Field name (snake_case)">
              <input value={name} disabled={isEdit} onChange={(e) => setName(e.target.value)}
                     placeholder="e.g. date_of_joining" className="clay-input py-2.5 text-sm font-mono disabled:opacity-60" />
            </Row>
            <Row label="Type">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TYPES.map((t) => {
                  const active = type === t.value;
                  return (
                    <button key={t.value} type="button" disabled={isEdit} onClick={() => setType(t.value)}
                            className={`clay-card-sm p-3 text-left disabled:opacity-60 ${active ? 'shadow-clay-press' : ''}`}>
                      <t.icon className={`w-4 h-4 mb-1.5 ${active ? 'text-ink' : 'text-muted'}`} />
                      <p className={`text-xs font-semibold ${active ? 'text-ink' : 'text-muted'}`}>{t.label}</p>
                    </button>
                  );
                })}
              </div>
            </Row>

            <Row label="Required">
              <button type="button" onClick={() => setRequired((r) => !r)}
                      className={`clay-chip ${required ? 'bg-ink text-paper' : 'bg-paper text-muted shadow-clay-xs'}`}>
                {required ? 'Yes — required' : 'No — optional'}
              </button>
            </Row>

            {type === 'dropdown' && (
              <Row label="Options (one per line)">
                <textarea rows={4} value={options} onChange={(e) => setOptions(e.target.value)}
                          className="clay-input py-2.5 text-sm" placeholder={'Option A\nOption B\nOption C'} />
              </Row>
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
              <Save className="w-4 h-4" /> {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create field'}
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

function ConfirmDelete({ field, onCancel, onConfirm, busy }) {
  return (
    <>
      <div className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-sm" onClick={onCancel} />
      <div className="fixed inset-0 z-50 grid place-items-center p-4">
        <div className="clay-card p-7 max-w-md w-full animate-fadeUp">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-10 w-10 rounded-2xl bg-amber2-50 text-amber2-700 grid place-items-center shadow-clay-xs"><Trash2 className="w-5 h-5" /></div>
            <h2 className="font-display text-lg font-bold text-ink">Archive "{field.field_label}"?</h2>
          </div>
          <p className="text-sm text-muted">The field will be soft-deleted — existing values stay in the database but it stops appearing on the public form and in profiles.</p>
          <div className="mt-5 flex items-center justify-end gap-2">
            <button onClick={onCancel} className="clay-btn text-sm py-2.5">Cancel</button>
            <button onClick={onConfirm} disabled={busy} className="clay-btn-primary !bg-amber2-600 text-sm py-2.5 inline-flex items-center gap-2">
              <Trash2 className="w-4 h-4" /> {busy ? 'Archiving…' : 'Archive field'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
