import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Mic,
  Compass,
  Globe,
  ArrowRight,
  TrendingUp,
  ExternalLink
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface RoleTrack {
  id: string;
  name: string;
  badge: string;
  salary: string;
  demand: string;
  matchScore: number;
  readinessTime: string;
  verifiedSkills: string[];
  missingSkills: string[];
  stages: {
    atsScore: number;
    atsFinding: string;
    interviewScore: number;
    interviewFocus: string;
    roadmapPhase: string;
    portfolioSlug: string;
  };
}

const TRACKS: RoleTrack[] = [
  {
    id: 'fullstack',
    name: 'Full Stack Architect',
    badge: 'Senior Engineering',
    salary: '$150k – $190k',
    demand: '4.8k active listings',
    matchScore: 84,
    readinessTime: '14 days estimated',
    verifiedSkills: ['React 19', 'TypeScript', 'Node.js', 'PostgreSQL', 'REST APIs'],
    missingSkills: ['Redis Caching', 'System Design', 'Kafka Pipelines'],
    stages: {
      atsScore: 91,
      atsFinding: 'Strong technical density • Added quantified query optimization bullet points',
      interviewScore: 88,
      interviewFocus: 'Distributed concurrency, optimistic UI sync, and STAR answer structure',
      roadmapPhase: 'Phase 3: High-Throughput Event Streaming',
      portfolioSlug: 'alex-developer'
    }
  },
  {
    id: 'ai-eng',
    name: 'AI Product Engineer',
    badge: 'High Growth',
    salary: '$165k – $215k',
    demand: '6.2k active listings',
    matchScore: 76,
    readinessTime: '21 days estimated',
    verifiedSkills: ['Python', 'LangChain', 'TypeScript', 'Vector DBs', 'FastAPI'],
    missingSkills: ['Evaluation Harnesses', 'Fine-Tuning', 'Latency Guardrails'],
    stages: {
      atsScore: 85,
      atsFinding: 'High relevancy on RAG architecture • Add quantifiable token cost reductions',
      interviewScore: 82,
      interviewFocus: 'Chunking strategies, hybrid search semantics, and hallucination bounds',
      roadmapPhase: 'Phase 2: Production LLM Evaluation & Tracing',
      portfolioSlug: 'alex-developer'
    }
  },
  {
    id: 'backend',
    name: 'Distributed Systems Lead',
    badge: 'Core Infrastructure',
    salary: '$170k – $220k',
    demand: '3.9k active listings',
    matchScore: 89,
    readinessTime: '10 days estimated',
    verifiedSkills: ['Go', 'Docker', 'Kubernetes', 'PostgreSQL', 'gRPC'],
    missingSkills: ['Distributed Tracing', 'Raft Consensus'],
    stages: {
      atsScore: 94,
      atsFinding: 'Exceptional system architecture verbs and quantified latency outcomes',
      interviewScore: 90,
      interviewFocus: 'Partition tolerance, write-ahead logs, and leader election tradeoffs',
      roadmapPhase: 'Phase 3: Consensus Protocols & Failure Domains',
      portfolioSlug: 'alex-developer'
    }
  }
];

