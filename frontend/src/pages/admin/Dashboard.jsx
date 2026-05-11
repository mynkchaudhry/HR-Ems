import { useEffect, useMemo, useState } from 'react';
import {
  Search, Users, TrendingUp, Building2, Briefcase, Filter, X, Star, Sparkles, RefreshCcw, Inbox,
  LayoutGrid, Table as TableIcon, ArrowUpDown, ArrowUp, ArrowDown,
} from 'lucide-react';
import { listEmployees, fetchStats, fetchManagers } from '../../api/employees.js';
import { extractError } from '../../api/client.js';
import { useDebounced } from '../../hooks/useDebounced.js';
import EmployeeDrawer from '../../components/EmployeeDrawer.jsx';

const TIERS = ['Lead', 'Senior', 'Mid', 'Junior'];
const COMM_TIERS = ['Excellent', 'Strong', 'Good', 'Developing'];

function tone(tier) {
  if (tier === 'Lead')   return { bg: 'bg-amber2-50',  text: 'text-amber2-700',  avatar: 'amber2' };
  if (tier === 'Senior') return { bg: 'bg-sage-50',    text: 'text-sage-700',    avatar: 'sage' };
  if (tier === 'Mid')    return { bg: 'bg-slate2-50',  text: 'text-slate2-700',  avatar: 'slate2' };
  return { bg: 'bg-canvas', text: 'text-muted', avatar: 'slate2' };
}

function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((s) => s[0]).join('').toUpperCase();
}

