import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Lock, User, Eye, EyeOff, ArrowRight, ArrowLeft, ShieldCheck, AlertCircle, KeyRound,
  CheckCircle2, Sparkles, Users as UsersIcon, Inbox, FileSpreadsheet,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { extractError } from '../api/client.js';

export default function Login() {
  const { user, ready, login, completePasswordChange } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/admin/dashboard';

  useEffect(() => {
    if (ready && user && !user.must_change_password) {
      navigate(redirectTo, { replace: true });
    }
  }, [ready, user, navigate, redirectTo]);

  if (!ready) return <Shell><Splash /></Shell>;
  if (user && user.must_change_password) {
    return <Shell><ChangePasswordPanel user={user} onDone={() => navigate(redirectTo, { replace: true })} completePasswordChange={completePasswordChange} /></Shell>;
  }
  return <Shell><SignInPanel onSignIn={login} /></Shell>;
}

/* ─── shell: full-screen two-pane ─── */

function Shell({ children }) {
  return (
    <div className="min-h-screen w-full grid lg:grid-cols-[1.05fr_1fr] xl:grid-cols-[1.15fr_1fr]">
      <BrandPane />
      <section className="relative min-h-screen flex items-center justify-center px-6 py-12 lg:py-16">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -top-32 -right-24 h-96 w-96 rounded-full bg-amber2-200/30 blur-3xl animate-blob" />
          <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-slate2-200/30 blur-3xl animate-blob" style={{ animationDelay: '6s' }} />
        </div>

        <div className="w-full max-w-xl">
          <div className="flex items-center justify-between mb-6 lg:hidden">
            <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink">
              <ArrowLeft className="w-4 h-4" /> Back to landing
            </Link>
            <Link to="/submit" className="text-sm text-muted hover:text-ink">Employee form →</Link>
          </div>
          {children}
          <p className="mt-6 text-center text-xs text-muted">
            Need access? Ask your Super Admin to create an HR account for you.
          </p>
        </div>
      </section>
    </div>
  );
}

function BrandPane() {
  return (
    <aside className="relative hidden lg:flex flex-col justify-between p-10 xl:p-14 bg-ink text-paper overflow-hidden">
      <div className="pointer-events-none absolute inset-0 opacity-90">
        <div className="absolute -top-40 -left-32 h-[28rem] w-[28rem] rounded-full bg-sage-400/30 blur-3xl animate-blob" />
        <div className="absolute top-1/3 -right-40 h-[28rem] w-[28rem] rounded-full bg-slate2-400/35 blur-3xl animate-blob" style={{ animationDelay: '5s' }} />
        <div className="absolute -bottom-32 left-1/4 h-[24rem] w-[24rem] rounded-full bg-amber2-400/25 blur-3xl animate-blob" style={{ animationDelay: '9s' }} />
      </div>

      <header className="relative flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-paper text-ink grid place-items-center font-display font-extrabold shadow-clay-sm">JF</div>
          <div className="leading-tight">
            <p className="font-display font-bold text-paper">JFT EMS</p>
            <p className="text-[11px] text-paper/60 -mt-0.5">Employee Management, refined</p>
          </div>
        </Link>
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-paper/80 hover:text-paper">
          <ArrowLeft className="w-4 h-4" /> Landing
        </Link>
      </header>

      <div className="relative max-w-2xl">
        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-paper/10 backdrop-blur text-xs font-semibold mb-6">
          <span className="h-2 w-2 rounded-full bg-sage-400 animate-shimmer" />
          Three portals · One source of truth
        </span>
        <h1 className="font-display text-5xl xl:text-6xl font-extrabold tracking-tight leading-[1.05]">
          People records,<br />
          quietly{' '}
          <span className="relative inline-block">
            <span className="relative z-10">excellent.</span>
            <span className="absolute inset-x-0 -bottom-2 h-3 bg-amber2-400/40 rounded-full -z-0" />
          </span>
        </h1>
        <p className="mt-6 text-lg text-paper/80 leading-relaxed max-w-xl">
          A claymorphic employee management system for HR teams who care about precision. Submit, approve, search, and govern — across three role-aware portals.
        </p>

        <div className="mt-10 grid grid-cols-3 gap-3">
          <FeatureTile icon={UsersIcon}         label="Dashboard" />
          <FeatureTile icon={Inbox}             label="Approvals" />
          <FeatureTile icon={FileSpreadsheet}   label="Bulk import" />
        </div>
      </div>

      <footer className="relative flex flex-wrap items-center justify-between gap-3 text-xs text-paper/60">
        <p>© {new Date().getFullYear()} JFT EMS · Built quietly</p>
        <div className="flex items-center gap-4">
          <Link to="/" className="hover:text-paper">Landing</Link>
          <Link to="/submit" className="hover:text-paper">Employee form</Link>
        </div>
      </footer>
    </aside>
  );
}

