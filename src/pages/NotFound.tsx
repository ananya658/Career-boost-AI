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
          <span className="text-[11px] uppercase tracking-widest text-[#C96F50] font-bold">
            404 Error
          </span>
          <h1 className="font-serif text-3xl font-bold text-[#002720]">Page Not Found</h1>
          <p className="text-xs sm:text-sm text-[#48534E] leading-relaxed">
            The page you are looking for does not exist or may have been moved.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-2">
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#002720] text-white font-semibold text-xs hover:bg-[#173D35] transition-all shadow-xs"
          >
            <LayoutDashboard className="w-4 h-4" />
            Return to Dashboard
          </Link>

          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl border border-[#E5E3DC] bg-[#F7F6F2] text-[#002720] text-xs font-semibold hover:bg-[#E5E3DC]/40 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Public Home
          </Link>
        </div>

        <div className="pt-4 border-t border-[#E5E3DC]/70 text-xs text-[#616B66] flex items-center justify-center gap-4">
          <Link to="/resume" className="hover:text-[#002720] flex items-center gap-1">
            <FileText className="w-3.5 h-3.5" /> Resume Checker
          </Link>
          <span>•</span>
          <Link to="/jobs" className="hover:text-[#002720] flex items-center gap-1">
            <Crosshair className="w-3.5 h-3.5" /> Job Matcher
          </Link>
        </div>
      </div>
    </div>
  );
}