function Avatar({ name, tone: t = 'slate2', size = 'md', photoPath }) {
  const sizes = { sm: 'h-9 w-9 text-sm', md: 'h-12 w-12 text-base', lg: 'h-16 w-16 text-xl' };
  const toneClass = {
    sage:   'from-sage-100 to-sage-200 text-sage-700',
    amber2: 'from-amber2-100 to-amber2-200 text-amber2-700',
    slate2: 'from-slate2-100 to-slate2-200 text-slate2-700',
  }[t] || 'from-slate2-100 to-slate2-200 text-slate2-700';

  if (photoPath) {
    return (
      <img
        src={`/${photoPath}`}
        alt={name}
        className={`${sizes[size]} rounded-full object-cover shadow-clay-xs`}
        onError={(e) => { e.currentTarget.style.display = 'none'; }}
      />
    );
  }
  return (
    <div className={`shrink-0 rounded-full bg-gradient-to-br ${toneClass} ${sizes[size]} grid place-items-center font-display font-bold shadow-clay-xs`}>
      {initials(name)}
    </div>
  );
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
        {sub && <p className="text-xs text-muted mt-0.5 truncate">{sub}</p>}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 250);
  const [activeDepts, setActiveDepts] = useState([]);
  const [activeTiers, setActiveTiers] = useState([]);
  const [activeComm, setActiveComm]   = useState([]);
  const [activeManager, setActiveManager] = useState('');
  const [activeSkill, setActiveSkill] = useState('');
  const [openId, setOpenId] = useState(null);
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'
  const [sortKey, setSortKey] = useState('name');
  const [sortDir, setSortDir] = useState('asc');

  const [stats, setStats]       = useState(null);
  const [managers, setManagers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [bumpVersion, setBumpVersion] = useState(0);

  function toggle(set, val, setter) {
    setter(set.includes(val) ? set.filter((v) => v !== val) : [...set, val]);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [s, m] = await Promise.all([fetchStats(), fetchManagers()]);
        if (cancelled) return;
        setStats(s); setManagers(m);
      } catch (e) {
        if (!cancelled) setError(extractError(e));
      }
    })();
    return () => { cancelled = true; };
  }, [bumpVersion]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listEmployees({
      q: debouncedQ.trim() || undefined,
      dept: activeDepts,
      tier: activeTiers,
      comm: activeComm,
      manager: activeManager || undefined,
      skill: activeSkill || undefined,
    })
      .then((d) => { if (!cancelled) setEmployees(d.employees); })
      .catch((e) => { if (!cancelled) setError(extractError(e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [debouncedQ, activeDepts, activeTiers, activeComm, activeManager, activeSkill, bumpVersion]);

  const departments = useMemo(() => {
    if (!stats?.by_department) return [];
    return stats.by_department.map((d) => ({ name: d.department, count: d.count }));
  }, [stats]);
  const maxDeptCount = Math.max(1, ...departments.map((d) => d.count));

  const anyFilter = !!(debouncedQ || activeDepts.length || activeTiers.length || activeComm.length || activeManager || activeSkill);

  return (
    <div className="space-y-7">
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-muted font-bold">Overview</p>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold text-ink tracking-tight">Dashboard</h1>
          <p className="text-muted mt-1">{stats?.total ?? '…'} approved employees · {departments.length} departments active</p>
        </div>
        <button onClick={() => setBumpVersion((v) => v + 1)} className="clay-btn inline-flex items-center gap-2 py-2.5 text-sm">
          <RefreshCcw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* stats strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatTile icon={Users}       label="Total employees" value={stats?.total ?? '—'}              sub={`${departments.length} depts`}                 accent="slate2" />
        <StatTile icon={TrendingUp}  label="Lead + Senior"   value={stats?.lead_senior_count ?? '—'}  sub={stats?.total ? `${Math.round(100 * (stats.lead_senior_count || 0) / stats.total)}% of org` : ''} accent="sage" />
        <StatTile icon={Briefcase}   label="Avg experience"  value={`${stats?.avg_total_exp ?? '0'} y`} sub="all-time"                                      accent="amber2" />
        <StatTile icon={Star}        label="Avg comm score"  value={stats?.avg_comm_score ?? '0'}     sub="/ 10"                                          accent="slate2" />
      </div>

      {/* department-wise */}
      {departments.length > 0 && (
        <div className="clay-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[11px] uppercase tracking-widest text-muted font-bold">Department breakdown</p>
              <h2 className="font-display text-xl font-bold text-ink">Headcount by department</h2>
            </div>
            <span className="clay-chip bg-canvas text-muted">Click to filter</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {departments.map((d) => {
              const active = activeDepts.includes(d.name);
              const pct = (d.count / maxDeptCount) * 100;
              return (
                <button
                  key={d.name}
                  onClick={() => toggle(activeDepts, d.name, setActiveDepts)}
                  className={`clay-card-sm p-4 text-left transition ${active ? 'shadow-clay-press' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <p className={`text-sm font-semibold ${active ? 'text-ink' : 'text-muted'}`}>{d.name}</p>
                    <p className="font-display text-xl font-extrabold text-ink">{d.count}</p>
                  </div>
                  <div className="mt-3 h-1.5 rounded-full bg-canvas overflow-hidden">
                    <div className={`h-full rounded-full ${active ? 'bg-ink' : 'bg-slate2-400'}`} style={{ width: `${pct}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* view tabs */}
      <ViewTabs
        viewMode={viewMode}
        setViewMode={setViewMode}
        cardCount={employees.length}
        tableCount={employees.length}
      />

      {/* horizontal filter bar */}
      <div className="clay-card p-5">
        <div className="flex items-center justify-between mb-4">
          <p className="text-[11px] uppercase tracking-widest text-muted font-bold flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" /> Filters
          </p>
          {anyFilter && (
            <button
              onClick={() => { setQ(''); setActiveDepts([]); setActiveTiers([]); setActiveComm([]); setActiveManager(''); setActiveSkill(''); }}
              className="text-xs text-muted hover:text-ink inline-flex items-center gap-1.5 font-semibold"
            >
              <X className="w-3.5 h-3.5" /> Clear all
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted font-bold mb-2">Tier</p>
            <div className="flex flex-wrap gap-2">
              {TIERS.map((t) => {
                const active = activeTiers.includes(t);
                return (
                  <button key={t} onClick={() => toggle(activeTiers, t, setActiveTiers)} className={`clay-chip ${active ? 'bg-ink text-paper' : 'bg-paper text-muted shadow-clay-xs hover:text-ink'}`}>{t}</button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted font-bold mb-2">Communication</p>
            <div className="flex flex-wrap gap-2">
              {COMM_TIERS.map((t) => {
                const active = activeComm.includes(t);
                return (
                  <button key={t} onClick={() => toggle(activeComm, t, setActiveComm)} className={`clay-chip ${active ? 'bg-ink text-paper' : 'bg-paper text-muted shadow-clay-xs hover:text-ink'}`}>{t}</button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted font-bold mb-2">Manager</p>
            <select
              value={activeManager}
              onChange={(e) => setActiveManager(e.target.value)}
              className="clay-input py-2.5 text-sm"
            >
              <option value="">Any manager</option>
              {managers.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted font-bold mb-2">Skill</p>
            <input
              value={activeSkill}
              onChange={(e) => setActiveSkill(e.target.value)}
              placeholder="e.g. Postgres"
              className="clay-input py-2.5 text-sm"
            />
          </div>
        </div>
      </div>

      {/* search + content (now full width) */}
      <div>
        <section className="space-y-5">
          <div className="relative">
            <Search className="w-5 h-5 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name…"
              className="clay-input pl-12 pr-4 py-3.5 text-base"
            />
          </div>

          {/* active filter pills */}
          {(activeDepts.length || activeTiers.length || activeComm.length || activeManager || activeSkill) ? (
            <div className="flex flex-wrap items-center gap-2">
              {activeDepts.map((d) => (
                <button key={`d-${d}`} onClick={() => toggle(activeDepts, d, setActiveDepts)} className="clay-chip bg-paper text-ink shadow-clay-xs inline-flex items-center gap-1.5">{d} <X className="w-3 h-3" /></button>
              ))}
              {activeTiers.map((t) => (
                <button key={`t-${t}`} onClick={() => toggle(activeTiers, t, setActiveTiers)} className="clay-chip bg-paper text-ink shadow-clay-xs inline-flex items-center gap-1.5">{t} <X className="w-3 h-3" /></button>
              ))}
              {activeComm.map((c) => (
                <button key={`c-${c}`} onClick={() => toggle(activeComm, c, setActiveComm)} className="clay-chip bg-paper text-ink shadow-clay-xs inline-flex items-center gap-1.5">{c} <X className="w-3 h-3" /></button>
              ))}
              {activeManager && (
                <button onClick={() => setActiveManager('')} className="clay-chip bg-paper text-ink shadow-clay-xs inline-flex items-center gap-1.5">Mgr: {activeManager} <X className="w-3 h-3" /></button>
              )}
              {activeSkill && (
                <button onClick={() => setActiveSkill('')} className="clay-chip bg-paper text-ink shadow-clay-xs inline-flex items-center gap-1.5">Skill: {activeSkill} <X className="w-3 h-3" /></button>
              )}
            </div>
          ) : null}

          {error ? (
            <div className="clay-card p-6 text-amber2-700">{error}</div>
          ) : loading ? (
            <GridSkeleton />
          ) : employees.length === 0 ? (
            <EmptyState anyFilter={anyFilter} />
          ) : viewMode === 'cards' ? (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 auto-rows-fr">
              {employees.map((e) => {
                const t = tone(e.exp_tier);
                return (
                  <article key={e.id}
                           onClick={() => setOpenId(e.id)}
                           className="clay-card-sm p-4 hover:shadow-clay transition cursor-pointer flex flex-col h-full min-h-[148px]">
                    <div className="flex items-start gap-3">
                      <Avatar name={e.name} tone={t.avatar} photoPath={e.photo_path} />
                      <div className="min-w-0 flex-1">
                        <p className="font-display font-bold text-ink truncate" title={e.name}>{e.name}</p>
                        <p className="text-xs text-muted truncate" title={e.designation || ''}>{e.designation || '—'}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-1.5 min-h-[26px] overflow-hidden">
                      {e.exp_tier && <span className={`clay-chip ${t.bg} ${t.text} shrink-0`}>{e.exp_tier}</span>}
                      {e.department && <span className="clay-chip bg-canvas text-muted truncate min-w-0" title={e.department}>{e.department}</span>}
                    </div>
                    <div className="mt-auto pt-3 border-t border-hairline/80 flex items-center justify-between text-xs text-muted">
                      <span className="tabular-nums">{Number(e.total_exp_yrs ?? 0)}y total · {Number(e.jft_exp_yrs ?? 0)}y JFT</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-ink tabular-nums">
                        <Star className="w-3.5 h-3.5 text-amber2-400" /> {Number(e.comm_score ?? 0).toFixed(1)}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmployeesTable
              rows={employees}
              sortKey={sortKey}
              sortDir={sortDir}
              onSort={(k) => {
                if (sortKey === k) setSortDir((d) => d === 'asc' ? 'desc' : 'asc');
                else { setSortKey(k); setSortDir('asc'); }
              }}
              onOpen={(id) => setOpenId(id)}
            />
          )}
        </section>
      </div>

      <EmployeeDrawer
        employeeId={openId}
        open={openId !== null}
        onClose={() => setOpenId(null)}
        onChanged={() => setBumpVersion((v) => v + 1)}
      />
    </div>
  );
}

function GridSkeleton() {
  return (
    <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="clay-card-sm p-4 animate-pulse">
          <div className="flex items-start gap-3">
            <div className="h-12 w-12 rounded-full bg-canvas" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 bg-canvas rounded w-3/4" />
              <div className="h-3 bg-canvas rounded w-1/2" />
              <div className="h-5 bg-canvas rounded-full w-24" />
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-hairline/80 h-3 bg-canvas rounded" />
        </div>
      ))}
    </div>
  );
}

function EmptyState({ anyFilter }) {
  return (
    <div className="clay-card p-12 text-center">
      <div className="h-14 w-14 rounded-2xl bg-canvas grid place-items-center mx-auto shadow-clay-xs">
        {anyFilter ? <Filter className="w-6 h-6 text-muted" /> : <Inbox className="w-6 h-6 text-muted" />}
      </div>
      <h3 className="font-display text-xl font-bold text-ink mt-4">
        {anyFilter ? 'No one matches those filters' : 'No approved employees yet'}
      </h3>
      <p className="text-muted mt-2 max-w-md mx-auto">
        {anyFilter
          ? 'Try clearing some chips or relaxing your search.'
          : 'Share the public submission link with your team, or bulk-upload an Excel file. Approvals will land here automatically.'}
      </p>
      {!anyFilter && (
        <div className="mt-5 inline-flex flex-wrap gap-2 justify-center">
          <a href="/submit" target="_blank" rel="noreferrer" className="clay-btn-primary text-sm py-2.5">Open submission form</a>
          <a href="/admin/upload" className="clay-btn text-sm py-2.5 inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> Try bulk upload
          </a>
        </div>
      )}
    </div>
  );
}

/* ───────────── View tabs ───────────── */

function ViewTabs({ viewMode, setViewMode, cardCount, tableCount }) {
  const tabs = [
    { key: 'cards', icon: LayoutGrid, label: 'Cards view',  hint: 'Profile thumbnails',     count: cardCount  },
    { key: 'table', icon: TableIcon,  label: 'Table view',  hint: 'Dense sortable columns', count: tableCount },
  ];
  return (
    <div className="clay-card-sm p-1.5 grid grid-cols-2 gap-1.5">
      {tabs.map((t) => {
        const active = viewMode === t.key;
        return (
          <button
            key={t.key}
            onClick={() => setViewMode(t.key)}
            className={`relative flex items-center gap-3 px-4 py-3 rounded-clay-sm transition text-left ${
              active ? 'bg-ink text-paper shadow-clay-sm' : 'text-muted hover:text-ink hover:bg-canvas/60'
            }`}
            aria-selected={active}
            role="tab"
          >
            <span className={`h-9 w-9 rounded-xl grid place-items-center shrink-0 ${
              active ? 'bg-paper/15 text-paper' : 'bg-canvas text-muted'
            }`}>
              <t.icon className="w-4 h-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="font-display text-sm font-bold">{t.label}</span>
                <span className={`clay-chip text-[10px] ${active ? 'bg-paper/15 text-paper' : 'bg-paper text-muted shadow-clay-xs'}`}>
                  {t.count}
                </span>
              </span>
              <span className={`block text-[11px] mt-0.5 ${active ? 'text-paper/70' : 'text-muted'}`}>{t.hint}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ───────────── Employees table view ───────────── */

const COLUMNS = [
  { key: 'name',            label: 'Name',            sortable: true,  width: 220, align: 'left' },
  { key: 'designation',     label: 'Designation',     sortable: true,  width: 170, align: 'left' },
  { key: 'department',      label: 'Department',      sortable: true,  width: 150, align: 'left' },
  { key: 'manager',         label: 'Manager',         sortable: true,  width: 150, align: 'left' },
  { key: 'total_exp_yrs',   label: 'Total exp',       sortable: true,  width: 90,  align: 'right', numeric: true },
  { key: 'jft_exp_yrs',     label: 'JFT exp',         sortable: true,  width: 90,  align: 'right', numeric: true },
  { key: 'exp_tier',        label: 'Tier',            sortable: true,  width: 100, align: 'left' },
  { key: 'comm_score',      label: 'Comm /10',        sortable: true,  width: 110, align: 'right', numeric: true },
  { key: 'comm_tier',       label: 'Comm tier',       sortable: true,  width: 120, align: 'left' },
  { key: 'primary_skills',  label: 'Primary skills',  sortable: false, width: 220, align: 'left' },
  { key: 'current_project', label: 'Current project', sortable: false, width: 180, align: 'left' },
];

function compareValues(a, b, key) {
  const av = a?.[key]; const bv = b?.[key];
  if (av === bv) return 0;
  if (av === null || av === undefined) return 1;
  if (bv === null || bv === undefined) return -1;
  if (typeof av === 'number' && typeof bv === 'number') return av - bv;
  return String(av).localeCompare(String(bv), undefined, { sensitivity: 'base' });
}

function EmployeesTable({ rows, sortKey, sortDir, onSort, onOpen }) {
  const sorted = useMemo(() => {
    const out = [...rows];
    out.sort((a, b) => {
      const c = compareValues(a, b, sortKey);
      return sortDir === 'asc' ? c : -c;
    });
    return out;
  }, [rows, sortKey, sortDir]);

  return (
    <div className="clay-card overflow-hidden">
      <div className="px-5 py-3 border-b border-hairline/70 flex items-center justify-between">
        <p className="text-[11px] uppercase tracking-widest text-muted font-bold">Employees table · {sorted.length} row{sorted.length === 1 ? '' : 's'}</p>
        <p className="text-[11px] text-muted">Click any row to open the game-card</p>
      </div>
      <div className="overflow-x-auto scrollbar-thin">
        <table className="text-sm table-fixed" style={{ width: 50 + COLUMNS.reduce((s, c) => s + c.width, 0) }}>
          <colgroup>
            <col style={{ width: 50 }} />
            {COLUMNS.map((c) => <col key={c.key} style={{ width: c.width }} />)}
          </colgroup>
          <thead className="bg-canvas/50 sticky top-0 z-10">
            <tr className="text-[11px] uppercase tracking-wider text-muted">
              <th className="px-4 h-12 text-right font-bold align-middle">#</th>
              {COLUMNS.map((c) => {
                const active = sortKey === c.key;
                return (
                  <th key={c.key} className={`px-4 h-12 font-bold whitespace-nowrap align-middle ${c.align === 'right' ? 'text-right' : 'text-left'}`}>
                    {c.sortable ? (
                      <button onClick={() => onSort(c.key)}
                              className={`inline-flex items-center gap-1.5 transition ${active ? 'text-ink' : 'hover:text-ink'} ${c.align === 'right' ? 'ml-auto' : ''}`}>
                        {c.label}
                        {active
                          ? (sortDir === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />)
                          : <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />}
                      </button>
                    ) : c.label}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((e, i) => {
              const t = tone(e.exp_tier);
              return (
                <tr key={e.id} onClick={() => onOpen(e.id)}
                    className="border-t border-hairline/40 hover:bg-canvas/40 transition cursor-pointer h-14">
                  <td className="px-4 text-[11px] text-muted font-mono tabular-nums text-right align-middle">{i + 1}</td>
                  <td className="px-4 align-middle">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={e.name} tone={t.avatar} photoPath={e.photo_path} size="sm" />
                      <span className="font-semibold text-ink truncate" title={e.name}>{e.name}</span>
                    </div>
                  </td>
                  <td className="px-4 text-ink truncate align-middle" title={e.designation || ''}>{e.designation || '—'}</td>
                  <td className="px-4 align-middle">
                    {e.department
                      ? <span className="clay-chip bg-canvas text-muted truncate inline-block max-w-full" title={e.department}>{e.department}</span>
                      : <span className="text-muted">—</span>}
                  </td>
                  <td className="px-4 text-ink truncate align-middle" title={e.manager || ''}>{e.manager || '—'}</td>
                  <td className="px-4 text-ink tabular-nums text-right align-middle">{e.total_exp_yrs != null ? `${Number(e.total_exp_yrs).toFixed(1)}y` : '—'}</td>
                  <td className="px-4 text-ink tabular-nums text-right align-middle">{e.jft_exp_yrs != null ? `${Number(e.jft_exp_yrs).toFixed(1)}y` : '—'}</td>
                  <td className="px-4 align-middle">
                    {e.exp_tier ? <span className={`clay-chip ${t.bg} ${t.text}`}>{e.exp_tier}</span> : <span className="text-muted">—</span>}
                  </td>
                  <td className="px-4 align-middle text-right">
                    <span className="inline-flex items-center gap-1 font-semibold text-ink tabular-nums">
                      <Star className="w-3.5 h-3.5 text-amber2-400" /> {e.comm_score != null ? Number(e.comm_score).toFixed(1) : '—'}
                    </span>
                  </td>
                  <td className="px-4 text-muted text-xs truncate align-middle" title={e.comm_tier || ''}>{e.comm_tier || '—'}</td>
                  <td className="px-4 text-muted text-xs truncate align-middle" title={e.primary_skills || ''}>{e.primary_skills || '—'}</td>
                  <td className="px-4 text-muted text-xs truncate align-middle" title={e.current_project || ''}>{e.current_project || '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