function FeatureTile({ icon: Icon, label }) {
  return (
    <div className="rounded-clay-sm bg-paper/10 backdrop-blur p-4 flex flex-col items-start gap-3">
      <div className="h-10 w-10 rounded-2xl bg-paper/15 grid place-items-center">
        <Icon className="w-4 h-4 text-paper" />
      </div>
      <span className="text-xs font-semibold text-paper">{label}</span>
    </div>
  );
}

/* ─── states ─── */

function Splash() {
  return (
    <div className="clay-card p-10 grid place-items-center">
      <div className="h-10 w-10 rounded-full border-2 border-hairline border-t-ink animate-spin" />
      <p className="mt-4 text-sm text-muted">Checking your session…</p>
    </div>
  );
}

function SignInPanel({ onSignIn }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw]     = useState(false);
  const [error, setError]       = useState(null);
  const [busy, setBusy]         = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) { setError('Username and password are required.'); return; }
    setBusy(true);
    try { await onSignIn(username.trim(), password); }
    catch (err) { setError(extractError(err, 'Could not sign in.')); }
    finally { setBusy(false); }
  }

  return (
    <div className="clay-card p-8 md:p-10 animate-fadeUp">
      <Header eyebrow="Admin sign-in" title="Welcome back" sub="Use the credentials your administrator provided. HR and Super Admins land on the same dashboard — the privileged tabs simply unlock for Super Admins." icon={ShieldCheck} />

      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        <Field id="username" label="Username" icon={User} value={username} onChange={setUsername} placeholder="e.g. superadmin" autoComplete="username" autoFocus disabled={busy} />
        <Field id="password" label="Password" icon={Lock} type={showPw ? 'text' : 'password'} value={password} onChange={setPassword} placeholder="••••••••" autoComplete="current-password" disabled={busy}
               trailing={
                 <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? 'Hide password' : 'Show password'} className="text-muted hover:text-ink p-1">
                   {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                 </button>
               } />

        {error && (
          <div className="clay-card-sm bg-amber2-50/70 border border-amber2-100 px-4 py-3 flex items-start gap-3 text-sm text-amber2-700">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">{error}</p>
              {error.toLowerCase().includes('many') && (
                <p className="text-amber2-600 mt-0.5">Rate-limited at 5 failed attempts per 15 minutes per IP.</p>
              )}
            </div>
          </div>
        )}

        <button type="submit" disabled={busy || !username.trim() || !password}
                className="clay-btn-primary w-full inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
          {busy ? (<><span className="h-4 w-4 rounded-full border-2 border-paper/40 border-t-paper animate-spin" /> Signing you in…</>)
                : (<>Sign in <ArrowRight className="w-4 h-4" /></>)}
        </button>
      </form>

      <SecurityNote />
    </div>
  );
}

