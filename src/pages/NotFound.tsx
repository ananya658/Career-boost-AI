import { Link } from 'react-router-dom';
import { Compass, ArrowLeft, LayoutDashboard, FileText, Briefcase } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#20231F] flex flex-col items-center justify-center p-6 text-center selection:bg-[#DCE7D9] selection:text-[#173D35]">
      <div className="max-w-md w-full rounded-md p-8 sm:p-12 border border-[#E5E3DC] bg-white shadow-xs space-y-6">
        <div className="w-12 h-12 rounded-sm bg-[#DCE7D9] text-[#173D35] flex items-center justify-center mx-auto">
          <Compass className="w-6 h-6 animate-spin" style={{ animationDuration: '10s' }} />
        </div>

        <div className="space-y-2">
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#C96F50] font-semibold">
            Status 404
          </span>
          <h1 className="text-3xl font-serif text-[#20231F]">Page Not Found</h1>
          <p className="text-xs sm:text-sm text-[#6B726C] leading-relaxed">
            The workspace or route you're searching for does not exist, has been shifted, or is currently on an alternate career branch.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-2">
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-sm bg-[#173D35] text-white font-medium text-xs hover:bg-[#0F2923] transition-all shadow-xs"
          >
            <LayoutDashboard className="w-4 h-4" />
            Return to Dashboard
          </Link>

          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] text-[#20231F] font-mono text-xs hover:bg-white transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>

        <div className="pt-4 border-t border-[#E5E3DC] text-xs font-mono text-[#6B726C] flex items-center justify-center gap-4">
          <Link to="/resume" className="hover:text-[#173D35] flex items-center gap-1">
            <FileText className="w-3.5 h-3.5" /> Resume ATS
          </Link>
          <span>•</span>
          <Link to="/jobs" className="hover:text-[#173D35] flex items-center gap-1">
            <Briefcase className="w-3.5 h-3.5" /> Job Matcher
          </Link>
        </div>
      </div>
    </div>
  );
}
