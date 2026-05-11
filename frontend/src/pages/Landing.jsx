import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, Users, TrendingUp, Building2, Star, ChevronRight, ArrowRight,
  Send, Inbox, Shield, Sparkles, Lock, CheckCircle2, X, Filter,
  Mail, Phone, MapPin, BadgeCheck, GraduationCap, Briefcase, Layers,
  LineChart, MessageSquare, FileSpreadsheet, UserPlus, ClipboardList,
} from 'lucide-react';

/* ─────────────────────────  Demo data  ────────────────────────────── */

const EMPLOYEES = [
  { id: 1,  name: 'Aanya Mehta',   designation: 'Design Lead',          department: 'Design',      manager: 'V. Rao',     total: 12, jft: 5, comm: 9.5, tier: 'Lead',   commTier: 'Excellent', skills: ['Figma', 'Design Systems', 'Research', 'Brand'],         project: 'Atlas Design Refresh',    color: 'sage' },
  { id: 2,  name: 'Vikram Rao',    designation: 'Engineering Manager',  department: 'Engineering', manager: 'CEO',        total: 11, jft: 7, comm: 8.7, tier: 'Lead',   commTier: 'Strong',    skills: ['Architecture', 'Mentoring', 'Go', 'AWS'],               project: 'Platform Modernisation',  color: 'slate2' },
  { id: 3,  name: 'Priya Sharma',  designation: 'Senior Engineer',      department: 'Engineering', manager: 'V. Rao',     total: 7,  jft: 4, comm: 8.2, tier: 'Senior', commTier: 'Strong',    skills: ['TypeScript', 'React', 'Node.js', 'Postgres'],           project: 'Insights Dashboard v3',   color: 'sage' },
  { id: 4,  name: 'Marcus Chen',   designation: 'Product Lead',         department: 'Product',     manager: 'CEO',        total: 10, jft: 3, comm: 9.1, tier: 'Lead',   commTier: 'Excellent', skills: ['Strategy', 'Discovery', 'Roadmaps', 'Analytics'],       project: 'North-Star Initiative',   color: 'amber2' },
  { id: 5,  name: 'Sarah Connor',  designation: 'Marketing Manager',    department: 'Marketing',   manager: 'CEO',        total: 8,  jft: 2, comm: 8.8, tier: 'Senior', commTier: 'Strong',    skills: ['Content', 'SEO', 'Lifecycle', 'Brand'],                 project: 'Spring Launch Campaign',  color: 'amber2' },
  { id: 6,  name: 'Ravi Patel',    designation: 'Account Executive',    department: 'Sales',       manager: 'S. Connor',  total: 4,  jft: 4, comm: 7.5, tier: 'Mid',    commTier: 'Strong',    skills: ['Enterprise Sales', 'Negotiation', 'Salesforce'],         project: 'Q3 Enterprise Pipeline',  color: 'amber2' },
  { id: 7,  name: 'Diana Wu',      designation: 'UX Researcher',        department: 'Design',      manager: 'A. Mehta',   total: 6,  jft: 2, comm: 9.0, tier: 'Senior', commTier: 'Excellent', skills: ['Research', 'Usability', 'Synthesis', 'Interviews'],     project: 'Persona Refresh',         color: 'sage' },
  { id: 8,  name: 'Omar Hadid',    designation: 'Backend Engineer',     department: 'Engineering', manager: 'V. Rao',     total: 6,  jft: 2, comm: 7.8, tier: 'Senior', commTier: 'Strong',    skills: ['Go', 'Postgres', 'Kafka', 'Distributed'],               project: 'Event Pipeline',          color: 'sage' },
  { id: 9,  name: 'Lena Park',     designation: 'HR Business Partner',  department: 'HR',          manager: 'CEO',        total: 5,  jft: 5, comm: 8.5, tier: 'Mid',    commTier: 'Strong',    skills: ['Coaching', 'Policy', 'Talent', 'Comp'],                 project: 'Career Ladder Rollout',   color: 'slate2' },
  { id: 10, name: 'James Cole',    designation: 'Operations Analyst',   department: 'Operations',  manager: 'L. Park',    total: 1,  jft: 1, comm: 6.4, tier: 'Junior', commTier: 'Good',      skills: ['SQL', 'Excel', 'Reporting'],                            project: 'Vendor Audit',            color: 'slate2' },
  { id: 11, name: 'Iris Bauer',    designation: 'Finance Lead',         department: 'Finance',     manager: 'CEO',        total: 11, jft: 4, comm: 8.6, tier: 'Lead',   commTier: 'Strong',    skills: ['FP&A', 'Audit', 'Forecasting'],                          project: 'Annual Plan FY27',        color: 'amber2' },
  { id: 12, name: 'Kenji Sato',    designation: 'Frontend Engineer',    department: 'Engineering', manager: 'P. Sharma',  total: 3,  jft: 1, comm: 7.9, tier: 'Mid',    commTier: 'Strong',    skills: ['React', 'TypeScript', 'CSS', 'Testing'],                project: 'Insights Dashboard v3',   color: 'sage' },
];

