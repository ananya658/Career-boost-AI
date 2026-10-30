import { Link } from 'react-router-dom';
import { Compass, ArrowLeft, LayoutDashboard, FileText, Crosshair } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col items-center justify-center p-6 text-center selection:bg-secondary-container selection:text-primary font-body-md">
      <div className="max-w-md w-full rounded-xl p-8 sm:p-12 border border-outline-variant/30 bg-surface-container-lowest shadow-sm space-y-6">
        <div className="w-12 h-12 rounded-xl bg-secondary-container text-primary flex items-center justify-center mx-auto border border-primary/20">
          <Compass className="w-6 h-6 animate-spin" style={{ animationDuration: '10s' }} />
        </div>

        <div className="space-y-2">
          <span className="font-label-sm text-[11px] uppercase tracking-widest text-on-tertiary-container font-semibold">
            Status 404
          </span>
          <h1 className="font-headline-lg text-3xl font-serif text-primary">Page Not Found</h1>
          <p className="font-body-sm text-xs sm:text-sm text-on-surface-variant leading-relaxed">
            The workspace or route you're searching for does not exist, has been shifted, or is currently on an alternate career branch.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-2">
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-lg bg-primary text-on-primary font-semibold text-xs hover:bg-primary-container transition-all shadow-xs"
          >
            <LayoutDashboard className="w-4 h-4" />
            Return to Dashboard
          </Link>

          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-lg border border-outline-variant/40 bg-surface-container-low text-on-surface font-sans text-xs hover:bg-surface-container transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>

        <div className="pt-4 border-t border-outline-variant/20 text-xs font-mono text-on-surface-variant flex items-center justify-center gap-4">
          <Link to="/resume" className="hover:text-primary flex items-center gap-1">
            <FileText className="w-3.5 h-3.5" /> Resume ATS
          </Link>
          <span>•</span>
          <Link to="/jobs" className="hover:text-primary flex items-center gap-1">
            <Crosshair className="w-3.5 h-3.5" /> Job Matcher
          </Link>
        </div>
      </div>
    </div>
  );
}
