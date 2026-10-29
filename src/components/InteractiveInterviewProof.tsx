import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  Clock,
  Play,
  Pause,
  Award,
  ArrowRight,
  Bot
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function InteractiveInterviewProof() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState<'rubric' | 'evaluation'>('evaluation');

  return (
    <div className="w-full rounded-md border border-[#E5E3DC] bg-white p-6 sm:p-8 space-y-6 shadow-xs">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E3DC] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#173D35]" />
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#6B726C]">
              MOCK SIMULATOR // EVALUATION ENGINE
            </span>
          </div>
          <h3 className="text-xl sm:text-2xl font-serif text-[#20231F] mt-1">
            Real-Time STAR Evaluation
          </h3>
          <p className="text-xs sm:text-sm text-[#6B726C] mt-0.5">
            Pressure-test technical and behavioral answers against strict engineering rubrics.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-sm bg-[#DCE7D9] text-[#173D35] font-mono text-xs font-semibold border border-[#173D35]/15">
            Senior Frontend / Full Stack
          </span>
          <span className="px-2.5 py-1 rounded-sm bg-[#F7F5F0] text-[#6B726C] font-mono text-xs font-medium border border-[#E5E3DC]">
            180s Time Limit
          </span>
        </div>
      </div>

      {/* Simulated Question Card */}
      <div className="p-5 rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] space-y-3">
        <div className="flex items-center justify-between text-xs font-mono text-[#6B726C]">
          <span className="flex items-center gap-1.5 font-bold text-[#173D35]">
            <Mic className="w-3.5 h-3.5" /> QUESTION 02 OF 05
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Target response: 120s – 180s
          </span>
        </div>

        <h4 className="text-base sm:text-lg font-serif text-[#20231F]">
          "How do you architect an offline-first state synchronization engine for a collaborative web application?"
        </h4>

        {/* Audio waveform simulation */}
        <div className="p-3 rounded-sm bg-white border border-[#E5E3DC] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-2 rounded-sm bg-[#173D35] text-white hover:bg-[#0F2923] transition-colors shrink-0"
            title={isPlaying ? 'Pause sample' : 'Play sample response audio'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          </button>

          <div className="flex items-center gap-1 flex-1 h-6">
            {[40, 65, 30, 80, 50, 95, 70, 45, 85, 60, 90, 75, 40, 70, 55, 85, 90, 60, 45, 75, 50, 30].map(
              (h, i) => (
                <div
                  key={i}
                  className={`flex-1 rounded-full transition-all duration-300 ${
                    isPlaying ? 'bg-[#173D35] animate-pulse' : 'bg-[#E5E3DC]'
                  }`}
                  style={{ height: `${h}%` }}
                />
              )
            )}
          </div>

          <span className="font-mono text-[11px] text-[#6B726C] shrink-0">
            {isPlaying ? '01:42 / 02:30' : 'Sample: 02:30'}
          </span>
        </div>
      </div>

      {/* Evaluation Feedback Tabs */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex rounded-sm bg-[#F7F5F0] p-1 border border-[#E5E3DC] text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('evaluation')}
              className={`px-3 py-1.5 rounded-sm transition-all ${
                activeTab === 'evaluation'
                  ? 'bg-white text-[#173D35] border border-[#E5E3DC] font-semibold shadow-xs'
                  : 'text-[#6B726C] hover:text-[#20231F]'
              }`}
            >
              Evaluator Feedback (Score: 88%)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('rubric')}
              className={`px-3 py-1.5 rounded-sm transition-all ${
                activeTab === 'rubric'
                  ? 'bg-white text-[#173D35] border border-[#E5E3DC] font-semibold shadow-xs'
                  : 'text-[#6B726C] hover:text-[#20231F]'
              }`}
            >
              STAR Framework Breakdown
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-[#173D35] font-mono text-xs font-semibold">
            <Award className="w-4 h-4 text-[#C96F50]" /> Ready for Staff Screen
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'evaluation' ? (
            <motion.div
              key="eval"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="p-4 sm:p-5 rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] space-y-4 text-xs"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-sm bg-[#173D35] text-white shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <span className="font-semibold text-[#20231F] block text-sm">
                    Evaluator Diagnosis
                  </span>
                  <p className="text-[#6B726C] leading-relaxed">
                    "Candidate immediately classified conflict resolution algorithms (CRDTs vs OT), explained local IndexedDB caching with optimistic UI state, and described a background WebSocket synchronization pipeline with exponential backoff. Strong engineering maturity."
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#E5E3DC] text-center font-mono">
                <div className="p-2.5 rounded-sm bg-white border border-[#E5E3DC]">
                  <span className="text-[10px] text-[#6B726C] block uppercase tracking-wider">Technical Depth</span>
                  <span className="text-sm font-bold text-[#173D35]">92%</span>
                </div>
                <div className="p-2.5 rounded-sm bg-white border border-[#E5E3DC]">
                  <span className="text-[10px] text-[#6B726C] block uppercase tracking-wider">STAR Structure</span>
                  <span className="text-sm font-bold text-[#173D35]">88%</span>
                </div>
                <div className="p-2.5 rounded-sm bg-white border border-[#E5E3DC]">
                  <span className="text-[10px] text-[#6B726C] block uppercase tracking-wider">Conciseness</span>
                  <span className="text-sm font-bold text-[#173D35]">85%</span>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="rubric"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="grid sm:grid-cols-4 gap-2 text-xs"
            >
              {[
                { phase: 'SITUATION', text: 'Multi-user collaborative editor required seamless work during flight disconnects.' },
                { phase: 'TASK', text: 'Architect local state persistence without data divergence or silent overwrite.' },
                { phase: 'ACTION', text: 'Used Yjs CRDTs with IndexedDB provider and queue-based delta reconciliation.' },
                { phase: 'RESULT', text: '0 data loss recorded across 5,000 test disconnects; under 50ms local latency.' }
              ].map((item) => (
                <div key={item.phase} className="p-3 rounded-sm border border-[#E5E3DC] bg-white space-y-1">
                  <span className="font-mono text-[10px] font-bold text-[#173D35] block">
                    {item.phase}
                  </span>
                  <p className="text-[11px] text-[#6B726C] leading-relaxed">
                    {item.text}
                  </p>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs border-t border-[#E5E3DC]">
        <span className="text-[#6B726C] font-mono">
          Timed behavioral, technical architecture, and system design rounds.
        </span>
        <Link
          to="/interview"
          className="inline-flex items-center gap-1.5 text-[#173D35] font-semibold hover:underline"
        >
          Practice Realistic Rounds <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