const DEPARTMENTS = ['Engineering', 'Design', 'Product', 'Sales', 'Marketing', 'HR', 'Operations', 'Finance'];
const TIERS = ['Lead', 'Senior', 'Mid', 'Junior'];

/* ─────────────────────────  Atoms  ────────────────────────────── */

function Avatar({ name, size = 'md', tone = 'slate2' }) {
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  const sizes = { sm: 'h-9 w-9 text-sm', md: 'h-12 w-12 text-base', lg: 'h-20 w-20 text-2xl', xl: 'h-28 w-28 text-3xl' };
  const tones = {
    sage:   'from-sage-100 to-sage-200 text-sage-700',
    amber2: 'from-amber2-100 to-amber2-200 text-amber2-700',
    slate2: 'from-slate2-100 to-slate2-200 text-slate2-700',
    brand:  'from-brand-50 to-brand-200 text-brand-700',
  };
  return (
    <div className={`shrink-0 rounded-full bg-gradient-to-br ${tones[tone] || tones.slate2} ${sizes[size]} grid place-items-center font-display font-bold shadow-clay-xs`}>
      <span>{initials}</span>
    </div>
  );
}

function TierBadge({ value }) {
  const map = {
    Lead:   'bg-amber2-50 text-amber2-700',
    Senior: 'bg-sage-50  text-sage-700',
    Mid:    'bg-slate2-50 text-slate2-700',
    Junior: 'bg-canvas   text-muted',
  };
  return <span className={`clay-chip ${map[value] || map.Mid}`}>{value}</span>;
}

function CommBadge({ value }) {
  const map = {
    Excellent:  'bg-sage-50 text-sage-700',
    Strong:     'bg-slate2-50 text-slate2-700',
    Good:       'bg-amber2-50 text-amber2-700',
    Developing: 'bg-canvas text-muted',
  };
  return <span className={`clay-chip ${map[value] || map.Good}`}>{value}</span>;
}

