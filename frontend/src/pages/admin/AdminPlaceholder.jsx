import { Construction, Sparkles } from 'lucide-react';

export default function AdminPlaceholder({ title, blurb, eyebrow = 'Coming next' }) {
  return (
    <div className="space-y-7">
      <div>
        <p className="text-[11px] uppercase tracking-widest text-muted font-bold">{eyebrow}</p>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold text-ink tracking-tight">{title}</h1>
      </div>
      <div className="clay-card p-10 md:p-14 text-center">
        <div className="h-16 w-16 rounded-2xl bg-canvas grid place-items-center mx-auto shadow-clay-xs">
          <Construction className="w-7 h-7 text-muted" />
        </div>
        <h2 className="font-display text-2xl font-bold text-ink mt-4">{title} ships in the next pass.</h2>
        <p className="text-muted mt-3 max-w-md mx-auto">{blurb}</p>
        <div className="mt-6 inline-flex items-center gap-2 text-xs text-muted">
          <Sparkles className="w-3.5 h-3.5" /> The backend route is already live · ask Claude to build this UI next
        </div>
      </div>
    </div>
  );
}
