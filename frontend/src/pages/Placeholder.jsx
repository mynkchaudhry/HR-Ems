import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export default function Placeholder({ title }) {
  return (
    <div className="min-h-screen w-full grid place-items-center px-6 py-12 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-sage-200/30 blur-3xl animate-blob" />
        <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-slate2-200/30 blur-3xl animate-blob" style={{ animationDelay: '6s' }} />
      </div>
      <div className="clay-card max-w-xl w-full p-10 text-center animate-fadeUp">
        <div className="h-14 w-14 rounded-2xl bg-canvas grid place-items-center mx-auto shadow-clay-xs">
          <Compass className="w-6 h-6 text-muted" />
        </div>
        <p className="text-xs font-semibold tracking-widest text-muted uppercase mt-4">Coming next</p>
        <h1 className="font-display text-3xl font-bold mt-2 text-ink">{title}</h1>
        <p className="text-muted mt-3">This route is reserved. The backend API is live — the UI for this surface ships in the next pass.</p>
        <Link to="/" className="clay-btn inline-flex items-center gap-2 mt-6">
          <ArrowLeft className="w-4 h-4" /> Back to landing
        </Link>
      </div>
    </div>
  );
}