function StatTile({ icon: Icon, label, value, sub, accent = 'slate2' }) {
  const accentRing = {
    sage:   'bg-sage-50 text-sage-700',
    amber2: 'bg-amber2-50 text-amber2-700',
    slate2: 'bg-slate2-50 text-slate2-700',
  }[accent];
  return (
    <div className="clay-card-sm p-5 flex items-center gap-4">
      <div className={`h-12 w-12 rounded-2xl grid place-items-center ${accentRing} shadow-clay-xs`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wider text-muted font-semibold">{label}</p>
        <p className="font-display text-2xl font-bold text-ink leading-tight">{value}</p>
        {sub && <p className="text-xs text-muted mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

/* ─────────────────────────  Sections  ────────────────────────────── */

function Nav() {
  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-canvas/70 border-b border-hairline/60">
      <div className="w-full px-6 lg:px-12 xl:px-20 py-3.5 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-ink text-paper shadow-clay-sm grid place-items-center font-display font-extrabold">JF</div>
          <div className="leading-tight">
            <p className="font-display font-bold text-ink">JFT EMS</p>
            <p className="text-[11px] text-muted -mt-0.5">Employee Management, refined</p>
          </div>
        </Link>
        <nav className="hidden md:flex items-center gap-1 text-sm font-semibold text-muted">
          <a href="#portals"    className="px-3 py-2 hover:text-ink transition">Portals</a>
          <a href="#dashboard"  className="px-3 py-2 hover:text-ink transition">Dashboard</a>
          <a href="#profile"    className="px-3 py-2 hover:text-ink transition">Profile</a>
          <a href="#permissions" className="px-3 py-2 hover:text-ink transition">Permissions</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/submit" className="clay-btn hidden sm:inline-flex items-center gap-2 py-2.5 text-sm">
            <Send className="w-4 h-4" /> Submit details
          </Link>
          <Link to="/login" className="clay-btn-primary inline-flex items-center gap-2 py-2.5 text-sm">
            Sign in <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* soft floating background shapes */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 -left-20 h-80 w-80 rounded-full bg-sage-200/40 blur-3xl animate-blob" />
        <div className="absolute top-10 right-0  h-72 w-72 rounded-full bg-slate2-200/40 blur-3xl animate-blob" style={{ animationDelay: '4s' }} />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-amber2-200/35 blur-3xl animate-blob" style={{ animationDelay: '8s' }} />
      </div>

      <div className="w-full px-6 lg:px-12 xl:px-20 pt-16 pb-12 md:pt-24 md:pb-20">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 animate-fadeUp">
            <span className="clay-pill inline-flex items-center gap-2 mb-6 text-muted">
              <span className="h-2 w-2 rounded-full bg-sage-400 animate-shimmer" />
              Three portals · One source of truth
            </span>
            <h1 className="font-display text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-ink leading-[1.05]">
              People records,
              <span className="block">
                quietly <span className="relative inline-block">
                  <span className="relative z-10">excellent.</span>
                  <span className="absolute inset-x-0 -bottom-2 h-3 bg-amber2-200/60 rounded-full -z-0" />
                </span>
              </span>
            </h1>
            <p className="mt-6 text-lg text-muted max-w-xl leading-relaxed">
              A claymorphic employee management system for HR teams who care about precision.
              Submit, approve, search, and govern — across three role-aware portals built on one tidy database.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/submit" className="clay-btn-primary inline-flex items-center gap-2">
                Try the employee form <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/login" className="clay-btn inline-flex items-center gap-2">
                <Lock className="w-4 h-4" /> Admin sign-in
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-muted">
              <span className="inline-flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-sage-600" /> JWT + httpOnly cookie</span>
              <span className="inline-flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-sage-600" /> SQLite, single-file backups</span>
              <span className="inline-flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-sage-600" /> Dynamic form builder</span>
            </div>
          </div>

          {/* preview tile */}
          <div className="lg:col-span-5 animate-fadeUp" style={{ animationDelay: '120ms' }}>
            <div className="clay-card p-6 md:p-7 relative">
              <div className="flex items-center justify-between mb-5">
                <p className="font-display font-bold text-ink">Today</p>
                <span className="clay-pill text-xs text-muted">Live</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <StatTile icon={Users} label="Employees" value="148" sub="↑ 12 this month" accent="slate2" />
                <StatTile icon={TrendingUp} label="Lead + Senior" value="42%" sub="62 of 148" accent="sage" />
                <StatTile icon={Building2} label="Departments" value="8" sub="Active" accent="amber2" />
                <StatTile icon={Star} label="Avg comm" value="8.2" sub="/ 10" accent="slate2" />
              </div>

              <div className="mt-5 clay-card-sm p-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs uppercase tracking-wider text-muted font-semibold">Pending reviews</p>
                  <span className="clay-chip bg-amber2-50 text-amber2-700">3 new</span>
                </div>
                {EMPLOYEES.slice(0, 3).map((e) => (
                  <div key={e.id} className="flex items-center gap-3 py-2">
                    <Avatar name={e.name} size="sm" tone={e.color} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink truncate">{e.name}</p>
                      <p className="text-xs text-muted truncate">{e.designation} · {e.department}</p>
                    </div>
                    <span className="clay-chip bg-sage-50 text-sage-700 hidden sm:inline">Approve</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function PortalCards() {
  const portals = [
    {
      key: 'employee', icon: Send, color: 'sage', shadow: 'shadow-clay-sage',
      tag: 'Public · No login',
      title: 'Employee Submission',
      blurb: 'A shareable link. The form renders dynamically from your field schema and validates as people type.',
      bullets: ['Photo upload (≤ 2 MB)', '10 core fields + custom', 'Live validation'],
      sample: (
        <div className="space-y-2.5">
          <div className="clay-card-sm px-3.5 py-2.5 flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-muted font-semibold">Full name</span>
            <span className="ml-auto text-sm font-semibold text-ink">Aanya Mehta</span>
          </div>
          <div className="clay-card-sm px-3.5 py-2.5 flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-muted font-semibold">Department</span>
            <span className="ml-auto clay-chip bg-sage-50 text-sage-700">Design</span>
          </div>
          <div className="clay-card-sm px-3.5 py-2.5 flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-muted font-semibold">Comm score</span>
            <span className="ml-auto text-sm font-bold text-ink">9.5 / 10</span>
          </div>
          <button className="clay-btn-primary w-full !py-2.5 mt-1 text-sm">Submit for review</button>
        </div>
      ),
    },
    {
      key: 'hr', icon: Inbox, color: 'amber2', shadow: 'shadow-clay-amber',
      tag: 'HR · Authenticated',
      title: 'HR Approval Queue',
      blurb: 'Review submissions one by one or in bulk. Approve to publish, reject with a reason. Every action lands in audit.',
      bullets: ['Approve or reject', 'Bulk upload via Excel', 'Audit own actions'],
      sample: (
        <div className="space-y-2.5">
          {EMPLOYEES.slice(0, 3).map((e, i) => (
            <div key={e.id} className="clay-card-sm px-3 py-2.5 flex items-center gap-3">
              <Avatar name={e.name} size="sm" tone={e.color} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink truncate">{e.name}</p>
                <p className="text-[11px] text-muted truncate">{e.department}</p>
              </div>
              {i === 0 ? (
                <span className="clay-chip bg-sage-50 text-sage-700">Approve</span>
              ) : i === 1 ? (
                <span className="clay-chip bg-amber2-50 text-amber2-700">Pending</span>
              ) : (
                <span className="clay-chip bg-canvas text-muted">Review</span>
              )}
            </div>
          ))}
        </div>
      ),
    },
    {
      key: 'super', icon: Shield, color: 'slate2', shadow: 'shadow-clay-slate',
      tag: 'Super Admin · Privileged',
      title: 'Super Admin Console',
      blurb: 'The full keys. Create HR accounts, shape the form schema, watch the full audit log across the whole org.',
      bullets: ['Create / disable HR users', 'Design custom fields', 'Org-wide audit log'],
      sample: (
        <div className="space-y-2.5">
          <div className="clay-card-sm px-3.5 py-2.5 flex items-center gap-3">
            <div className="h-8 w-8 rounded-xl bg-slate2-50 text-slate2-700 grid place-items-center shadow-clay-xs"><UserPlus className="w-4 h-4" /></div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-ink">New HR user</p>
              <p className="text-[11px] text-muted">l.park@company.com · forced reset</p>
            </div>
            <span className="clay-chip bg-sage-50 text-sage-700">+ Add</span>
          </div>
          <div className="clay-card-sm px-3.5 py-2.5 flex items-center gap-3">
            <div className="h-8 w-8 rounded-xl bg-amber2-50 text-amber2-700 grid place-items-center shadow-clay-xs"><Layers className="w-4 h-4" /></div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-ink">Custom field</p>
              <p className="text-[11px] text-muted">Date of joining · required</p>
            </div>
            <span className="clay-chip bg-slate2-50 text-slate2-700">Saved</span>
          </div>
          <div className="clay-card-sm px-3.5 py-2.5 flex items-center gap-3">
            <div className="h-8 w-8 rounded-xl bg-slate2-50 text-slate2-700 grid place-items-center shadow-clay-xs"><ClipboardList className="w-4 h-4" /></div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-ink">Audit · 12 events today</p>
              <p className="text-[11px] text-muted">3 approvals · 1 field edit</p>
            </div>
          </div>
        </div>
      ),
    },
  ];

  return (
    <section id="portals" className="py-20 md:py-28">
      <div className="w-full px-6 lg:px-12 xl:px-20">
        <div className="max-w-2xl">
          <p className="clay-pill inline-flex text-muted text-xs mb-4"><Sparkles className="w-3.5 h-3.5 mr-1.5" /> Three doors</p>
          <h2 className="font-display text-4xl md:text-5xl font-extrabold text-ink tracking-tight">A portal for every role.</h2>
          <p className="mt-4 text-muted text-lg leading-relaxed">Each surface is shaped around what that role actually needs — no more, no less. The same database, three different lenses.</p>
        </div>

        <div className="mt-12 grid md:grid-cols-3 gap-6 md:gap-7">
          {portals.map((p, i) => (
            <article key={p.key}
                     className={`clay-card p-7 ${p.shadow} animate-fadeUp relative overflow-hidden`}
                     style={{ animationDelay: `${i * 100}ms` }}>
              <div className="flex items-start justify-between mb-5">
                <div className={`h-12 w-12 rounded-2xl bg-${p.color}-50 text-${p.color}-700 grid place-items-center shadow-clay-xs`}>
                  <p.icon className="w-5 h-5" />
                </div>
                <span className={`clay-chip bg-${p.color}-50 text-${p.color}-700`}>{p.tag}</span>
              </div>
              <h3 className="font-display text-2xl font-bold text-ink">{p.title}</h3>
              <p className="mt-2 text-muted leading-relaxed">{p.blurb}</p>

              <ul className="mt-5 space-y-2">
                {p.bullets.map((b) => (
                  <li key={b} className="flex items-center gap-2 text-sm text-ink">
                    <CheckCircle2 className={`w-4 h-4 text-${p.color}-600 shrink-0`} /> {b}
                  </li>
                ))}
              </ul>

              <div className="mt-6 pt-6 border-t border-hairline/80">
                {p.sample}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function DashboardDemo() {
  const [q, setQ] = useState('');
  const [activeDept, setActiveDept] = useState(null);
  const [activeTier, setActiveTier] = useState(null);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return EMPLOYEES.filter((e) => {
      if (term && !`${e.name} ${e.designation} ${e.skills.join(' ')}`.toLowerCase().includes(term)) return false;
      if (activeDept && e.department !== activeDept) return false;
      if (activeTier && e.tier !== activeTier) return false;
      return true;
    });
  }, [q, activeDept, activeTier]);

  const stats = useMemo(() => {
    const total = filtered.length;
    const leadSenior = filtered.filter((e) => e.tier === 'Lead' || e.tier === 'Senior').length;
    const avg = total ? (filtered.reduce((s, e) => s + e.total, 0) / total).toFixed(1) : '0.0';
    const depts = new Set(filtered.map((e) => e.department)).size;
    return { total, leadSenior, avg, depts };
  }, [filtered]);

  const deptCounts = useMemo(() => {
    const counts = {};
    for (const d of DEPARTMENTS) counts[d] = EMPLOYEES.filter((e) => e.department === d).length;
    return counts;
  }, []);
  const maxCount = Math.max(...Object.values(deptCounts));

  return (
    <section id="dashboard" className="py-20 md:py-28">
      <div className="w-full px-6 lg:px-12 xl:px-20">
        <div className="max-w-2xl">
          <p className="clay-pill inline-flex text-muted text-xs mb-4"><LineChart className="w-3.5 h-3.5 mr-1.5" /> Dashboard preview</p>
          <h2 className="font-display text-4xl md:text-5xl font-extrabold text-ink tracking-tight">Your team at a glance.</h2>
          <p className="mt-4 text-muted text-lg leading-relaxed">Live stats, instant search, multi-axis filters. Open any card to land in a game-card profile.</p>
        </div>

        <div className="mt-12 clay-card p-6 md:p-8">
          {/* stat strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-5">
            <StatTile icon={Users}       label="Showing"        value={stats.total}     sub={`of ${EMPLOYEES.length} total`} accent="slate2" />
            <StatTile icon={TrendingUp}  label="Lead + Senior"  value={stats.leadSenior} sub={`${stats.total ? Math.round(100 * stats.leadSenior / stats.total) : 0}% of filter`} accent="sage" />
            <StatTile icon={Briefcase}   label="Avg experience" value={`${stats.avg} y`} sub="all-time" accent="amber2" />
            <StatTile icon={Building2}   label="Departments"    value={stats.depts}     sub="in view" accent="slate2" />
          </div>

          <div className="grid md:grid-cols-12 gap-6 md:gap-7 mt-7">
            {/* sidebar filters */}
            <aside className="md:col-span-3 space-y-5">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted font-bold mb-3 flex items-center gap-1.5"><Filter className="w-3.5 h-3.5" /> Department</p>
                <div className="space-y-2">
                  {DEPARTMENTS.map((d) => {
                    const active = activeDept === d;
                    return (
                      <button key={d}
                              onClick={() => setActiveDept(active ? null : d)}
                              className={`w-full clay-card-sm px-3 py-2 text-left flex items-center justify-between transition ${active ? 'shadow-clay-press' : ''}`}>
                        <span className={`text-sm font-semibold ${active ? 'text-ink' : 'text-muted'}`}>{d}</span>
                        <span className="flex items-center gap-2">
                          <span className="h-1.5 rounded-full bg-slate2-200/70 overflow-hidden block w-12">
                            <span className="block h-full bg-slate2-400 rounded-full" style={{ width: `${(deptCounts[d] / maxCount) * 100}%` }} />
                          </span>
                          <span className={`text-xs font-bold ${active ? 'text-ink' : 'text-muted'}`}>{deptCounts[d]}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted font-bold mb-3 flex items-center gap-1.5">Experience tier</p>
                <div className="flex flex-wrap gap-2">
                  {TIERS.map((t) => {
                    const active = activeTier === t;
                    return (
                      <button key={t}
                              onClick={() => setActiveTier(active ? null : t)}
                              className={`clay-chip ${active ? 'bg-ink text-paper' : 'bg-paper text-muted shadow-clay-xs hover:text-ink'}`}>
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>

              {(activeDept || activeTier || q) && (
                <button onClick={() => { setActiveDept(null); setActiveTier(null); setQ(''); }}
                        className="text-xs font-semibold text-muted hover:text-ink inline-flex items-center gap-1">
                  <X className="w-3.5 h-3.5" /> Clear all
                </button>
              )}
            </aside>

            {/* search + grid */}
            <div className="md:col-span-9">
              <div className="relative mb-5">
                <Search className="w-5 h-5 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search by name, role, or skill…"
                  className="clay-input pl-12 pr-4 py-3.5 text-base"
                />
              </div>

              {filtered.length === 0 ? (
                <div className="clay-card-sm p-10 text-center">
                  <p className="font-display text-lg font-bold text-ink">No one matches that filter.</p>
                  <p className="text-muted text-sm mt-1">Try clearing search or a tier.</p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filtered.map((e, i) => (
                    <article key={e.id}
                             className="clay-card-sm p-4 hover:shadow-clay transition cursor-pointer animate-fadeUp"
                             style={{ animationDelay: `${i * 30}ms` }}>
                      <div className="flex items-start gap-3">
                        <Avatar name={e.name} tone={e.color} />
                        <div className="min-w-0 flex-1">
                          <p className="font-display font-bold text-ink truncate">{e.name}</p>
                          <p className="text-xs text-muted truncate">{e.designation}</p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <TierBadge value={e.tier} />
                            <span className="clay-chip bg-canvas text-muted">{e.department}</span>
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 pt-3 border-t border-hairline/80 flex items-center justify-between text-xs text-muted">
                        <span>{e.total}y total · {e.jft}y JFT</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-ink">
                          <Star className="w-3.5 h-3.5 text-amber2-400" /> {e.comm.toFixed(1)}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function GameCardSample() {
  const [idx, setIdx] = useState(0);
  const e = EMPLOYEES[idx];
  const next = () => setIdx((i) => (i + 1) % EMPLOYEES.length);

  return (
    <section id="profile" className="py-20 md:py-28">
      <div className="w-full px-6 lg:px-12 xl:px-20">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <p className="clay-pill inline-flex text-muted text-xs mb-4"><BadgeCheck className="w-3.5 h-3.5 mr-1.5" /> Game-card profile</p>
            <h2 className="font-display text-4xl md:text-5xl font-extrabold text-ink tracking-tight">A trading card for every teammate.</h2>
            <p className="mt-4 text-muted text-lg leading-relaxed">Every profile presents the same chassis — photo, role, tiers, skills, current project — so two glances tell you everything that matters.</p>

            <div className="mt-6 space-y-3">
              <div className="flex items-start gap-3 text-sm">
                <div className="h-8 w-8 rounded-xl bg-sage-50 text-sage-700 grid place-items-center shadow-clay-xs"><GraduationCap className="w-4 h-4" /></div>
                <div>
                  <p className="font-semibold text-ink">Tiers are computed, not typed</p>
                  <p className="text-muted">Lead / Senior / Mid / Junior from experience · Excellent / Strong / Good / Developing from comm score.</p>
                </div>
              </div>
              <div className="flex items-start gap-3 text-sm">
                <div className="h-8 w-8 rounded-xl bg-amber2-50 text-amber2-700 grid place-items-center shadow-clay-xs"><Layers className="w-4 h-4" /></div>
                <div>
                  <p className="font-semibold text-ink">Custom fields render here too</p>
                  <p className="text-muted">Whatever HR adds in the form builder shows up alongside the core fields automatically.</p>
                </div>
              </div>
              <div className="flex items-start gap-3 text-sm">
                <div className="h-8 w-8 rounded-xl bg-slate2-50 text-slate2-700 grid place-items-center shadow-clay-xs"><MessageSquare className="w-4 h-4" /></div>
                <div>
                  <p className="font-semibold text-ink">One-click edit or delete</p>
                  <p className="text-muted">HR and Super Admin can amend records — every change recorded in the audit log.</p>
                </div>
              </div>
            </div>

            <button onClick={next} className="clay-btn mt-7 inline-flex items-center gap-2 text-sm">
              Show another profile <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7">
            <div className="clay-card p-7 md:p-8 relative overflow-hidden">
              {/* color accent */}
              <div className={`absolute -top-20 -right-20 h-72 w-72 rounded-full blur-3xl opacity-40 bg-${e.color}-200`} />
              <div className="flex items-start gap-5 relative">
                <Avatar name={e.name} size="xl" tone={e.color} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs uppercase tracking-widest text-muted font-bold">{e.department} · reports to {e.manager}</p>
                  <h3 className="font-display text-3xl md:text-4xl font-extrabold text-ink leading-tight mt-1">{e.name}</h3>
                  <p className="text-muted font-semibold mt-0.5">{e.designation}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <TierBadge value={e.tier} />
                    <CommBadge value={e.commTier} />
                    <span className="clay-chip bg-canvas text-muted">{e.commTier === 'Excellent' ? '⭐ Top comm' : 'Comm ' + e.comm.toFixed(1)}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-7">
                <div className="clay-card-sm p-4">
                  <p className="text-[10px] uppercase tracking-wider text-muted font-bold">Total exp</p>
                  <p className="font-display text-2xl font-extrabold text-ink mt-1">{e.total} <span className="text-base font-bold text-muted">y</span></p>
                </div>
                <div className="clay-card-sm p-4">
                  <p className="text-[10px] uppercase tracking-wider text-muted font-bold">At JFT</p>
                  <p className="font-display text-2xl font-extrabold text-ink mt-1">{e.jft} <span className="text-base font-bold text-muted">y</span></p>
                </div>
                <div className="clay-card-sm p-4">
                  <p className="text-[10px] uppercase tracking-wider text-muted font-bold">Comm score</p>
                  <p className="font-display text-2xl font-extrabold text-ink mt-1">{e.comm.toFixed(1)}<span className="text-base font-bold text-muted"> / 10</span></p>
                </div>
                <div className="clay-card-sm p-4">
                  <p className="text-[10px] uppercase tracking-wider text-muted font-bold">Tier</p>
                  <p className="font-display text-2xl font-extrabold text-ink mt-1">{e.tier}</p>
                </div>
              </div>

              <div className="mt-7">
                <p className="text-[11px] uppercase tracking-wider text-muted font-bold mb-2">Primary skills</p>
                <div className="flex flex-wrap gap-2">
                  {e.skills.map((s) => (
                    <span key={s} className="clay-chip bg-paper text-ink shadow-clay-xs">{s}</span>
                  ))}
                </div>
              </div>

              <div className="mt-6 clay-card-sm p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-amber2-50 text-amber2-700 grid place-items-center shadow-clay-xs">
                  <Briefcase className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-wider text-muted font-bold">Current project</p>
                  <p className="font-semibold text-ink truncate">{e.project}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function RoleMatrix() {
  const rows = [
    ['Open public submission form',    'public', 'public', 'public'],
    ['Submit own employee details',    'yes',    'no',     'no'],
    ['Sign in to admin console',       'no',     'yes',    'yes'],
    ['View dashboard / search / filter','no',    'yes',    'yes'],
    ['Approve or reject submissions',  'no',     'yes',    'yes'],
    ['Bulk upload via Excel',          'no',     'yes',    'yes'],
    ['Add or edit form fields',        'no',     'yes',    'yes'],
    ['Edit / delete approved records', 'no',     'yes',    'yes'],
    ['Create / delete HR accounts',    'no',     'no',     'yes'],
    ['View audit log',                 'no',     'own',    'all'],
  ];

  const Cell = ({ value }) => {
    if (value === 'public') return <span className="clay-chip bg-canvas text-muted">Public</span>;
    if (value === 'yes')    return <CheckCircle2 className="w-5 h-5 text-sage-600 mx-auto" />;
    if (value === 'no')     return <span className="text-hairline">—</span>;
    if (value === 'own')    return <span className="clay-chip bg-amber2-50 text-amber2-700">Own actions</span>;
    if (value === 'all')    return <span className="clay-chip bg-slate2-50 text-slate2-700">All actions</span>;
    return null;
  };

  return (
    <section id="permissions" className="py-20 md:py-28">
      <div className="w-full px-6 lg:px-12 xl:px-20">
        <div className="max-w-2xl">
          <p className="clay-pill inline-flex text-muted text-xs mb-4"><Lock className="w-3.5 h-3.5 mr-1.5" /> Permissions</p>
          <h2 className="font-display text-4xl md:text-5xl font-extrabold text-ink tracking-tight">Two ranks of trust.</h2>
          <p className="mt-4 text-muted text-lg leading-relaxed">HR runs the day-to-day. Super Admin holds the keys. The matrix is visible and intentional.</p>
        </div>

        <div className="mt-12 clay-card p-2 md:p-3 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-muted font-bold">
                <th className="px-5 py-4">Capability</th>
                <th className="px-5 py-4 text-center">Employee</th>
                <th className="px-5 py-4 text-center">HR</th>
                <th className="px-5 py-4 text-center">Super Admin</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, ...vals], i) => (
                <tr key={label} className={`${i % 2 ? 'bg-canvas/40' : ''}`}>
                  <td className="px-5 py-3.5 font-semibold text-ink">{label}</td>
                  {vals.map((v, j) => (
                    <td key={j} className="px-5 py-3.5 text-center"><Cell value={v} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="pb-24">
      <div className="w-full px-6 lg:px-12 xl:px-20">
        <div className="clay-card relative overflow-hidden p-10 md:p-14 text-center">
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-72 w-[40rem] rounded-full bg-sage-200/30 blur-3xl" />
          <p className="clay-pill inline-flex text-muted text-xs mb-4 mx-auto"><Sparkles className="w-3.5 h-3.5 mr-1.5" /> Ready when you are</p>
          <h2 className="font-display text-4xl md:text-5xl font-extrabold text-ink tracking-tight">Bring your team into focus.</h2>
          <p className="mt-4 text-muted text-lg max-w-xl mx-auto">Spin up the form, share the link, watch the cards roll in. Nothing to host. Nothing to negotiate.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/submit" className="clay-btn-primary inline-flex items-center gap-2">
              Open submission form <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/login" className="clay-btn inline-flex items-center gap-2">
              <Lock className="w-4 h-4" /> Admin sign-in
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="pb-10">
      <div className="w-full px-6 lg:px-12 xl:px-20 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-xl bg-ink text-paper grid place-items-center font-display font-extrabold text-xs shadow-clay-xs">JF</div>
          <span>JFT EMS · Built quietly · {new Date().getFullYear()}</span>
        </div>
        <div className="flex items-center gap-5">
          <a href="#portals" className="hover:text-ink">Portals</a>
          <a href="#dashboard" className="hover:text-ink">Dashboard</a>
          <a href="#profile" className="hover:text-ink">Profile</a>
          <a href="#permissions" className="hover:text-ink">Permissions</a>
        </div>
      </div>
    </footer>
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen">
      <Nav />
      <main>
        <Hero />
        <PortalCards />
        <DashboardDemo />
        <GameCardSample />
        <RoleMatrix />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
