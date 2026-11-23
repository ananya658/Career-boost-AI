import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Mic,
  Crosshair,
  Compass,
  Globe,
  ArrowRight,
  CheckCircle2,
  Play,
  Sparkles,
  Menu,
  X,
  Target,
  Check,
  TrendingUp,
  Clock,
  ExternalLink,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Landing() {
  const { user, signInWithDemo } = useAuth();
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'resume' | 'matcher' | 'interview' | 'roadmap' | 'portfolio'>('resume');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const search = window.location.search;
    const hash = window.location.hash;
    const hasAuthParam = search.includes('code=') || hash.includes('access_token=');
    const hasError = search.includes('error=') || hash.includes('error=');

    if (hasError) {
      const params = new URLSearchParams(search);
      const errorDesc = params.get('error_description') || params.get('error') || 'Authentication failed';
      navigate(`/auth?error=${encodeURIComponent(errorDesc)}`, { replace: true });
      return;
    }

    if (user && hasAuthParam) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const handleDemoLaunch = () => {
    signInWithDemo('alex.developer@careerboost.ai', 'Alex Developer');
    navigate('/dashboard');
  };

  return (
    <div className="bg-[#FBFBF9] dark:bg-[#121615] text-[#191C19] dark:text-[#EDF0EC] min-h-screen flex flex-col font-sans antialiased selection:bg-[#DBE6D8] selection:text-[#002720]">
      {/* Navigation Header */}
      <header className="sticky top-0 z-50 bg-[#FBFBF9]/90 dark:bg-[#121615]/90 backdrop-blur-md border-b border-[#E5E3DC]/80 dark:border-[#27322E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 focus:outline-none">
            <div className="w-8 h-8 rounded-lg bg-[#002720] dark:bg-[#20493F] text-white flex items-center justify-center font-serif text-lg font-bold shadow-xs">
              C
            </div>
            <span className="font-serif font-bold text-xl text-[#002720] dark:text-[#E8F0EC] tracking-tight">
              CareerBoost AI
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            <nav className="flex items-center gap-6 text-sm font-medium">
              <a href="#tools" className="text-[#48534E] dark:text-[#9BAAA3] hover:text-[#002720] dark:hover:text-white transition-colors">
                Career Tools
              </a>
              <a href="#how-it-works" className="text-[#48534E] dark:text-[#9BAAA3] hover:text-[#002720] dark:hover:text-white transition-colors">
                How It Works
              </a>
              <a href="#features-preview" className="text-[#48534E] dark:text-[#9BAAA3] hover:text-[#002720] dark:hover:text-white transition-colors">
                Live Preview
              </a>
            </nav>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleDemoLaunch}
                className="text-xs font-semibold px-3 py-2 rounded-lg border border-[#E5E3DC] dark:border-[#2D3934] hover:bg-[#F3F4EE] dark:hover:bg-[#202925] transition-colors text-[#002720] dark:text-[#E8F0EC] flex items-center gap-1.5 cursor-pointer"
                title="Instant interactive demo without credentials"
              >
                <Play className="w-3.5 h-3.5 fill-[#C96F50] text-[#C96F50]" />
                <span>Try Demo</span>
              </button>

              {user ? (
                <Link
                  to="/dashboard"
                  className="bg-[#002720] dark:bg-[#224A40] text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-[#173D35] transition-colors shadow-xs"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/auth"
                    className="text-xs font-medium text-[#48534E] dark:text-[#9BAAA3] hover:text-[#002720] dark:hover:text-white px-2 py-1.5 transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/auth?mode=signup"
                    className="bg-[#002720] dark:bg-[#224A40] text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-[#173D35] transition-colors shadow-xs"
                  >
                    Get Started Free
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="md:hidden p-2 rounded-lg text-[#48534E] hover:bg-[#F3F4EE] dark:hover:bg-[#202925]"
            aria-label="Toggle menu"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="md:hidden border-b border-[#E5E3DC] dark:border-[#27322E] bg-white dark:bg-[#18201D] px-4 py-4 space-y-3 shadow-lg">
            <a
              href="#tools"
              onClick={() => setMobileNavOpen(false)}
              className="block text-sm font-medium text-[#48534E] py-1.5"
            >
              Career Tools
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileNavOpen(false)}
              className="block text-sm font-medium text-[#48534E] py-1.5"
            >
              How It Works
            </a>
            <a
              href="#features-preview"
              onClick={() => setMobileNavOpen(false)}
              className="block text-sm font-medium text-[#48534E] py-1.5"
            >
              Live Preview
            </a>

            <div className="pt-2 border-t border-[#E5E3DC] dark:border-[#27322E] flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  handleDemoLaunch();
                }}
                className="w-full text-center py-2.5 rounded-lg border border-[#E5E3DC] text-xs font-semibold text-[#002720]"
              >
                Try Instant Demo
              </button>
              <Link
                to={user ? '/dashboard' : '/auth?mode=signup'}
                onClick={() => setMobileNavOpen(false)}
                className="w-full text-center py-2.5 rounded-lg bg-[#002720] text-white text-xs font-semibold"
              >
                {user ? 'Go to Dashboard' : 'Get Started Free'}
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* 1. Hero Section */}
        <section className="pt-12 pb-16 md:pt-20 md:pb-24 border-b border-[#E5E3DC]/70 dark:border-[#27322E]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#DBE6D8]/80 dark:bg-[#1E332B] text-[#002720] dark:text-[#A8DFD0] text-xs font-semibold mb-6 border border-[#173D35]/15">
              <span className="w-2 h-2 rounded-full bg-[#173D35] dark:bg-[#77CBB5]" />
              <span>All-in-One Career Platform for Job Seekers &amp; Students</span>
            </div>

            {/* Main Headline */}
            <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl text-[#002720] dark:text-[#E8F0EC] font-bold tracking-tight max-w-4xl mx-auto leading-tight sm:leading-tight mb-6">
              Land the job you want with clear, confident preparation.
            </h1>

            {/* Subhead in plain, friendly language */}
            <p className="text-base sm:text-lg text-[#48534E] dark:text-[#A1B2A9] max-w-2xl mx-auto leading-relaxed mb-8">
              Check your resume score, match against real jobs, practice interviews with instant AI feedback, and plan what skills to learn next.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 max-w-md mx-auto mb-10">
              <Link
                to={user ? '/dashboard' : '/auth?mode=signup'}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#002720] dark:bg-[#20493F] text-white font-semibold text-sm px-7 py-3.5 rounded-xl hover:bg-[#173D35] dark:hover:bg-[#285A4E] transition-all shadow-sm"
              >
                <span>{user ? 'Open Dashboard' : 'Start Preparing Free'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={handleDemoLaunch}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white dark:bg-[#1F2724] border border-[#E5E3DC] dark:border-[#2D3934] text-[#002720] dark:text-[#E8F0EC] font-semibold text-sm px-6 py-3.5 rounded-xl hover:bg-[#F3F4EE] dark:hover:bg-[#26312D] transition-colors cursor-pointer shadow-xs"
              >
                <Play className="w-3.5 h-3.5 fill-[#C96F50] text-[#C96F50]" />
                <span>See Interactive Demo</span>
              </button>
            </div>

            {/* Trust Points */}
            <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-[#616B66] dark:text-[#8D9F95] font-medium">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#173D35] dark:text-[#77CBB5]" />
                No credit card required
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#173D35] dark:text-[#77CBB5]" />
                5 full-featured tools
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#173D35] dark:text-[#77CBB5]" />
                Instant actionable results
              </span>
            </div>
          </div>
        </section>

        {/* 2. Interactive Live Feature Preview Section */}
        <section id="features-preview" className="py-16 md:py-20 bg-white dark:bg-[#161D1A] border-b border-[#E5E3DC]/70 dark:border-[#27322E]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-xs uppercase tracking-wider font-bold text-[#C96F50] block mb-2">
                Interactive Preview
              </span>
              <h2 className="font-serif text-2xl sm:text-4xl text-[#002720] dark:text-[#E8F0EC] font-bold tracking-tight mb-3">
                See how each tool works in real life.
              </h2>
              <p className="text-sm text-[#48534E] dark:text-[#A1B2A9]">
                Click through the tabs below to preview the actual interface and real results you will get.
              </p>
            </div>

            {/* Feature Tab Switcher */}
            <div className="flex flex-wrap items-center justify-center gap-2 p-1.5 bg-[#F7F6F2] dark:bg-[#1E2623] rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] max-w-3xl mx-auto mb-8">
              {[
                { id: 'resume', label: 'Resume Checker', icon: FileText },
                { id: 'matcher', label: 'Job Matcher', icon: Crosshair },
                { id: 'interview', label: 'Interview Practice', icon: Mic },
                { id: 'roadmap', label: 'Career Roadmap', icon: Compass },
                { id: 'portfolio', label: 'Portfolio Builder', icon: Globe },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#283630] text-[#002720] dark:text-white shadow-xs border border-[#E5E3DC]/80 dark:border-[#374C43]'
                        : 'text-[#616B66] dark:text-[#9BAAA3] hover:text-[#002720] dark:hover:text-white'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#C96F50]' : 'text-[#616B66]'}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Interactive Preview Canvas */}
            <div className="bg-[#FBFBF9] dark:bg-[#19221F] rounded-2xl border border-[#E5E3DC] dark:border-[#2E3C36] p-4 sm:p-8 shadow-sm">
              {/* TAB 1: RESUME CHECKER PREVIEW */}
              {activeTab === 'resume' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-5 space-y-4">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#DBE6D8] dark:bg-[#203D32] text-[#002720] dark:text-[#A7DFCE] text-xs font-semibold">
                      <FileText className="w-3.5 h-3.5" />
                      <span>Resume Checker</span>
                    </div>
                    <h3 className="font-serif text-2xl font-bold text-[#002720] dark:text-white leading-tight">
                      Check your resume against real hiring standards.
                    </h3>
                    <p className="text-sm text-[#48534E] dark:text-[#A1B2A9] leading-relaxed">
                      Upload your resume or paste its text. We analyze section completeness, detect action verbs, calculate your score, and suggest quantified bullet improvements.
                    </p>
                    <div className="space-y-2 pt-2">
                      <div className="flex items-center gap-2 text-xs text-[#191C19] dark:text-[#D7E3DC] font-medium">
                        <Check className="w-4 h-4 text-[#173D35] shrink-0" />
                        <span>Instant overall score out of 100</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#191C19] dark:text-[#D7E3DC] font-medium">
                        <Check className="w-4 h-4 text-[#173D35] shrink-0" />
                        <span>Identifies missing keywords for target role</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#191C19] dark:text-[#D7E3DC] font-medium">
                        <Check className="w-4 h-4 text-[#173D35] shrink-0" />
                        <span>One-click copyable STAR bullet revisions</span>
                      </div>
                    </div>
                    <div className="pt-2">
                      <Link
                        to="/resume"
                        className="inline-flex items-center gap-2 text-xs font-bold text-[#002720] dark:text-[#A7DFCE] hover:underline"
                      >
                        <span>Open Resume Checker</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Visual Document Graphic */}
                  <div className="lg:col-span-7 bg-white dark:bg-[#202926] p-5 sm:p-6 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#E5E3DC] dark:border-[#2D3934]">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-[#002720] text-white flex flex-col items-center justify-center font-bold">
                          <span className="text-base leading-none">88</span>
                          <span className="text-[9px] font-normal opacity-80">/ 100</span>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[#002720] dark:text-white">Overall Resume Score</div>
                          <div className="text-[11px] text-[#173D35] dark:text-[#88D3BF] font-semibold">Strong Candidate • Ready for submission</div>
                        </div>
                      </div>
                      <span className="text-[11px] px-2.5 py-1 rounded-full bg-[#DBE6D8] text-[#002720] font-semibold">
                        Full Stack Developer
                      </span>
                    </div>

                    {/* Detected Sections & Missing Skills */}
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="p-3 bg-[#F7F6F2] dark:bg-[#17201D] rounded-lg border border-[#E5E3DC]/60 dark:border-[#2A3631]">
                        <span className="text-[10px] font-bold text-[#616B66] uppercase block mb-1">Found Skills</span>
                        <div className="flex flex-wrap gap-1">
                          <span className="px-1.5 py-0.5 rounded bg-white text-[#002720] font-medium text-[10px] border border-[#E5E3DC]">React</span>
                          <span className="px-1.5 py-0.5 rounded bg-white text-[#002720] font-medium text-[10px] border border-[#E5E3DC]">TypeScript</span>
                          <span className="px-1.5 py-0.5 rounded bg-white text-[#002720] font-medium text-[10px] border border-[#E5E3DC]">Node.js</span>
                          <span className="px-1.5 py-0.5 rounded bg-white text-[#002720] font-medium text-[10px] border border-[#E5E3DC]">PostgreSQL</span>
                        </div>
                      </div>
                      <div className="p-3 bg-[#FFF3EE] dark:bg-[#2A1D1A] rounded-lg border border-[#F3D7CD] dark:border-[#3D2520]">
                        <span className="text-[10px] font-bold text-[#C96F50] uppercase block mb-1">Recommended Keywords</span>
                        <div className="flex flex-wrap gap-1">
                          <span className="px-1.5 py-0.5 rounded bg-white text-[#C96F50] font-semibold text-[10px] border border-[#F3D7CD]">+ Docker</span>
                          <span className="px-1.5 py-0.5 rounded bg-white text-[#C96F50] font-semibold text-[10px] border border-[#F3D7CD]">+ AWS ECS</span>
                        </div>
                      </div>
                    </div>

                    {/* Bullet Rewrite Preview */}
                    <div className="p-3 bg-[#F7F6F2] dark:bg-[#17201D] rounded-lg border border-[#E5E3DC]/80 dark:border-[#2A3631] space-y-1.5">
                      <div className="text-[11px] font-bold text-[#002720] dark:text-white flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#C96F50]" />
                        <span>Recommended Bullet Improvement:</span>
                      </div>
                      <p className="text-xs text-[#191C19] dark:text-[#C5D5CC] italic bg-white dark:bg-[#212C28] p-2.5 rounded border border-[#E5E3DC] dark:border-[#2D3934]">
                        "Architected an event pipeline processing 15M daily events with Node.js and Redis, reducing p95 database query latency by 42%."
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: JOB MATCHER PREVIEW */}
              {activeTab === 'matcher' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-5 space-y-4">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#DBE6D8] dark:bg-[#203D32] text-[#002720] dark:text-[#A7DFCE] text-xs font-semibold">
                      <Crosshair className="w-3.5 h-3.5" />
                      <span>Job Matcher</span>
                    </div>
                    <h3 className="font-serif text-2xl font-bold text-[#002720] dark:text-white leading-tight">
                      Compare your skills directly with job descriptions.
                    </h3>
                    <p className="text-sm text-[#48534E] dark:text-[#A1B2A9] leading-relaxed">
                      Paste any job description or browse curated openings. We analyze exact skill matches, highlight missing qualifications, and calculate your compatibility score.
                    </p>
                    <div className="space-y-2 pt-2">
                      <div className="flex items-center gap-2 text-xs text-[#191C19] dark:text-[#D7E3DC] font-medium">
                        <Check className="w-4 h-4 text-[#173D35] shrink-0" />
                        <span>Percentage match for every posting</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#191C19] dark:text-[#D7E3DC] font-medium">
                        <Check className="w-4 h-4 text-[#173D35] shrink-0" />
                        <span>Green badges for skills you already have</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#191C19] dark:text-[#D7E3DC] font-medium">
                        <Check className="w-4 h-4 text-[#173D35] shrink-0" />
                        <span>Amber badges for skills you need to learn</span>
                      </div>
                    </div>
                    <div className="pt-2">
                      <Link
                        to="/jobs"
                        className="inline-flex items-center gap-2 text-xs font-bold text-[#002720] dark:text-[#A7DFCE] hover:underline"
                      >
                        <span>Open Job Matcher</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Visual Job Match Card */}
                  <div className="lg:col-span-7 bg-white dark:bg-[#202926] p-5 sm:p-6 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-sm font-bold text-[#002720] dark:text-white">Full Stack Software Engineer</div>
                        <div className="text-xs text-[#616B66] dark:text-[#9BAAA3]">Stripe • San Francisco / Remote</div>
                      </div>
                      <div className="px-3 py-1 rounded-full bg-[#EBF5E9] text-[#173D35] font-bold text-xs border border-[#D0E8CA]">
                        92% Match
                      </div>
                    </div>

                    <p className="text-xs text-[#48534E] dark:text-[#A1B2A9]">
                      Looking for an engineer to build customer-facing dashboards and microservices handling payment analytics.
                    </p>

                    <div className="space-y-2 pt-2">
                      <div className="text-[11px] font-bold text-[#002720] dark:text-white">Matching Skills (4):</div>
                      <div className="flex flex-wrap gap-1.5">
                        <span className="px-2 py-1 rounded-md bg-[#EBF5E9] text-[#173D35] text-xs font-medium border border-[#D0E8CA] flex items-center gap-1">
                          <Check className="w-3 h-3 text-[#173D35]" /> React
                        </span>
                        <span className="px-2 py-1 rounded-md bg-[#EBF5E9] text-[#173D35] text-xs font-medium border border-[#D0E8CA] flex items-center gap-1">
                          <Check className="w-3 h-3 text-[#173D35]" /> TypeScript
                        </span>
                        <span className="px-2 py-1 rounded-md bg-[#EBF5E9] text-[#173D35] text-xs font-medium border border-[#D0E8CA] flex items-center gap-1">
                          <Check className="w-3 h-3 text-[#173D35]" /> Node.js
                        </span>
                        <span className="px-2 py-1 rounded-md bg-[#EBF5E9] text-[#173D35] text-xs font-medium border border-[#D0E8CA] flex items-center gap-1">
                          <Check className="w-3 h-3 text-[#173D35]" /> SQL
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-[11px] font-bold text-[#C96F50]">Skills to Learn (1):</div>
                      <div className="flex flex-wrap gap-1.5">
                        <span className="px-2 py-1 rounded-md bg-[#FFF3EE] text-[#C96F50] text-xs font-semibold border border-[#F3D7CD]">
                          GraphQL
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: INTERVIEW PRACTICE PREVIEW */}
              {activeTab === 'interview' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-5 space-y-4">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#DBE6D8] dark:bg-[#203D32] text-[#002720] dark:text-[#A7DFCE] text-xs font-semibold">
                      <Mic className="w-3.5 h-3.5" />
                      <span>Interview Practice</span>
                    </div>
                    <h3 className="font-serif text-2xl font-bold text-[#002720] dark:text-white leading-tight">
                      Practice realistic interview questions with instant feedback.
                    </h3>
                    <p className="text-sm text-[#48534E] dark:text-[#A1B2A9] leading-relaxed">
                      Rehearse role-specific technical and behavioral questions under timed conditions. Get scored on the STAR framework with concrete tips to improve.
                    </p>
                    <div className="space-y-2 pt-2">
                      <div className="flex items-center gap-2 text-xs text-[#191C19] dark:text-[#D7E3DC] font-medium">
                        <Check className="w-4 h-4 text-[#173D35] shrink-0" />
                        <span>Realistic questions by role and difficulty</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#191C19] dark:text-[#D7E3DC] font-medium">
                        <Check className="w-4 h-4 text-[#173D35] shrink-0" />
                        <span>Detailed breakdown of strengths &amp; weaknesses</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#191C19] dark:text-[#D7E3DC] font-medium">
                        <Check className="w-4 h-4 text-[#173D35] shrink-0" />
                        <span>Full sample answers written by senior engineers</span>
                      </div>
                    </div>
                    <div className="pt-2">
                      <Link
                        to="/interview"
                        className="inline-flex items-center gap-2 text-xs font-bold text-[#002720] dark:text-[#A7DFCE] hover:underline"
                      >
                        <span>Open Interview Practice</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Visual Interview Card */}
                  <div className="lg:col-span-7 bg-white dark:bg-[#202926] p-5 sm:p-6 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#616B66] uppercase tracking-wider">
                        Question 1 of 3 • Intermediate
                      </span>
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FFF3EE] text-[#C96F50] text-xs font-mono font-bold">
                        <Clock className="w-3.5 h-3.5" />
                        <span>02:45 remaining</span>
                      </div>
                    </div>

                    <div className="p-3.5 bg-[#F7F6F2] dark:bg-[#17201D] rounded-xl border border-[#E5E3DC] dark:border-[#2A3631]">
                      <div className="text-xs text-[#616B66] font-medium mb-1">Prompt:</div>
                      <p className="font-serif text-sm font-semibold text-[#002720] dark:text-white leading-snug">
                        "How do you prioritize bug fixes versus feature delivery when a release deadline is approaching?"
                      </p>
                    </div>

                    {/* AI Feedback Preview */}
                    <div className="p-3 bg-[#EBF5E9] dark:bg-[#1C2C25] rounded-xl border border-[#D0E8CA] dark:border-[#2F493E] space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#173D35] dark:text-[#A7DFCE] flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#173D35] dark:text-[#A7DFCE]" />
                          <span>Evaluation: 85/100 (Strong Structure)</span>
                        </span>
                        <span className="text-[10px] font-semibold text-[#173D35] dark:text-[#A7DFCE]">STAR Method</span>
                      </div>
                      <p className="text-xs text-[#191C19] dark:text-[#D5E3DC]">
                        Great job explaining the triage matrix and stakeholder communication. To score 95+, mention the post-mortem steps and automated regression testing.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: CAREER ROADMAP PREVIEW */}
              {activeTab === 'roadmap' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-5 space-y-4">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#DBE6D8] dark:bg-[#203D32] text-[#002720] dark:text-[#A7DFCE] text-xs font-semibold">
                      <Compass className="w-3.5 h-3.5" />
                      <span>Career Roadmap</span>
                    </div>
                    <h3 className="font-serif text-2xl font-bold text-[#002720] dark:text-white leading-tight">
                      Plan what skills to learn next to reach your target role.
                    </h3>
                    <p className="text-sm text-[#48534E] dark:text-[#A1B2A9] leading-relaxed">
                      Select your target job title and your current experience level. We build a step-by-step roadmap showing what topics to master first, with verified documentation and free course links.
                    </p>
                    <div className="space-y-2 pt-2">
                      <div className="flex items-center gap-2 text-xs text-[#191C19] dark:text-[#D7E3DC] font-medium">
                        <Check className="w-4 h-4 text-[#173D35] shrink-0" />
                        <span>Step-by-step milestones organized into logical phases</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#191C19] dark:text-[#D7E3DC] font-medium">
                        <Check className="w-4 h-4 text-[#173D35] shrink-0" />
                        <span>Checkbox tracking synced to your user account</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#191C19] dark:text-[#D7E3DC] font-medium">
                        <Check className="w-4 h-4 text-[#173D35] shrink-0" />
                        <span>Free, verified learning resources for every skill</span>
                      </div>
                    </div>
                    <div className="pt-2">
                      <Link
                        to="/roadmap"
                        className="inline-flex items-center gap-2 text-xs font-bold text-[#002720] dark:text-[#A7DFCE] hover:underline"
                      >
                        <span>Open Career Roadmap</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Visual Roadmap Stepper Card */}
                  <div className="lg:col-span-7 bg-white dark:bg-[#202926] p-5 sm:p-6 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-[#E5E3DC] dark:border-[#2D3934]">
                      <div>
                        <div className="text-xs font-bold text-[#002720] dark:text-white">Target: Full Stack Developer</div>
                        <div className="text-[11px] text-[#616B66]">Milestone Progress: 3 of 5 Completed</div>
                      </div>
                      <span className="text-xs font-bold text-[#173D35] dark:text-[#88D3BF]">60% Complete</span>
                    </div>

                    <div className="space-y-3">
                      {/* Step 1 */}
                      <div className="flex items-start gap-3 p-2.5 rounded-lg bg-[#EBF5E9] dark:bg-[#1A2822] border border-[#D0E8CA] dark:border-[#274035]">
                        <div className="w-5 h-5 rounded-full bg-[#173D35] text-white flex items-center justify-center text-xs shrink-0 mt-0.5">
                          ✓
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[#002720] dark:text-white">Phase 1: Modern JavaScript &amp; React Architecture</div>
                          <div className="text-[11px] text-[#616B66] dark:text-[#9BAAA3]">Completed • Hooks, state management, and component lifecycles</div>
                        </div>
                      </div>

                      {/* Step 2 (Active) */}
                      <div className="flex items-start gap-3 p-2.5 rounded-lg bg-[#FFF7F4] dark:bg-[#281D1A] border border-[#F3D7CD] dark:border-[#3D2520]">
                        <div className="w-5 h-5 rounded-full bg-[#C96F50] text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                          2
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[#C96F50] flex items-center gap-1.5">
                            <span>Phase 2: Backend APIs &amp; PostgreSQL Databases</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#C96F50] text-white font-semibold">Active</span>
                          </div>
                          <div className="text-[11px] text-[#48534E] dark:text-[#B5C4BC]">In progress • Express, relational schema design, indexing</div>
                        </div>
                      </div>

                      {/* Step 3 */}
                      <div className="flex items-start gap-3 p-2.5 rounded-lg bg-[#F7F6F2] dark:bg-[#18211E] border border-[#E5E3DC] dark:border-[#2A3631]">
                        <div className="w-5 h-5 rounded-full bg-[#E5E3DC] dark:bg-[#2F3E37] text-[#616B66] flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                          3
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[#616B66] dark:text-[#9BAAA3]">Phase 3: Docker Containers &amp; Cloud Deployment</div>
                          <div className="text-[11px] text-[#818E87]">Upcoming • CI/CD pipelines, containerization, security basics</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: PORTFOLIO BUILDER PREVIEW */}
              {activeTab === 'portfolio' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-5 space-y-4">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#DBE6D8] dark:bg-[#203D32] text-[#002720] dark:text-[#A7DFCE] text-xs font-semibold">
                      <Globe className="w-3.5 h-3.5" />
                      <span>Portfolio Builder</span>
                    </div>
                    <h3 className="font-serif text-2xl font-bold text-[#002720] dark:text-white leading-tight">
                      Build your professional portfolio in minutes.
                    </h3>
                    <p className="text-sm text-[#48534E] dark:text-[#A1B2A9] leading-relaxed">
                      Fill out your projects, work experience, and contact links. We automatically create a mobile-responsive portfolio site with a live public link you can share with recruiters.
                    </p>
                    <div className="space-y-2 pt-2">
                      <div className="flex items-center gap-2 text-xs text-[#191C19] dark:text-[#D7E3DC] font-medium">
                        <Check className="w-4 h-4 text-[#173D35] shrink-0" />
                        <span>Instant live link: careerboost.ai/p/yourname</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#191C19] dark:text-[#D7E3DC] font-medium">
                        <Check className="w-4 h-4 text-[#173D35] shrink-0" />
                        <span>Interactive live preview as you type</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#191C19] dark:text-[#D7E3DC] font-medium">
                        <Check className="w-4 h-4 text-[#173D35] shrink-0" />
                        <span>Export your profile data as clean JSON anytime</span>
                      </div>
                    </div>
                    <div className="pt-2">
                      <Link
                        to="/portfolio"
                        className="inline-flex items-center gap-2 text-xs font-bold text-[#002720] dark:text-[#A7DFCE] hover:underline"
                      >
                        <span>Open Portfolio Builder</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Visual Portfolio Browser Mockup */}
                  <div className="lg:col-span-7 bg-white dark:bg-[#202926] rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs overflow-hidden">
                    {/* Browser Chrome Header */}
                    <div className="bg-[#F7F6F2] dark:bg-[#19221F] px-4 py-2 border-b border-[#E5E3DC] dark:border-[#2D3934] flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#E58373]" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#E5C269]" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#75C88E]" />
                      </div>
                      <div className="text-[11px] font-mono text-[#616B66] bg-white dark:bg-[#202926] px-3 py-0.5 rounded border border-[#E5E3DC] dark:border-[#2D3934]">
                        careerboost.ai/p/alex-dev
                      </div>
                      <div className="w-8" />
                    </div>

                    {/* Mini Website Preview */}
                    <div className="p-5 space-y-4">
                      <div>
                        <div className="text-base font-serif font-bold text-[#002720] dark:text-white">Alex Developer</div>
                        <div className="text-xs text-[#173D35] dark:text-[#88D3BF] font-semibold">Full Stack Software Engineer • San Francisco, CA</div>
                        <p className="text-xs text-[#48534E] dark:text-[#A1B2A9] mt-1 leading-relaxed">
                          Building responsive web applications and scalable APIs with React, TypeScript, and Node.js.
                        </p>
                      </div>

                      <div className="space-y-2">
                        <div className="text-[11px] font-bold text-[#616B66] uppercase tracking-wider">Featured Project:</div>
                        <div className="p-3 bg-[#F7F6F2] dark:bg-[#18211E] rounded-lg border border-[#E5E3DC] dark:border-[#2A3631] space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#002720] dark:text-white">Collaborative Task Workspace</span>
                            <span className="text-[10px] text-[#C96F50] font-semibold">Live Demo →</span>
                          </div>
                          <p className="text-[11px] text-[#616B66]">Full-stack productivity tool with real-time updates and PostgreSQL backend.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 3. The 5 Core Tools Breakdown */}
        <section id="tools" className="py-16 md:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs uppercase tracking-wider font-bold text-[#C96F50] block mb-2">
              All Features
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#002720] dark:text-[#E8F0EC] font-bold tracking-tight mb-3">
              Everything you need to advance your career.
            </h2>
            <p className="text-sm text-[#48534E] dark:text-[#A1B2A9]">
              Five practical tools designed to replace confusion with clear, step-by-step guidance.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Tool 1: Resume Checker */}
            <div className="bg-white dark:bg-[#1A221F] p-6 rounded-2xl border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs hover:border-[#173D35]/40 transition-colors flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-[#DBE6D8] dark:bg-[#203D32] text-[#002720] dark:text-[#A7DFCE] flex items-center justify-center mb-4">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-xl font-bold text-[#002720] dark:text-white mb-2">
                  Resume Checker
                </h3>
                <p className="text-xs text-[#48534E] dark:text-[#A1B2A9] leading-relaxed mb-6">
                  Check and improve your resume. Get your score out of 100, identify missing keywords, and copy rewritten high-impact bullet points.
                </p>
              </div>
              <Link
                to="/resume"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#002720] dark:text-[#A7DFCE] hover:text-[#173D35] group"
              >
                <span>Check Your Resume</span>
                <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            {/* Tool 2: Job Matcher */}
            <div className="bg-white dark:bg-[#1A221F] p-6 rounded-2xl border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs hover:border-[#173D35]/40 transition-colors flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-[#DBE6D8] dark:bg-[#203D32] text-[#002720] dark:text-[#A7DFCE] flex items-center justify-center mb-4">
                  <Crosshair className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-xl font-bold text-[#002720] dark:text-white mb-2">
                  Job Matcher
                </h3>
                <p className="text-xs text-[#48534E] dark:text-[#A1B2A9] leading-relaxed mb-6">
                  Find how well your resume matches a job. Paste any job description to see your match percentage, matching skills, and what to study next.
                </p>
              </div>
              <Link
                to="/jobs"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#002720] dark:text-[#A7DFCE] hover:text-[#173D35] group"
              >
                <span>Find Job Matches</span>
                <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            {/* Tool 3: Interview Practice */}
            <div className="bg-white dark:bg-[#1A221F] p-6 rounded-2xl border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs hover:border-[#173D35]/40 transition-colors flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-[#DBE6D8] dark:bg-[#203D32] text-[#002720] dark:text-[#A7DFCE] flex items-center justify-center mb-4">
                  <Mic className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-xl font-bold text-[#002720] dark:text-white mb-2">
                  Interview Practice
                </h3>
                <p className="text-xs text-[#48534E] dark:text-[#A1B2A9] leading-relaxed mb-6">
                  Practice interview questions with real feedback. Answer timed questions by speaking or typing, and get clear scoring with tips to improve.
                </p>
              </div>
              <Link
                to="/interview"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#002720] dark:text-[#A7DFCE] hover:text-[#173D35] group"
              >
                <span>Start Practice Session</span>
                <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            {/* Tool 4: Career Roadmap */}
            <div className="bg-white dark:bg-[#1A221F] p-6 rounded-2xl border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs hover:border-[#173D35]/40 transition-colors flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-[#DBE6D8] dark:bg-[#203D32] text-[#002720] dark:text-[#A7DFCE] flex items-center justify-center mb-4">
                  <Compass className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-xl font-bold text-[#002720] dark:text-white mb-2">
                  Career Roadmap
                </h3>
                <p className="text-xs text-[#48534E] dark:text-[#A1B2A9] leading-relaxed mb-6">
                  Plan what skills to learn next. Get a progressive step-by-step learning path tailored to your target job with verified free tutorials.
                </p>
              </div>
              <Link
                to="/roadmap"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#002720] dark:text-[#A7DFCE] hover:text-[#173D35] group"
              >
                <span>View Career Roadmap</span>
                <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            {/* Tool 5: Portfolio Builder */}
            <div className="bg-white dark:bg-[#1A221F] p-6 rounded-2xl border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs hover:border-[#173D35]/40 transition-colors flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-[#DBE6D8] dark:bg-[#203D32] text-[#002720] dark:text-[#A7DFCE] flex items-center justify-center mb-4">
                  <Globe className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-xl font-bold text-[#002720] dark:text-white mb-2">
                  Portfolio Builder
                </h3>
                <p className="text-xs text-[#48534E] dark:text-[#A1B2A9] leading-relaxed mb-6">
                  Build your professional portfolio. Enter your projects and work history to create a clean, modern website with a shareable public link.
                </p>
              </div>
              <Link
                to="/portfolio"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#002720] dark:text-[#A7DFCE] hover:text-[#173D35] group"
              >
                <span>Build Your Portfolio</span>
                <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            {/* Account & Progress Integration Card */}
            <div className="bg-[#F7F6F2] dark:bg-[#1E2724] p-6 rounded-2xl border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-[#FFF3EE] dark:bg-[#33221E] text-[#C96F50] flex items-center justify-center mb-4">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-xl font-bold text-[#002720] dark:text-white mb-2">
                  XP &amp; Skill Progression
                </h3>
                <p className="text-xs text-[#48534E] dark:text-[#A1B2A9] leading-relaxed mb-6">
                  Every resume scan, practice interview, and completed roadmap milestone awards XP to level up your profile and track real growth over time.
                </p>
              </div>
              <Link
                to="/settings"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C96F50] hover:underline group"
              >
                <span>View Profile &amp; Stats</span>
                <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </section>

        {/* 4. How It Works (Simple 3-Step Process) */}
        <section id="how-it-works" className="py-16 md:py-24 bg-white dark:bg-[#161D1A] border-y border-[#E5E3DC]/70 dark:border-[#27322E]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <span className="text-xs uppercase tracking-wider font-bold text-[#C96F50] block mb-2">
                Simple Workflow
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#002720] dark:text-[#E8F0EC] font-bold tracking-tight mb-3">
                How CareerBoost AI helps you get hired.
              </h2>
              <p className="text-sm text-[#48534E] dark:text-[#A1B2A9]">
                Three clear steps to turn your experience into job offers.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Step 1 */}
              <div className="bg-[#FBFBF9] dark:bg-[#1A221F] p-8 rounded-2xl border border-[#E5E3DC] dark:border-[#2D3934] relative">
                <div className="text-2xl font-serif font-bold text-[#C96F50] mb-3">
                  01
                </div>
                <h3 className="font-serif text-lg font-bold text-[#002720] dark:text-white mb-2">
                  Check your baseline
                </h3>
                <p className="text-xs text-[#48534E] dark:text-[#A1B2A9] leading-relaxed">
                  Upload your resume to check your score, find missing keywords, and see how well you match real job postings.
                </p>
              </div>

              {/* Step 2 */}
              <div className="bg-[#FBFBF9] dark:bg-[#1A221F] p-8 rounded-2xl border border-[#E5E3DC] dark:border-[#2D3934] relative">
                <div className="text-2xl font-serif font-bold text-[#C96F50] mb-3">
                  02
                </div>
                <h3 className="font-serif text-lg font-bold text-[#002720] dark:text-white mb-2">
                  Practice and learn
                </h3>
                <p className="text-xs text-[#48534E] dark:text-[#A1B2A9] leading-relaxed">
                  Rehearse interview questions with instant feedback and follow your step-by-step roadmap to master new skills.
                </p>
              </div>

              {/* Step 3 */}
              <div className="bg-[#FBFBF9] dark:bg-[#1A221F] p-8 rounded-2xl border border-[#E5E3DC] dark:border-[#2D3934] relative">
                <div className="text-2xl font-serif font-bold text-[#C96F50] mb-3">
                  03
                </div>
                <h3 className="font-serif text-lg font-bold text-[#002720] dark:text-white mb-2">
                  Apply and stand out
                </h3>
                <p className="text-xs text-[#48534E] dark:text-[#A1B2A9] leading-relaxed">
                  Apply with high-impact bullets and share a polished online portfolio that proves your capabilities to recruiters.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Clean Final Call-to-Action Banner */}
        <section className="py-16 md:py-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#002720] dark:bg-[#1C2C25] rounded-3xl p-8 sm:p-12 text-center text-white relative overflow-hidden shadow-md">
            <div className="relative z-10 max-w-2xl mx-auto space-y-4">
              <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight">
                Ready to take the next step in your career?
              </h2>
              <p className="text-sm text-[#D7E3DC] leading-relaxed">
                Join thousands of students and job seekers using CareerBoost AI to check resumes, practice interviews, and plan their path to employment.
              </p>
              <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  to={user ? '/dashboard' : '/auth?mode=signup'}
                  className="w-full sm:w-auto bg-[#DBE6D8] text-[#002720] font-semibold text-xs px-6 py-3 rounded-xl hover:bg-white transition-colors"
                >
                  {user ? 'Go to Your Dashboard' : 'Create Free Account'}
                </Link>
                <button
                  type="button"
                  onClick={handleDemoLaunch}
                  className="w-full sm:w-auto bg-[#173D35] text-white border border-[#305950] font-semibold text-xs px-6 py-3 rounded-xl hover:bg-[#20493F] transition-colors cursor-pointer"
                >
                  Try Instant Demo
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-[#161D1A] border-t border-[#E5E3DC]/70 dark:border-[#27322E] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-[#002720] text-white flex items-center justify-center font-serif text-xs font-bold">
              C
            </div>
            <span className="font-serif font-bold text-base text-[#002720] dark:text-[#E8F0EC]">
              CareerBoost AI
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-[#616B66] dark:text-[#9BAAA3]">
            <a href="#tools" className="hover:text-[#002720] dark:hover:text-white transition-colors">
              Career Tools
            </a>
            <a href="#how-it-works" className="hover:text-[#002720] dark:hover:text-white transition-colors">
              How It Works
            </a>
            <Link to="/settings" className="hover:text-[#002720] dark:hover:text-white transition-colors">
              Settings &amp; Account
            </Link>
            <a href="mailto:support@careerboost.ai" className="hover:text-[#002720] dark:hover:text-white transition-colors">
              Support
            </a>
          </div>

          <div className="text-xs text-[#818E87]">
            © {new Date().getFullYear()} CareerBoost AI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