function ChangePasswordPanel({ user, onDone, completePasswordChange }) {
  const [current, setCurrent] = useState('');
  const [next, setNext]       = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow]       = useState(false);
  const [busy, setBusy]       = useState(false);
  const [error, setError]     = useState(null);

  const rules = [
    { label: 'At least 8 characters',        ok: next.length >= 8 },
    { label: 'Mixed letters and numbers',    ok: /[a-z]/i.test(next) && /\d/.test(next) },
    { label: 'Different from current',       ok: next.length > 0 && next !== current },
    { label: 'Matches confirmation',         ok: next.length > 0 && next === confirm },
  ];
  const allOk = rules.every((r) => r.ok);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    if (!allOk) { setError('Please satisfy every requirement before saving.'); return; }
    setBusy(true);
    try { await completePasswordChange(current, next); onDone(); }
    catch (err) { setError(extractError(err, 'Could not update password.')); }
    finally { setBusy(false); }
  }

  return (
    <div className="clay-card p-8 md:p-10 animate-fadeUp">
      <Header eyebrow={`Hi ${user.username} — first-time setup`} title="Choose a new password" sub="Your account was provisioned with a temporary password. Pick one only you know — you'll use this every time you sign in from now on." icon={KeyRound} />

      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        <Field id="current" label="Current (temporary) password" icon={Lock} type={show ? 'text' : 'password'} value={current} onChange={setCurrent} placeholder="As emailed to you" autoComplete="current-password" autoFocus disabled={busy} />
        <Field id="new" label="New password" icon={Lock} type={show ? 'text' : 'password'} value={next} onChange={setNext} placeholder="At least 8 characters" autoComplete="new-password" disabled={busy}
               trailing={
                 <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide passwords' : 'Show passwords'} className="text-muted hover:text-ink p-1">
                   {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                 </button>
               } />
        <Field id="confirm" label="Confirm new password" icon={Lock} type={show ? 'text' : 'password'} value={confirm} onChange={setConfirm} placeholder="Type it again" autoComplete="new-password" disabled={busy} />

        <ul className="clay-card-sm p-4 grid sm:grid-cols-2 gap-2 text-sm">
          {rules.map((r) => (
            <li key={r.label} className="flex items-center gap-2">
              <CheckCircle2 className={`w-4 h-4 shrink-0 ${r.ok ? 'text-sage-600' : 'text-hairline'}`} />
              <span className={r.ok ? 'text-ink' : 'text-muted'}>{r.label}</span>
            </li>
          ))}
        </ul>

        {error && (
          <div className="clay-card-sm bg-amber2-50/70 border border-amber2-100 px-4 py-3 flex items-start gap-3 text-sm text-amber2-700">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <p className="font-semibold">{error}</p>
          </div>
        )}

        <button type="submit" disabled={busy || !allOk}
                className="clay-btn-primary w-full inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
          {busy ? (<><span className="h-4 w-4 rounded-full border-2 border-paper/40 border-t-paper animate-spin" /> Saving…</>)
                : (<>Save and continue <ArrowRight className="w-4 h-4" /></>)}
        </button>
      </form>
    </div>
  );
}

/* ─── atoms ─── */

function Header({ eyebrow, title, sub, icon: Icon }) {
  return (
    <div>
      <div className="flex items-center gap-3 mb-3">
        <div className="h-12 w-12 rounded-2xl bg-ink text-paper grid place-items-center shadow-clay-sm"><Icon className="w-5 h-5" /></div>
        <p className="text-xs font-bold uppercase tracking-widest text-muted">{eyebrow}</p>
      </div>
      <h1 className="font-display text-3xl md:text-4xl font-extrabold text-ink tracking-tight">{title}</h1>
      <p className="mt-2.5 text-muted leading-relaxed">{sub}</p>
    </div>
  );
}

function Field({ id, label, icon: Icon, value, onChange, type = 'text', placeholder, autoComplete, autoFocus, disabled, trailing }) {
  return (
    <label htmlFor={id} className="block">
      <span className="text-[11px] font-bold uppercase tracking-wider text-muted">{label}</span>
      <div className="mt-1.5 relative">
        {Icon && (
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted pointer-events-none">
            <Icon className="w-4 h-4" />
          </span>
        )}
        <input id={id} name={id} type={type} value={value} onChange={(e) => onChange(e.target.value)}
               placeholder={placeholder} autoComplete={autoComplete} autoFocus={autoFocus} disabled={disabled}
               className={`clay-input ${Icon ? 'pl-11' : ''} ${trailing ? 'pr-11' : ''}`} />
        {trailing && (<span className="absolute right-3 top-1/2 -translate-y-1/2">{trailing}</span>)}
      </div>
    </label>
  );
}

function SecurityNote() {
  return (
    <div className="mt-7 pt-6 border-t border-hairline/80 text-xs text-muted space-y-2">
      <p className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-sage-600" /> Sessions ride in httpOnly cookies — invisible to JavaScript.</p>
      <p className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-sage-600" /> Passwords are bcrypt-hashed; nothing here stores them in plain text.</p>
      <p className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-sage-600" /> 5 failed attempts per 15 minutes per IP triggers a cooldown.</p>
    </div>
  );
}
