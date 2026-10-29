import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Briefcase,
  FileText,
  Mic,
  Compass,
  Globe,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Play,
  Crosshair,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import HeroTrajectoryVisual from '../components/HeroTrajectoryVisual';
import InteractiveAtsTransformer from '../components/InteractiveAtsTransformer';
import InteractiveInterviewProof from '../components/InteractiveInterviewProof';

export default function Landing() {
  const { user, signInWithDemo } = useAuth();
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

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

  const scrollToSection = (id: string) => {
    setMobileNavOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#20231F] flex flex-col selection:bg-[#DCE7D9] selection:text-[#173D35]">
      {/* 1. Architectural Header */}
      <header className="sticky top-0 z-50 border-b border-[#E5E3DC] bg-[#F7F5F0]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-sm bg-[#173D35] flex items-center justify-center text-white">
              <span className="font-serif font-bold text-sm tracking-tighter">CB</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-serif text-lg tracking-tight text-[#173D35] font-normal">
                CareerBoost <span className="font-sans text-xs tracking-normal font-semibold text-[#6B726C]">AI</span>
              </span>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded-sm bg-[#DCE7D9] text-[#173D35] border border-[#173D35]/15 font-semibold">
                EDITION 2026
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-mono uppercase tracking-wider text-[#6B726C]">
            <button
              type="button"
              onClick={() => scrollToSection('telemetry')}
              className="hover:text-[#173D35] transition-colors cursor-pointer"
            >
              Trajectory
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('ats-engine')}
              className="hover:text-[#173D35] transition-colors cursor-pointer"
            >
              ATS Benchmark
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('mock-simulator')}
              className="hover:text-[#173D35] transition-colors cursor-pointer"
            >
              STAR Engine
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('suite')}
              className="hover:text-[#173D35] transition-colors cursor-pointer"
            >
              Instruments
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('methodology')}
              className="hover:text-[#173D35] transition-colors cursor-pointer"
            >
              Methodology
            </button>
          </nav>

          {/* Action CTAs */}
          <div className="hidden sm:flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#173D35] text-white font-medium text-xs hover:bg-[#0F2923] transition-all shadow-xs"
              >
                Go to Dashboard
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleDemoLaunch}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-mono text-[#6B726C] hover:text-[#173D35] hover:bg-white border border-transparent hover:border-[#E5E3DC] transition-all cursor-pointer"
                  title="Launch with pre-seeded developer profile"
                >
                  <Play className="w-3 h-3 text-[#173D35] fill-[#173D35]" />
                  Instant Sandbox
                </button>
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm border border-[#E5E3DC] text-xs font-medium text-[#20231F] bg-white hover:bg-[#F7F5F0] transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/auth?mode=signup"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-sm bg-[#173D35] text-white text-xs font-semibold hover:bg-[#0F2923] transition-all shadow-xs"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="md:hidden p-2 rounded-sm text-[#20231F] hover:bg-white border border-transparent hover:border-[#E5E3DC]"
            aria-label="Toggle Navigation Menu"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileNavOpen && (
          <div className="md:hidden border-b border-[#E5E3DC] bg-[#F7F5F0] p-4 space-y-3">
            <nav className="flex flex-col space-y-2 text-xs font-mono uppercase tracking-wider text-[#6B726C]">
              <button
                type="button"
                onClick={() => scrollToSection('telemetry')}
                className="text-left py-1.5 hover:text-[#173D35]"
              >
                Trajectory
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('ats-engine')}
                className="text-left py-1.5 hover:text-[#173D35]"
              >
                ATS Benchmark
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('mock-simulator')}
                className="text-left py-1.5 hover:text-[#173D35]"
              >
                STAR Engine
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('suite')}
                className="text-left py-1.5 hover:text-[#173D35]"
              >
                Instruments
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('methodology')}
                className="text-left py-1.5 hover:text-[#173D35]"
              >
                Methodology
              </button>
            </nav>
            <div className="pt-3 border-t border-[#E5E3DC] flex flex-col gap-2">
              <button
                type="button"
                onClick={handleDemoLaunch}
                className="w-full py-2.5 rounded-sm border border-[#E5E3DC] bg-white text-xs font-mono font-medium text-[#20231F] flex items-center justify-center gap-2"
              >
                <Play className="w-3.5 h-3.5 text-[#173D35] fill-[#173D35]" />
                Launch Instant Sandbox
              </button>
              <Link
                to="/auth?mode=signup"
                className="w-full py-2.5 rounded-sm bg-[#173D35] text-white text-xs font-semibold text-center"
              >
                Create Account
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* 2. Asymmetric Two-Column Editorial Hero */}
      <section id="telemetry" className="relative pt-12 sm:pt-20 pb-16 sm:pb-24 border-b border-[#E5E3DC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Column: Value Narrative (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              {/* Telemetry Kicker */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm border border-[#E5E3DC] bg-white text-xs font-mono text-[#6B726C]">
                <span className="w-2 h-2 rounded-full bg-[#173D35]" />
                <span>TECHNICAL CAREER PLATFORM</span>
                <span className="text-[#E5E3DC]">/</span>
                <span className="text-[#173D35] font-semibold">2026 RECRUITER BENCHMARKS</span>
              </div>

              {/* Headline */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif text-[#20231F] leading-[1.08]">
                The disciplined path from code to senior offer.
              </h1>

              {/* Supporting Copy */}
              <p className="text-base sm:text-lg text-[#6B726C] max-w-2xl leading-relaxed">
                Skip generic advice. Benchmark your resume against real applicant tracking systems, drill timed mock technical rounds evaluated on the STAR framework, and navigate a verified curriculum toward your target compensation.
              </p>

              {/* Hero Action Row */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  to={user ? '/dashboard' : '/auth?mode=signup'}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-sm bg-[#173D35] text-white font-medium text-xs hover:bg-[#0F2923] transition-all text-center shadow-xs"
                >
                  Build Your Career Plan
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <button
                  type="button"
                  onClick={handleDemoLaunch}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-sm border border-[#E5E3DC] bg-white text-[#20231F] font-mono text-xs hover:bg-[#F7F5F0] transition-colors text-center cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 text-[#173D35] fill-[#173D35]" />
                  Launch Instant Sandbox
                </button>
              </div>

              {/* Trust Guarantees */}
              <div className="pt-4 flex flex-wrap items-center gap-6 text-xs font-mono text-[#6B726C] border-t border-[#E5E3DC]">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#173D35]" /> Deterministic ATS scan
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#173D35]" /> STAR answer evaluation
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#173D35]" /> Isolated user privacy
                </span>
              </div>
            </div>

            {/* Right Column: Hero Signature Interactive Visual (5 cols) */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1, duration: 0.3 }}
              className="lg:col-span-5 w-full"
            >
              <HeroTrajectoryVisual />
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3. Proof of Method: Interactive ATS Transformer */}
      <section id="ats-engine" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 border-b border-[#E5E3DC]">
        <div className="max-w-2xl space-y-2">
          <span className="px-2.5 py-1 rounded-sm bg-[#DCE7D9] text-[#173D35] font-mono text-[11px] font-semibold uppercase tracking-wider inline-block">
            Proof of Method: Diagnostic Engine
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif text-[#20231F]">
            Eliminate resume black holes with measurable keyword calibration.
          </h2>
          <p className="text-xs sm:text-sm text-[#6B726C] leading-relaxed">
            Over 80% of developer applications fail automated applicant tracking algorithms before human inspection. CareerBoost AI pinpoints missing tech keywords, weak passive phrasing, and unquantified achievements.
          </p>
        </div>

        <InteractiveAtsTransformer />
      </section>

      {/* 4. Realistic Mock Interview Simulation */}
      <section id="mock-simulator" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 border-b border-[#E5E3DC]">
        <div className="max-w-2xl space-y-2">
          <span className="px-2.5 py-1 rounded-sm bg-[#DCE7D9] text-[#173D35] font-mono text-[11px] font-semibold uppercase tracking-wider inline-block">
            Pressure-Tested Simulation
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif text-[#20231F]">
            Real interview questions. Evaluated on the STAR framework.
          </h2>
          <p className="text-xs sm:text-sm text-[#6B726C] leading-relaxed">
            Answer technical, architectural, and behavioral prompts under realistic time constraints. Receive concrete feedback across technical depth, structured delivery, and conciseness.
          </p>
        </div>

        <InteractiveInterviewProof />
      </section>

      {/* 5. The 5 Core Capabilities: Asymmetric Editorial Suite */}
      <section id="suite" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 border-b border-[#E5E3DC]">
        <div className="max-w-2xl space-y-2">
          <span className="px-2.5 py-1 rounded-sm bg-[#DCE7D9] text-[#173D35] font-mono text-[11px] font-semibold uppercase tracking-wider inline-block">
            Engineering Suite
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif text-[#20231F]">
            Five focused instruments for your career advancement.
          </h2>
          <p className="text-xs sm:text-sm text-[#6B726C] leading-relaxed">
            A cohesive system addressing every stage of the tech hiring pipeline without fragmented tools.
          </p>
        </div>

        {/* Varied Asymmetric Layout */}
        <div className="grid lg:grid-cols-12 gap-5">
          {/* Item 1: Job Matcher (7 Cols) */}
          <div className="lg:col-span-7 bg-white rounded-md p-6 sm:p-7 border border-[#E5E3DC] flex flex-col justify-between space-y-6 shadow-xs">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-sm bg-[#DCE7D9] text-[#173D35] flex items-center justify-center font-bold">
                  <Crosshair className="w-4 h-4" />
                </div>
                <span className="font-mono text-xs text-[#6B726C]">01 // COMPATIBILITY</span>
              </div>

              <div>
                <h3 className="text-lg font-serif text-[#20231F]">
                  Precision Job & Skill Intersector
                </h3>
                <p className="text-xs sm:text-sm text-[#6B726C] leading-relaxed mt-1 max-w-xl">
                  Evaluates your profile against curated market positions or any custom employer job description, outputting transparent match percentages and a prioritized gap list.
                </p>
              </div>

              {/* Mini feature snippet */}
              <div className="p-3.5 rounded-sm bg-[#F7F5F0] border border-[#E5E3DC] grid sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[11px] font-mono text-[#173D35] block mb-1 font-semibold">Matched Skills</span>
                  <div className="flex flex-wrap gap-1">
                    <span className="px-1.5 py-0.5 rounded-sm bg-[#DCE7D9] text-[#173D35] font-mono text-[10px]">React</span>
                    <span className="px-1.5 py-0.5 rounded-sm bg-[#DCE7D9] text-[#173D35] font-mono text-[10px]">TypeScript</span>
                    <span className="px-1.5 py-0.5 rounded-sm bg-[#DCE7D9] text-[#173D35] font-mono text-[10px]">PostgreSQL</span>
                  </div>
                </div>
                <div>
                  <span className="text-[11px] font-mono text-[#C96F50] block mb-1 font-semibold">Missing Requirements</span>
                  <div className="flex flex-wrap gap-1">
                    <span className="px-1.5 py-0.5 rounded-sm bg-[#C96F50]/10 text-[#C96F50] font-mono text-[10px]">Redis Caching</span>
                    <span className="px-1.5 py-0.5 rounded-sm bg-[#C96F50]/10 text-[#C96F50] font-mono text-[10px]">Kafka</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E3DC] flex items-center justify-between text-xs">
              <span className="font-mono text-[#6B726C]">Curated + Custom Descriptions</span>
              <Link to="/jobs" className="text-[#173D35] font-semibold inline-flex items-center gap-1 hover:underline">
                Explore Job Matcher <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Item 2: Personalized Roadmap (5 Cols) */}
          <div className="lg:col-span-5 bg-white rounded-md p-6 sm:p-7 border border-[#E5E3DC] flex flex-col justify-between space-y-6 shadow-xs">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-sm bg-[#DCE7D9] text-[#173D35] flex items-center justify-center font-bold">
                  <Compass className="w-4 h-4" />
                </div>
                <span className="font-mono text-xs text-[#6B726C]">02 // CURRICULUM</span>
              </div>

              <div>
                <h3 className="text-lg font-serif text-[#20231F]">
                  Phased Career Roadmap
                </h3>
                <p className="text-xs sm:text-sm text-[#6B726C] leading-relaxed mt-1">
                  Structured learning tracks with verified engineering documentation links and hands-on milestone checklists.
                </p>
              </div>

              {/* Mini progression check */}
              <div className="p-3.5 rounded-sm bg-[#F7F5F0] border border-[#E5E3DC] space-y-2 text-xs">
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-[#6B726C]">Phase 02: Distributed Systems</span>
                  <span className="text-[#173D35] font-bold">3/4 Done</span>
                </div>
                <div className="h-1.5 w-full bg-[#E5E3DC] rounded-full overflow-hidden">
                  <div className="h-full bg-[#173D35] rounded-full w-3/4" />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E3DC] flex items-center justify-between text-xs">
              <span className="font-mono text-[#6B726C]">Interactive Checklists</span>
              <Link to="/roadmap" className="text-[#173D35] font-semibold inline-flex items-center gap-1 hover:underline">
                View Roadmap <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Item 3: ATS Resume Analyzer (4 Cols) */}
          <div className="lg:col-span-4 bg-white rounded-md p-6 border border-[#E5E3DC] flex flex-col justify-between space-y-4 shadow-xs">
            <div className="space-y-3">
              <div className="w-8 h-8 rounded-sm bg-[#DCE7D9] text-[#173D35] flex items-center justify-center font-bold">
                <FileText className="w-4 h-4" />
              </div>
              <h3 className="text-base font-serif text-[#20231F]">
                ATS Resume Diagnostic
              </h3>
              <p className="text-xs text-[#6B726C] leading-relaxed">
                Scan keyword density, verify section formatting, and generate quantified STAR bullet points with PDF/DOCX import.
              </p>
            </div>
            <div className="pt-3 border-t border-[#E5E3DC] flex items-center justify-between text-xs">
              <span className="font-mono text-[#6B726C] text-[11px]">Instant Scoring</span>
              <Link to="/resume" className="text-[#173D35] font-semibold hover:underline flex items-center gap-1">
                Scan <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Item 4: Mock Interview Simulator (4 Cols) */}
          <div className="lg:col-span-4 bg-white rounded-md p-6 border border-[#E5E3DC] flex flex-col justify-between space-y-4 shadow-xs">
            <div className="space-y-3">
              <div className="w-8 h-8 rounded-sm bg-[#DCE7D9] text-[#173D35] flex items-center justify-center font-bold">
                <Mic className="w-4 h-4" />
              </div>
              <h3 className="text-base font-serif text-[#20231F]">
                STAR Mock Interview
              </h3>
              <p className="text-xs text-[#6B726C] leading-relaxed">
                Timed simulation rounds across technical architecture and behavioral questions with instant NLP rubric breakdown.
              </p>
            </div>
            <div className="pt-3 border-t border-[#E5E3DC] flex items-center justify-between text-xs">
              <span className="font-mono text-[#6B726C] text-[11px]">STAR Rubric</span>
              <Link to="/interview" className="text-[#173D35] font-semibold hover:underline flex items-center gap-1">
                Practice <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Item 5: Developer Showcase Portfolio (4 Cols) */}
          <div className="lg:col-span-4 bg-white rounded-md p-6 border border-[#E5E3DC] flex flex-col justify-between space-y-4 shadow-xs">
            <div className="space-y-3">
              <div className="w-8 h-8 rounded-sm bg-[#DCE7D9] text-[#173D35] flex items-center justify-center font-bold">
                <Globe className="w-4 h-4" />
              </div>
              <h3 className="text-base font-serif text-[#20231F]">
                Hosted Portfolio Showcase
              </h3>
              <p className="text-xs text-[#6B726C] leading-relaxed">
                Publish a clean, responsive developer showcase with custom slugs (`/p/:slug`), theme options, and one-click PDF export.
              </p>
            </div>
            <div className="pt-3 border-t border-[#E5E3DC] flex items-center justify-between text-xs">
              <span className="font-mono text-[#6B726C] text-[11px]">Live Hosting</span>
              <Link to="/portfolio" className="text-[#173D35] font-semibold hover:underline flex items-center gap-1">
                Publish <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Systematic 3-Step Methodology */}
      <section id="methodology" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 border-b border-[#E5E3DC]">
        <div className="max-w-2xl space-y-2">
          <span className="px-2.5 py-1 rounded-sm bg-[#DCE7D9] text-[#173D35] font-mono text-[11px] font-semibold uppercase tracking-wider inline-block">
            Methodology
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif text-[#20231F]">
            A three-step disciplined sequence to hiring readiness.
          </h2>
          <p className="text-xs sm:text-sm text-[#6B726C] leading-relaxed">
            Eliminate trial-and-error by following an engineering-backed progression.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white p-6 sm:p-7 rounded-md border border-[#E5E3DC] space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-[#173D35]">STAGE 01</span>
              <span className="font-mono text-[11px] text-[#6B726C]">DIAGNOSTIC</span>
            </div>
            <h3 className="font-serif text-lg text-[#20231F]">
              Establish Quantitative Baseline
            </h3>
            <p className="text-xs text-[#6B726C] leading-relaxed">
              Scan your resume against automated ATS filters. Pinpoint missing high-demand technical keywords, weak verbs, and unquantified metrics.
            </p>
          </div>

          <div className="bg-white p-6 sm:p-7 rounded-md border border-[#E5E3DC] space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-[#173D35]">STAGE 02</span>
              <span className="font-mono text-[11px] text-[#6B726C]">REINFORCE</span>
            </div>
            <h3 className="font-serif text-lg text-[#20231F]">
              Bridge Gaps & Drill Under Pressure
            </h3>
            <p className="text-xs text-[#6B726C] leading-relaxed">
              Complete your personalized roadmap milestones with verified docs. Conduct timed mock technical rounds evaluated on STAR answer criteria.
            </p>
          </div>

          <div className="bg-white p-6 sm:p-7 rounded-md border border-[#E5E3DC] space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-[#173D35]">STAGE 03</span>
              <span className="font-mono text-[11px] text-[#6B726C]">DEPLOY</span>
            </div>
            <h3 className="font-serif text-lg text-[#20231F]">
              Publish Proof of Competence
            </h3>
            <p className="text-xs text-[#6B726C] leading-relaxed">
              Deploy your verified developer portfolio, link real GitHub implementations, and apply directly to matching roles with maximum qualification fit.
            </p>
          </div>
        </div>
      </section>

      {/* 7. Take Command & Instant Sandbox CTA */}
      <section className="py-20 border-b border-[#E5E3DC] bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <span className="px-2.5 py-1 rounded-sm bg-[#DCE7D9] text-[#173D35] font-mono text-[11px] font-semibold uppercase tracking-wider inline-block">
            Immediate Access
          </span>
          <h2 className="text-3xl sm:text-4xl font-serif text-[#20231F]">
            Start structuring your engineering career today.
          </h2>
          <p className="text-xs sm:text-sm text-[#6B726C] max-w-xl mx-auto leading-relaxed">
            Zero marketing fluff, no credit card required. Run a resume diagnostic or take a mock interview round in under three minutes.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              to="/auth?mode=signup"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-sm bg-[#173D35] text-white font-medium text-xs hover:bg-[#0F2923] transition-all shadow-xs"
            >
              Get Started for Free
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleDemoLaunch}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] text-[#20231F] font-mono text-xs hover:bg-white transition-colors cursor-pointer"
            >
              <Play className="w-3 h-3 text-[#173D35] fill-[#173D35]" />
              Launch Instant Demo Sandbox
            </button>
          </div>
        </div>
      </section>

      {/* 8. Technical Minimalist Footer */}
      <footer className="py-8 bg-[#F7F5F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-sm bg-[#173D35] flex items-center justify-center text-white">
              <Briefcase className="w-3 h-3" />
            </div>
            <span className="font-serif text-sm text-[#173D35]">CareerBoost AI</span>
            <span className="text-xs text-[#6B726C] font-mono ml-2">© {new Date().getFullYear()}</span>
            <span className="hidden sm:inline-flex items-center gap-1 ml-4 text-[11px] font-mono text-[#173D35]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#173D35]" /> Systems Operational
            </span>
          </div>

          <div className="flex items-center gap-5 text-xs text-[#6B726C] font-mono">
            <Link to="/resume" className="hover:text-[#173D35] transition-colors">Resume ATS</Link>
            <Link to="/interview" className="hover:text-[#173D35] transition-colors">Mock Rounds</Link>
            <Link to="/jobs" className="hover:text-[#173D35] transition-colors">Job Matcher</Link>
            <Link to="/roadmap" className="hover:text-[#173D35] transition-colors">Roadmap</Link>
            <Link to="/portfolio" className="hover:text-[#173D35] transition-colors">Portfolio</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