export default function HeroTrajectoryVisual() {
  const [activeTrack, setActiveTrack] = useState<string>('fullstack');
  const [activeStep, setActiveStep] = useState<'audit' | 'interview' | 'roadmap' | 'portfolio'>('audit');

  const currentTrack = TRACKS.find((t) => t.id === activeTrack) || TRACKS[0];

  return (
    <div className="w-full bg-card rounded-lg border border-border shadow-xs overflow-hidden">
      {/* Top Track Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 border-b border-border bg-muted/20">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-accent" />
          <span className="font-sans text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
            Market Benchmark Monitor
          </span>
        </div>

        {/* Track selector chips */}
        <div className="flex items-center gap-1.5 p-1 rounded bg-muted/60 border border-border">
          {TRACKS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTrack(t.id)}
              className={`px-3 py-1 rounded text-xs transition-colors font-medium cursor-pointer ${
                activeTrack === t.id
                  ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                  : 'text-muted-foreground hover:text-foreground hover:bg-card/50'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      {/* Target Metric Header */}
      <div className="p-5 border-b border-border bg-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="badge-sage px-2 py-0.5">
                {currentTrack.badge}
              </span>
              <span className="text-xs text-muted-foreground">
                {currentTrack.demand}
              </span>
            </div>
            <h3 className="font-serif text-2xl text-foreground font-normal">
              {currentTrack.name}
            </h3>
          </div>

          <div className="flex items-center gap-5 text-right">
            <div>
              <div className="text-[11px] text-muted-foreground uppercase tracking-wider font-semibold">Compensation Band</div>
              <div className="text-base font-semibold text-foreground font-sans">
                {currentTrack.salary}
              </div>
            </div>
            <div className="pl-5 border-l border-border">
              <div className="text-[11px] text-muted-foreground uppercase tracking-wider font-semibold">Match Score</div>
              <div className="text-xl font-bold font-sans text-primary flex items-center justify-end gap-1">
                <TrendingUp className="w-4 h-4 text-accent" />
                {currentTrack.matchScore}%
              </div>
            </div>
          </div>
        </div>

        {/* Verified Skills vs. Gap Breakdown */}
        <div className="pt-3 border-t border-border grid sm:grid-cols-2 gap-4 text-xs">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
              Verified Competencies ({currentTrack.verifiedSkills.length})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {currentTrack.verifiedSkills.map((s) => (
                <span
                  key={s}
                  className="px-2 py-0.5 rounded bg-secondary/80 text-primary text-[11px] font-medium border border-primary/10"
                >
                  ✓ {s}
                </span>
              ))}
            </div>
          </div>

          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-accent block mb-1.5">
              Targeted Skill Gaps ({currentTrack.missingSkills.length})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {currentTrack.missingSkills.map((s) => (
                <span
                  key={s}
                  className="px-2 py-0.5 rounded bg-accent/10 text-accent text-[11px] font-medium border border-accent/20"
                >
                  • {s}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4-Step Interactive Progression Pipeline */}
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between text-xs">
          <span className="uppercase tracking-wider font-semibold text-muted-foreground text-[11px]">
            Diagnostic Pipeline Breakdown
          </span>
          <span className="text-xs text-primary font-medium">
            Select stage to inspect evidence
          </span>
        </div>

        {/* 4 Clickable Step Nodes */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { id: 'audit' as const, label: '1. Resume ATS', icon: FileText, score: `${currentTrack.stages.atsScore}%` },
            { id: 'interview' as const, label: '2. Mock STAR', icon: Mic, score: `${currentTrack.stages.interviewScore}%` },
            { id: 'roadmap' as const, label: '3. Roadmap', icon: Compass, score: 'Active' },
            { id: 'portfolio' as const, label: '4. Portfolio', icon: Globe, score: 'Live' }
          ].map((step) => {
            const Icon = step.icon;
            const isCurrent = activeStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStep(step.id)}
                className={`p-3 rounded border text-left transition-all cursor-pointer ${
                  isCurrent
                    ? 'border-primary bg-secondary/40'
                    : 'border-border bg-card hover:bg-muted/30'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Icon className={`w-3.5 h-3.5 ${isCurrent ? 'text-primary' : 'text-muted-foreground'}`} />
                  <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded ${
                    isCurrent ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                  }`}>
                    {step.score}
                  </span>
                </div>
                <div className="text-xs font-semibold text-foreground truncate">{step.label}</div>
              </button>
            );
          })}
        </div>

        {/* Active Stage Deep Dive Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeStep}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="p-4 rounded border border-border bg-muted/20 space-y-2 text-xs"
          >
            {activeStep === 'audit' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">ATS Parsing Diagnostic</span>
                  <span className="text-[11px] text-primary font-semibold">91% Match Index</span>
                </div>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  {currentTrack.stages.atsFinding}
                </p>
                <Link
                  to="/resume"
                  className="inline-flex items-center gap-1 text-primary font-semibold hover:underline pt-1"
                >
                  Inspect Resume Analyzer <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            )}

            {activeStep === 'interview' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">STAR Behavioral & Technical Rubric</span>
                  <span className="text-[11px] text-primary font-semibold">Score: 88/100</span>
                </div>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  {currentTrack.stages.interviewFocus}
                </p>
                <Link
                  to="/interview"
                  className="inline-flex items-center gap-1 text-primary font-semibold hover:underline pt-1"
                >
                  Start Simulator Session <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            )}

            {activeStep === 'roadmap' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">Active Milestone Track</span>
                  <span className="badge-sage px-2 py-0.5">Phase 3 of 3</span>
                </div>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  Focusing on {currentTrack.stages.roadmapPhase} with verified references from official documentation.
                </p>
                <Link
                  to="/roadmap"
                  className="inline-flex items-center gap-1 text-primary font-semibold hover:underline pt-1"
                >
                  Open Career Roadmap <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            )}

            {activeStep === 'portfolio' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">Public Engineering Dossier</span>
                  <span className="text-[11px] text-muted-foreground font-mono">/p/{currentTrack.stages.portfolioSlug}</span>
                </div>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  Generates an executive web dossier presenting experience, verified projects, and measurable technical impact.
                </p>
                <Link
                  to="/portfolio"
                  className="inline-flex items-center gap-1 text-primary font-semibold hover:underline pt-1"
                >
                  Edit Portfolio Dossier <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
