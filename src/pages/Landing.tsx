import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Mic,
  Crosshair,
  Compass,
  Globe,
  ArrowRight,
  Menu,
  X,
  Play,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Landing() {
  const { user, signInWithDemo } = useAuth();
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeStepTrack, setActiveStepTrack] = useState<'technical' | 'product' | 'ai'>('technical');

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

  const tracks = {
    technical: {
      label: 'Technical Leadership Track',
      step1: 'Systems Design, Distributed State',
      step2: 'SOC-2 Compliance, Multi-Region Scale',
      step3: 'Architecture Simulator · 3 Scenarios',
      step4: 'Staff Product Architect',
    },
    product: {
      label: 'AI Systems Engineering Track',
      step1: 'Python, TypeScript, LLM Orchestration',
      step2: 'Vector Databases, Guardrails, Latency',
      step3: 'Agentic Pipeline Benchmark · 94% Target',
      step4: 'Principal AI Platform Engineer',
    },
    ai: {
      label: 'Full Stack Executive Track',
      step1: 'React, Node.js, Cloud Infrastructure',
      step2: 'Team Scaling, Tech Strategy, Budgets',
      step3: 'Executive STAR Interview · 4 Rounds',
      step4: 'VP / Head of Engineering',
    },
  };

  const currentTrackData = tracks[activeStepTrack];

  return (
    <div className="bg-surface font-body-md text-on-surface min-h-screen flex flex-col selection:bg-secondary-container selection:text-primary">
      {/* 1. Header (Stitch Specification) */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-surface/90 backdrop-blur-md border-b border-outline-variant/30">
        <div className="h-16 max-w-7xl mx-auto px-margin-mobile lg:px-margin flex items-center justify-between">
          <Link to="/" className="flex items-center gap-1.5 focus:outline-none">
            <span className="font-headline-sm text-headline-sm text-primary tracking-tight font-serif">
              CareerBoost AI
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-primary-container mt-1.5" />
          </Link>

          <div className="hidden md:flex items-center gap-space-lg">
            <nav className="flex items-center gap-space-md">
              <a
                href="#features-index"
                className="transition-colors text-primary font-semibold text-sm hover:text-primary-container"
              >
                Features
              </a>
              <a
                href="#methodology"
                className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors"
              >
                Methodology
              </a>
              {user ? (
                <Link
                  to="/dashboard"
                  className="font-label-md text-label-md text-primary font-medium hover:underline"
                >
                  Workspace
                </Link>
              ) : (
                <Link
                  to="/auth"
                  className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  Sign in
                </Link>
              )}
            </nav>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleDemoLaunch}
                className="text-xs font-medium px-3 py-1.5 rounded-md border border-outline-variant/50 hover:bg-surface-container-low transition-colors text-on-surface flex items-center gap-1.5 cursor-pointer"
                title="Instant interactive demo without credentials"
              >
                <Play className="w-3 h-3 text-tertiary-container fill-tertiary-container" />
                <span>Instant Demo</span>
              </button>

              <Link
                to={user ? '/dashboard' : '/auth?mode=signup'}
                className="bg-primary-container text-on-primary font-label-md text-label-md px-space-md py-space-sm rounded-lg hover:bg-primary transition-colors inline-flex items-center justify-center shadow-xs"
              >
                {user ? 'Open Studio' : 'Get Started'}
              </Link>
            </div>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="md:hidden p-2 rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors"
            aria-label="Toggle navigation"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Dropdown Nav */}
        {mobileNavOpen && (
          <div className="md:hidden border-b border-outline-variant/30 bg-surface px-4 py-4 space-y-3">
            <a
              href="#features-index"
              onClick={() => setMobileNavOpen(false)}
              className="block font-label-md text-primary py-1.5"
            >
              Features
            </a>
            <a
              href="#methodology"
              onClick={() => setMobileNavOpen(false)}
              className="block font-label-md text-on-surface-variant py-1.5"
            >
              Methodology
            </a>
            {user ? (
              <Link
                to="/dashboard"
                onClick={() => setMobileNavOpen(false)}
                className="block font-label-md text-primary font-semibold py-1.5"
              >
                Go to Workspace →
              </Link>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileNavOpen(false)}
                className="block font-label-md text-on-surface-variant py-1.5"
              >
                Sign in
              </Link>
            )}
            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  handleDemoLaunch();
                }}
                className="w-full text-center py-2.5 rounded-lg border border-outline-variant text-xs font-medium text-on-surface"
              >
                Launch Instant Demo
              </button>
              <Link
                to={user ? '/dashboard' : '/auth?mode=signup'}
                onClick={() => setMobileNavOpen(false)}
                className="w-full text-center py-2.5 rounded-lg bg-primary-container text-on-primary text-xs font-semibold"
              >
                {user ? 'Open Workspace' : 'Get Started Free'}
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="w-full pt-16 bg-surface flex-1">
        <div className="flex flex-col w-full">
          {/* Hero Section */}
          <section className="w-full max-w-7xl mx-auto px-margin-mobile lg:px-margin pt-12 pb-24 md:pt-16 md:pb-28">
            <div className="max-w-3xl mb-12 lg:mb-16">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-secondary-container/60 border border-secondary/20 mb-6 text-xs text-primary font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                <span>Editorial Career Intelligence Studio</span>
              </div>

              <h1 className="font-display-lg text-display-lg-mobile lg:text-display-lg text-primary tracking-tight mb-6 font-serif leading-tight">
                Your next career move starts with clarity.
              </h1>
              <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl leading-relaxed mb-8">
                Understand your skills, prepare for opportunities, and build a career plan that moves you forward.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to={user ? '/dashboard' : '/auth?mode=signup'}
                  className="inline-flex items-center justify-center bg-primary-container text-on-primary font-label-md text-label-md px-6 py-3 rounded-lg hover:bg-primary transition-colors shadow-sm"
                >
                  Build My Career Plan
                </Link>
                <a
                  href="#features-index"
                  className="inline-flex items-center justify-center bg-surface-container-lowest text-on-surface font-label-md text-label-md px-6 py-3 rounded-lg shadow-sm hover:bg-surface-container-low transition-colors border border-outline-variant/30"
                >
                  Explore Features
                </a>
              </div>
            </div>

            {/* Bespoke Career Progression Visual (Stitch Design Specification) */}
            <div className="w-full bg-surface-container-lowest rounded-xl shadow-sm p-6 sm:p-10 lg:p-12 overflow-x-auto border border-outline-variant/30">
              <div className="min-w-[760px]">
                <div className="flex items-center justify-between mb-8 pb-4 border-b border-outline-variant/20">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-primary-container" />
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold">
                      Diagnostic Protocol · v2.4
                    </span>
                  </div>

                  {/* Interactive Track Switcher */}
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-label-sm text-label-sm text-on-surface-variant font-medium">
                      Trajectory:
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveStepTrack('technical')}
                      className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer ${
                        activeStepTrack === 'technical'
                          ? 'bg-secondary-container text-primary font-semibold'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      Technical
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveStepTrack('product')}
                      className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer ${
                        activeStepTrack === 'product'
                          ? 'bg-secondary-container text-primary font-semibold'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      AI Platform
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveStepTrack('ai')}
                      className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer ${
                        activeStepTrack === 'ai'
                          ? 'bg-secondary-container text-primary font-semibold'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      Engineering VP
                    </button>
                  </div>
                </div>

                {/* Stepped Flow */}
                <div className="relative grid grid-cols-4 gap-6 items-start">
                  {/* Step 1 */}
                  <div className="relative flex flex-col pt-4">
                    <div className="flex items-center gap-3 mb-3">
                      <span className="w-3 h-3 rounded-full bg-secondary-container" />
                      <span className="font-label-sm text-label-sm uppercase tracking-widest text-secondary font-semibold">
                        Step 01
                      </span>
                    </div>
                    <h2 className="font-headline-sm text-headline-sm text-primary mb-2 font-serif">
                      Current Skills
                    </h2>
                    <div className="p-3 bg-surface-container-low rounded-lg mt-1 border border-outline-variant/20">
                      <div className="font-label-sm text-label-sm text-on-surface-variant font-medium mb-1">
                        Baseline Audit
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface leading-snug">
                        {currentTrackData.step1}
                      </p>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="relative flex flex-col pt-4">
                    <div className="flex items-center gap-3 mb-3">
                      <span className="w-3 h-3 rounded-full bg-secondary-container" />
                      <span className="font-label-sm text-label-sm uppercase tracking-widest text-secondary font-semibold">
                        Step 02
                      </span>
                    </div>
                    <h2 className="font-headline-sm text-headline-sm text-primary mb-2 font-serif">
                      Skill Gaps
                    </h2>
                    <div className="p-3 bg-surface-container-low rounded-lg mt-1 border border-outline-variant/20">
                      <div className="font-label-sm text-label-sm text-on-surface-variant font-medium mb-1">
                        Identified
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface leading-snug">
                        {currentTrackData.step2}
                      </p>
                    </div>
                  </div>

                  {/* Step 3 (Active Focus) */}
                  <div className="relative flex flex-col pt-4 bg-surface-container-low/70 rounded-xl p-3 -mt-3 border border-tertiary-container/20">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="w-2.5 h-2.5 bg-on-tertiary-container rounded-none rotate-45" />
                      <span className="font-label-sm text-label-sm uppercase tracking-widest text-on-tertiary-container font-semibold">
                        Step 03 · Active Focus
                      </span>
                    </div>
                    <h2 className="font-headline-sm text-headline-sm text-primary mb-2 font-serif">
                      Practice &amp; Projects
                    </h2>
                    <div className="p-3 bg-surface-container-lowest rounded-lg shadow-sm border border-outline-variant/30">
                      <div className="font-label-sm text-label-sm text-on-tertiary-container font-semibold mb-1">
                        Active Milestone
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface font-medium leading-snug">
                        {currentTrackData.step3}
                      </p>
                    </div>
                  </div>

                  {/* Step 4 */}
                  <div className="relative flex flex-col pt-4">
                    <div className="flex items-center gap-3 mb-3">
                      <span className="w-3 h-3 rounded-full bg-secondary-container" />
                      <span className="font-label-sm text-label-sm uppercase tracking-widest text-secondary font-semibold">
                        Step 04
                      </span>
                    </div>
                    <h2 className="font-headline-sm text-headline-sm text-primary mb-2 font-serif">
                      Target Role
                    </h2>
                    <div className="p-3 bg-surface-container-low rounded-lg mt-1 border border-outline-variant/20">
                      <div className="font-label-sm text-label-sm text-primary-container font-medium mb-1">
                        Target Benchmark
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface font-semibold leading-snug">
                        {currentTrackData.step4}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Features Section (Stitch Design Specification) */}
          <section className="w-full bg-surface-container-low py-20 lg:py-28 border-y border-outline-variant/30" id="features-index">
            <div className="max-w-7xl mx-auto px-margin-mobile lg:px-margin">
              <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
                <div>
                  <span className="font-label-sm text-label-sm uppercase tracking-widest text-secondary font-semibold block mb-2">
                    Functional Modules
                  </span>
                  <h2 className="font-headline-lg text-headline-lg-mobile lg:text-headline-lg text-primary tracking-tight font-serif">
                    Structured instrumentation for every phase.
                  </h2>
                </div>
                <p className="font-body-md text-body-md text-on-surface-variant max-w-md">
                  Five purpose-built tools engineered to deconstruct ambiguity and systematically validate your qualification graph.
                </p>
              </div>

              {/* Varied Editorial Rhythm (5 Items) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* 1. Job Matcher (Lead Feature: 7 cols) */}
                <div className="lg:col-span-7 bg-surface-container-lowest p-8 lg:p-10 rounded-xl shadow-sm flex flex-col justify-between border border-outline-variant/30 hover:border-primary/40 transition-colors">
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary-container mb-6">
                      <Crosshair className="w-5 h-5 text-primary-container" />
                    </div>
                    <h3 className="font-headline-md text-headline-md text-primary mb-3 font-serif">
                      Job Matcher
                    </h3>
                    <p className="font-body-md text-body-md text-on-surface-variant max-w-lg mb-8 leading-relaxed">
                      Compare your skill graph against real market requirements to uncover exact alignment and gaps.
                    </p>
                  </div>
                  <div>
                    <Link
                      to="/jobs"
                      className="inline-flex items-center gap-1.5 font-label-md text-label-md text-primary font-semibold hover:text-primary-container transition-colors group"
                    >
                      <span>Explore Job Matcher</span>
                      <span className="transition-transform group-hover:translate-x-1">→</span>
                    </Link>
                  </div>
                </div>

                {/* 2. Interview Simulator (5 cols) */}
                <div className="lg:col-span-5 bg-surface-container-lowest p-8 lg:p-10 rounded-xl shadow-sm flex flex-col justify-between border border-outline-variant/30 hover:border-primary/40 transition-colors">
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary-container mb-6">
                      <Mic className="w-5 h-5 text-primary-container" />
                    </div>
                    <h3 className="font-headline-md text-headline-md text-primary mb-3 font-serif">
                      Interview Simulator
                    </h3>
                    <p className="font-body-md text-body-md text-on-surface-variant mb-8 leading-relaxed">
                      Practice high-stakes scenarios with dynamic questions tailored to target roles.
                    </p>
                  </div>
                  <div>
                    <Link
                      to="/interview"
                      className="inline-flex items-center gap-1.5 font-label-md text-label-md text-primary font-semibold hover:text-primary-container transition-colors group"
                    >
                      <span>Explore Interview Simulator</span>
                      <span className="transition-transform group-hover:translate-x-1">→</span>
                    </Link>
                  </div>
                </div>

                {/* 3. Resume Analyzer (4 cols) */}
                <div className="lg:col-span-4 bg-surface-container-lowest p-8 rounded-xl shadow-sm flex flex-col justify-between border border-outline-variant/30 hover:border-primary/40 transition-colors">
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary-container mb-6">
                      <FileText className="w-5 h-5 text-primary-container" />
                    </div>
                    <h3 className="font-headline-sm text-headline-sm text-primary mb-3 font-serif">
                      Resume Analyzer
                    </h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mb-8 leading-relaxed">
                      Audit your resume for impact, clarity, and structural deficiencies with actionable guidance.
                    </p>
                  </div>
                  <div>
                    <Link
                      to="/resume"
                      className="inline-flex items-center gap-1.5 font-label-md text-label-md text-primary font-semibold hover:text-primary-container transition-colors group"
                    >
                      <span>Explore Resume Analyzer</span>
                      <span className="transition-transform group-hover:translate-x-1">→</span>
                    </Link>
                  </div>
                </div>

                {/* 4. Portfolio Builder (4 cols) */}
                <div className="lg:col-span-4 bg-surface-container-lowest p-8 rounded-xl shadow-sm flex flex-col justify-between border border-outline-variant/30 hover:border-primary/40 transition-colors">
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary-container mb-6">
                      <Globe className="w-5 h-5 text-primary-container" />
                    </div>
                    <h3 className="font-headline-sm text-headline-sm text-primary mb-3 font-serif">
                      Portfolio Builder
                    </h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mb-8 leading-relaxed">
                      Structure and present case studies that highlight leadership and measurable outcomes.
                    </p>
                  </div>
                  <div>
                    <Link
                      to="/portfolio"
                      className="inline-flex items-center gap-1.5 font-label-md text-label-md text-primary font-semibold hover:text-primary-container transition-colors group"
                    >
                      <span>Explore Portfolio Builder</span>
                      <span className="transition-transform group-hover:translate-x-1">→</span>
                    </Link>
                  </div>
                </div>

                {/* 5. Career Roadmap (4 cols) */}
                <div className="lg:col-span-4 bg-surface-container-lowest p-8 rounded-xl shadow-sm flex flex-col justify-between border border-outline-variant/30 hover:border-primary/40 transition-colors">
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary-container mb-6">
                      <Compass className="w-5 h-5 text-primary-container" />
                    </div>
                    <h3 className="font-headline-sm text-headline-sm text-primary mb-3 font-serif">
                      Career Roadmap
                    </h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mb-8 leading-relaxed">
                      A clear sequential timeline of milestones to guide your progression to your next level.
                    </p>
                  </div>
                  <div>
                    <Link
                      to="/roadmap"
                      className="inline-flex items-center gap-1.5 font-label-md text-label-md text-primary font-semibold hover:text-primary-container transition-colors group"
                    >
                      <span>Explore Career Roadmap</span>
                      <span className="transition-transform group-hover:translate-x-1">→</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* How It Works Section (Stitch Design Specification) */}
          <section className="w-full bg-surface py-20 lg:py-28" id="methodology">
            <div className="max-w-7xl mx-auto px-margin-mobile lg:px-margin">
              <div className="max-w-2xl mb-16">
                <span className="font-label-sm text-label-sm uppercase tracking-widest text-secondary font-semibold block mb-2">
                  Process
                </span>
                <h2 className="font-headline-lg text-headline-lg-mobile lg:text-headline-lg text-primary tracking-tight font-serif">
                  How it works.
                </h2>
              </div>

              {/* Exactly three steps in a clean horizontal progression */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
                <div className="flex flex-col bg-surface-container-lowest p-8 rounded-xl shadow-sm border border-outline-variant/30">
                  <div className="font-label-sm text-label-sm text-secondary font-semibold tracking-widest mb-6">
                    01 / AUDIT
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-primary mb-3 font-serif">
                    Understand your skills
                  </h3>
                  <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                    Audit your current strengths and benchmark where your baseline stands today.
                  </p>
                </div>

                <div className="flex flex-col bg-surface-container-lowest p-8 rounded-xl shadow-sm border border-outline-variant/30">
                  <div className="font-label-sm text-label-sm text-secondary font-semibold tracking-widest mb-6">
                    02 / PREPARE
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-primary mb-3 font-serif">
                    Prepare for opportunities
                  </h3>
                  <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                    Address skill gaps with targeted interview practice and tailored documents.
                  </p>
                </div>

                <div className="flex flex-col bg-surface-container-lowest p-8 rounded-xl shadow-sm border border-outline-variant/30">
                  <div className="font-label-sm text-label-sm text-secondary font-semibold tracking-widest mb-6">
                    03 / ADVANCE
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-primary mb-3 font-serif">
                    Track your progress
                  </h3>
                  <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                    Advance through deliberate milestones toward your verified target role.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Footer (Stitch Specification) */}
      <footer className="w-full bg-surface-container-low border-t border-outline-variant/30 py-space-xl">
        <div className="max-w-7xl mx-auto px-margin-mobile lg:px-margin flex flex-col md:flex-row items-center justify-between gap-space-lg">
          <div className="flex items-center gap-1.5">
            <span className="font-headline-sm text-headline-sm text-primary tracking-tight font-serif">
              CareerBoost AI
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-primary-container mt-1.5" />
          </div>

          <nav className="flex flex-wrap items-center justify-center gap-space-lg">
            <a
              href="#features-index"
              className="font-label-md transition-colors text-primary font-medium hover:underline"
            >
              Features
            </a>
            <a
              href="#methodology"
              className="font-label-md transition-colors text-on-surface-variant hover:text-on-surface"
            >
              Methodology
            </a>
            <Link
              to="/settings"
              className="font-label-md transition-colors text-on-surface-variant hover:text-on-surface"
            >
              Privacy &amp; Security
            </Link>
            <a
              href="mailto:contact@careerboost.ai"
              className="font-label-md transition-colors text-on-surface-variant hover:text-on-surface"
            >
              Contact
            </a>
          </nav>

          <div className="font-body-sm text-body-sm text-on-surface-variant">
            © 2026 CareerBoost AI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
