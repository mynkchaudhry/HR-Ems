import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2, Send, ArrowLeft, ArrowRight, Camera, AlertCircle, ShieldCheck, RotateCcw,
  Sparkles, Users, Inbox, Star,
} from 'lucide-react';
import { listPublicFields } from '../api/form-fields.js';
import { submitPublic } from '../api/submissions.js';
import { extractError } from '../api/client.js';

export default function Submit() {
  const [fields, setFields] = useState(null);
  const [error, setError]   = useState(null);
  const [values, setValues] = useState({});
  const [photo, setPhoto]   = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoError, setPhotoError]     = useState(null);
  const [submitting, setSubmitting]     = useState(false);
  const [done, setDone]                 = useState(false);
  const [touched, setTouched]           = useState({});
  const fileRef = useRef();

  useEffect(() => {
    let cancelled = false;
    listPublicFields()
      .then((f) => { if (!cancelled) setFields(f); })
      .catch((e) => { if (!cancelled) setError(extractError(e, 'Could not load the form.')); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!photo) { setPhotoPreview(null); return; }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  if (error && !fields) {
    return <Shell><div className="clay-card p-10 text-center text-amber2-700"><AlertCircle className="w-10 h-10 mx-auto mb-3" />{error}</div></Shell>;
  }
  if (!fields) return <Shell><Skeleton /></Shell>;
  if (done) return <Shell><Success onAgain={() => { setDone(false); setValues({}); setPhoto(null); setTouched({}); }} /></Shell>;

  const photoField  = fields.find((f) => f.field_name === 'photo');
  const otherFields = fields.filter((f) => f.field_name !== 'photo');

  function setValue(name, v) { setValues((prev) => ({ ...prev, [name]: v })); }
  function setBlur(name)     { setTouched((prev) => ({ ...prev, [name]: true })); }

  function validateField(f, raw) {
    const v = raw === undefined ? values[f.field_name] : raw;
    if (f.is_required && (v === undefined || v === null || v === '')) return `${f.field_label} is required.`;
    if (f.field_type === 'number' && v !== '' && v !== undefined && v !== null) {
      const n = Number(v);
      if (!Number.isFinite(n)) return `${f.field_label} must be a number.`;
      if (f.field_name === 'comm_score' && (n < 0 || n > 10)) return `Communication score must be between 0 and 10.`;
      if ((f.field_name === 'total_exp_yrs' || f.field_name === 'jft_exp_yrs') && n < 0) return `${f.field_label} cannot be negative.`;
    }
    return null;
  }

  function onPickPhoto(file) {
    setPhotoError(null);
    if (!file) { setPhoto(null); return; }
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setPhotoError('Photo must be JPEG, PNG, or WebP.'); return; }
    if (file.size > 2 * 1024 * 1024) { setPhotoError('Photo must be ≤ 2 MB.'); return; }
    setPhoto(file);
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);

    const issues = {};
    for (const f of otherFields) {
      const msg = validateField(f);
      if (msg) issues[f.field_name] = msg;
    }
    if (photoField?.is_required && !photo) setPhotoError('Photo is required.');
    if (Object.keys(issues).length || (photoField?.is_required && !photo)) {
      const allTouched = {};
      for (const f of otherFields) allTouched[f.field_name] = true;
      setTouched(allTouched);
      setError('Please fix the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      for (const f of otherFields) {
        const v = values[f.field_name];
        if (v !== undefined && v !== null && v !== '') fd.append(f.field_name, v);
      }
      if (photo) fd.append('photo', photo);
      await submitPublic(fd);
      setDone(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(extractError(err, 'Could not submit the form.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Shell>
      <div className="clay-card p-7 md:p-10 animate-fadeUp">
        <FormHeader />
        {error && (
          <div className="clay-card-sm bg-amber2-50/70 px-4 py-3 mt-6 flex items-start gap-3 text-sm text-amber2-700">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <p className="font-semibold">{error}</p>
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-8 grid md:grid-cols-2 gap-5" noValidate>
          {photoField && (
            <div className="md:col-span-2">
              <PhotoPicker photo={photo} preview={photoPreview} onPick={onPickPhoto}
                           onClear={() => { setPhoto(null); if (fileRef.current) fileRef.current.value = ''; }}
                           error={photoError} inputRef={fileRef} required={photoField.is_required} label={photoField.field_label} />
            </div>
          )}
          {otherFields.map((f) => (
            <FieldRenderer key={f.id} field={f}
                           value={values[f.field_name] ?? ''}
                           onChange={(v) => setValue(f.field_name, v)}
                           onBlur={() => setBlur(f.field_name)}
                           error={touched[f.field_name] ? validateField(f) : null} />
          ))}

          <div className="md:col-span-2 pt-2 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Submissions go to HR for review. Tier badges are auto-calculated.
            </p>
            <button type="submit" disabled={submitting} className="clay-btn-primary inline-flex items-center gap-2">
              {submitting
                ? (<><span className="h-4 w-4 rounded-full border-2 border-paper/40 border-t-paper animate-spin" /> Submitting…</>)
                : (<>Submit for review <ArrowRight className="w-4 h-4" /></>)}
            </button>
          </div>
        </form>
      </div>
    </Shell>
  );
}

/* ─── shell: full-screen two-pane ─── */

function Shell({ children }) {
  return (
    <div className="min-h-screen w-full grid lg:grid-cols-[1fr_1.15fr] xl:grid-cols-[1fr_1.25fr]">
      <BrandPane />
      <section className="relative min-h-screen px-6 py-10 lg:py-14 xl:px-12 flex flex-col">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-sage-200/30 blur-3xl animate-blob" />
          <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-slate2-200/30 blur-3xl animate-blob" style={{ animationDelay: '5s' }} />
        </div>
        <div className="flex items-center justify-between mb-6 lg:hidden">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink">
            <ArrowLeft className="w-4 h-4" /> Back to landing
          </Link>
          <Link to="/login" className="text-sm text-muted hover:text-ink">HR sign-in →</Link>
        </div>
        <div className="w-full max-w-3xl mx-auto flex-1">{children}</div>
      </section>
    </div>
  );
}

function BrandPane() {
  return (
    <aside className="relative hidden lg:flex flex-col justify-between p-10 xl:p-14 bg-ink text-paper overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -left-32 h-[28rem] w-[28rem] rounded-full bg-sage-400/30 blur-3xl animate-blob" />
        <div className="absolute top-1/3 -right-40 h-[28rem] w-[28rem] rounded-full bg-amber2-400/25 blur-3xl animate-blob" style={{ animationDelay: '5s' }} />
        <div className="absolute -bottom-32 left-1/4 h-[24rem] w-[24rem] rounded-full bg-slate2-400/30 blur-3xl animate-blob" style={{ animationDelay: '9s' }} />
      </div>

      <header className="relative flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-paper text-ink grid place-items-center font-display font-extrabold shadow-clay-sm">JF</div>
          <div className="leading-tight">
            <p className="font-display font-bold text-paper">JFT EMS</p>
            <p className="text-[11px] text-paper/60 -mt-0.5">Employee Management, refined</p>
          </div>
        </Link>
        <Link to="/login" className="inline-flex items-center gap-2 text-sm text-paper/80 hover:text-paper">
          HR sign-in <ArrowRight className="w-4 h-4" />
        </Link>
      </header>

      <div className="relative max-w-2xl">
        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-paper/10 backdrop-blur text-xs font-semibold mb-6">
          <Send className="w-3.5 h-3.5" /> Employee submission · Public form
        </span>
        <h1 className="font-display text-5xl xl:text-6xl font-extrabold tracking-tight leading-[1.05]">
          Two minutes — and you're on the team page.
        </h1>
        <p className="mt-6 text-lg text-paper/80 leading-relaxed max-w-xl">
          Tell us about yourself. HR will review your details and your game-card profile will appear in the directory once approved.
        </p>

        <ul className="mt-10 space-y-4 text-sm">
          <Bullet icon={ShieldCheck}     text="Secure submission · photo encrypted at rest, no plain-text storage." />
          <Bullet icon={Sparkles}        text="Tier badges (Lead / Senior / Mid / Junior) auto-calculated — no need to guess." />
          <Bullet icon={CheckCircle2}    text="One link, anywhere. Bookmark it, share it, fill it on your phone." />
        </ul>
      </div>

      <footer className="relative flex flex-wrap items-center justify-between gap-3 text-xs text-paper/60">
        <p>© {new Date().getFullYear()} JFT EMS · Built quietly</p>
        <div className="flex items-center gap-4">
          <Link to="/" className="hover:text-paper">Landing</Link>
          <Link to="/login" className="hover:text-paper">Admin</Link>
        </div>
      </footer>
    </aside>
  );
}

function Bullet({ icon: Icon, text }) {
  return (
    <li className="flex items-start gap-3">
      <span className="h-9 w-9 rounded-2xl bg-paper/10 grid place-items-center shrink-0">
        <Icon className="w-4 h-4 text-paper" />
      </span>
      <span className="text-paper/85 leading-relaxed pt-2">{text}</span>
    </li>
  );
}

/* ─── helpers ─── */

function FieldRenderer({ field, value, onChange, onBlur, error }) {
  const id = `field-${field.field_name}`;
  const wide = ['textarea', 'dropdown'].includes(field.field_type) || ['primary_skills', 'current_project'].includes(field.field_name);

  return (
    <div className={wide ? 'md:col-span-2' : ''}>
      <label htmlFor={id} className="block">
        <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
          {field.field_label}{field.is_required && <span className="text-amber2-600 ml-1">*</span>}
        </span>
        <div className="mt-1.5">
          {field.field_type === 'textarea' ? (
            <textarea id={id} rows={3} value={value} onBlur={onBlur} onChange={(e) => onChange(e.target.value)} className="clay-input py-3 text-sm" placeholder={field.field_label} />
          ) : field.field_type === 'dropdown' ? (
            <select id={id} value={value} onBlur={onBlur} onChange={(e) => onChange(e.target.value)} className="clay-input py-3 text-sm">
              <option value="">— Select —</option>
              {(field.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          ) : field.field_type === 'yesno' ? (
            <div className="flex gap-2">
              {['Yes', 'No'].map((opt) => {
                const v = opt.toLowerCase();
                const active = value === v;
                return (
                  <button key={opt} type="button" onClick={() => onChange(v)}
                          className={`clay-chip ${active ? 'bg-ink text-paper' : 'bg-paper text-muted shadow-clay-xs hover:text-ink'}`}>{opt}</button>
                );
              })}
            </div>
          ) : field.field_type === 'date' ? (
            <input id={id} type="date" value={value} onBlur={onBlur} onChange={(e) => onChange(e.target.value)} className="clay-input py-3 text-sm" />
          ) : field.field_type === 'number' ? (
            <input id={id} type="number" step="0.1" value={value} onBlur={onBlur} onChange={(e) => onChange(e.target.value)} className="clay-input py-3 text-sm" placeholder={field.field_label} />
          ) : (
            <input id={id} type="text" value={value} onBlur={onBlur} onChange={(e) => onChange(e.target.value)} className="clay-input py-3 text-sm" placeholder={field.field_label} />
          )}
        </div>
      </label>
      {error && <p className="mt-1.5 text-xs text-amber2-700 font-medium">{error}</p>}
    </div>
  );
}

function PhotoPicker({ photo, preview, onPick, onClear, error, inputRef, required, label }) {
  return (
    <div>
      <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
        {label}{required && <span className="text-amber2-600 ml-1">*</span>}
      </span>
      <div className="mt-1.5 clay-card-sm p-4 flex flex-wrap items-center gap-4">
        <div className="h-24 w-24 rounded-2xl overflow-hidden bg-canvas grid place-items-center shadow-clay-xs shrink-0">
          {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <Camera className="w-7 h-7 text-muted" />}
        </div>
        <div className="flex-1 min-w-[200px]">
          <p className="text-sm text-ink font-semibold">{photo ? photo.name : 'Choose a profile photo'}</p>
          <p className="text-xs text-muted mt-0.5">JPEG, PNG or WebP · max 2 MB</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => inputRef.current?.click()} className="clay-btn text-sm py-2 px-4">
              {photo ? 'Change photo' : 'Upload photo'}
            </button>
            {photo && <button type="button" onClick={onClear} className="clay-btn text-sm py-2 px-4 text-muted">Clear</button>}
          </div>
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => onPick(e.target.files?.[0] || null)} />
        </div>
      </div>
      {error && <p className="mt-1.5 text-xs text-amber2-700 font-medium">{error}</p>}
    </div>
  );
}

function FormHeader() {
  return (
    <div>
      <p className="clay-pill inline-flex text-muted text-xs mb-3"><Send className="w-3.5 h-3.5 mr-1.5" /> Employee submission</p>
      <h1 className="font-display text-3xl md:text-4xl font-extrabold text-ink tracking-tight">Tell us about you.</h1>
      <p className="mt-2 text-muted leading-relaxed">Fill the form below — HR will review your details and your profile will appear in the directory once approved. Fields marked <span className="text-amber2-600 font-bold">*</span> are required.</p>
    </div>
  );
}

function Success({ onAgain }) {
  return (
    <div className="clay-card p-10 text-center animate-fadeUp">
      <div className="h-16 w-16 rounded-full bg-sage-50 text-sage-600 grid place-items-center mx-auto shadow-clay-sm">
        <CheckCircle2 className="w-8 h-8" />
      </div>
      <h1 className="font-display text-3xl md:text-4xl font-extrabold text-ink mt-5">Submitted — thank you.</h1>
      <p className="text-muted mt-3 max-w-md mx-auto">HR will review your details shortly. You'll see your profile in the company directory once approved.</p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link to="/" className="clay-btn inline-flex items-center gap-2"><ArrowLeft className="w-4 h-4" /> Back to landing</Link>
        <button onClick={onAgain} className="clay-btn-primary inline-flex items-center gap-2"><RotateCcw className="w-4 h-4" /> Submit another</button>
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="clay-card p-10 space-y-6 animate-pulse">
      <div className="h-8 w-1/2 bg-canvas rounded" />
      <div className="h-4 w-3/4 bg-canvas rounded" />
      <div className="grid md:grid-cols-2 gap-4">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-12 bg-canvas rounded-clay-sm" />)}
      </div>
    </div>
  );
}
