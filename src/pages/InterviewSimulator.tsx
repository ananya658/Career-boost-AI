import { useEffect, useState, useMemo } from 'react';
import {
  Send,
  Clock,
  RotateCcw,
  Play,
  Pause,
  Award,
  History,
  Sparkles,
  ChevronRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { getQuestionsForRole, shuffleArray, type InterviewSession } from '../lib/questionsData';
import {
  evaluateAnswer,
  calculateOverallScore,
  generateInterviewSummary,
  type EvaluationResult
} from '../lib/interviewEvaluation';
import {
  saveInterviewRecord,
  getSavedInterviews,
  subscribeToUserChanges,
  logUserActivity,
  type InterviewRecord
} from '../lib/database';

type InterviewPhase = 'setup' | 'interviewing' | 'completed' | 'history';

interface ExtendedEvaluationResult extends EvaluationResult {
  isAiGenerated?: boolean;
  provider?: string;
  fallbackReason?: string;
}

const SAMPLE_ANSWERS: Record<string, string> = {
  JavaScript:
    'In modern JavaScript, const should be used by default for immutable bindings, and let when values must change within block scope. Avoid var due to function scoping and hoisting pitfalls. For instance, in loop closures, let guarantees block-level state per iteration.',
  React:
    'Functional React components re-render whenever state or parent props change. React invokes the component function, produces a new Virtual DOM tree, diffs it against previous fiber nodes, and commits minimal DOM mutations. To avoid wasted re-renders, use React.memo, useCallback for stable function references, and keep state localized.',
  Architecture:
    'When structuring growing frontend applications, follow feature-sliced architecture or modular domain grouping. Shared primitives live in a headless design system package, while business logic resides in custom hooks. Components stay dumb and presentational where possible.',
  Performance:
    'Core Web Vitals prioritize LCP, INP, and CLS. I optimize LCP through preloading hero images, server-side streaming or SSG, and critical CSS inlining. INP improves by keeping JavaScript main-thread execution under 50ms with web workers or deferred task scheduling.',
  Security:
    'Secure SPA authentication relies on short-lived JWT access tokens stored in memory, combined with httpOnly, SameSite=Strict refresh cookies to defend against XSS. Avoid localStorage for sensitive tokens to prevent script exfiltration.',
  'System Design':
    'For high-concurrency systems, implement a decoupled asynchronous architecture: an API gateway with rate limiting, an in-memory Redis cluster for session caching and read replicas, Kafka for persistent event streaming, and horizontal worker auto-scaling behind load balancers.',
  Behavioral:
    'Using the STAR framework: Situation: A critical production migration deadline was delayed by 3 weeks due to third-party API deprecations. Task: I was responsible for delivering the data pipeline without impacting users. Action: I organized daily unblocking syncs, prioritized MVP endpoints, and created a dual-write adapter. Result: We shipped on schedule with zero customer downtime.',
};

export default function InterviewSimulator() {
  const { user, token } = useAuth();

  const [phase, setPhase] = useState<InterviewPhase>('setup');
  const [role, setRole] = useState('Full Stack Developer');
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [category, setCategory] = useState<'All-Around' | 'Technical' | 'Architecture' | 'Behavioral'>('All-Around');
  const [questionCount, setQuestionCount] = useState(3);

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [timeLeft, setTimeLeft] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [currentEvaluation, setCurrentEvaluation] = useState<ExtendedEvaluationResult | null>(null);
  const [evaluating, setEvaluating] = useState(false);

  // Past interview history state
  const [pastInterviews, setPastInterviews] = useState<InterviewRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [expandedInterviewId, setExpandedInterviewId] = useState<string | null>(null);

  const roles = [
    'Full Stack Developer',
    'Frontend Developer',
    'Backend Developer',
    'DevOps Engineer',
    'Data Analyst'
  ];

  useEffect(() => {
    let isMounted = true;

    if (user) {
      if (phase === 'history') {
        Promise.resolve().then(() => {
          if (isMounted) setLoadingHistory(true);
        });
        void getSavedInterviews(user.id)
          .then((items) => {
            if (isMounted) setPastInterviews(items);
          })
          .finally(() => {
            if (isMounted) setLoadingHistory(false);
          });
      }

      const unsubscribe = subscribeToUserChanges('interviews', user.id, () => {
        void getSavedInterviews(user.id).then((items) => {
          if (isMounted) setPastInterviews(items);
        });
      });

      return () => {
        isMounted = false;
        unsubscribe();
      };
    }
  }, [user, phase]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    if (isTimerRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isTimerRunning, timeLeft]);

  const startInterview = () => {
    let availableQuestions = getQuestionsForRole(role, difficulty);

    if (category !== 'All-Around') {
      const filtered = availableQuestions.filter((q) =>
        q.category.toLowerCase().includes(category.toLowerCase())
      );
      if (filtered.length >= 2) availableQuestions = filtered;
    }

    const questions = shuffleArray(availableQuestions).slice(0, questionCount);

    const newSession: InterviewSession = {
      id: crypto.randomUUID(),
      role,
      difficulty,
      questions,
      answers: new Array(questions.length).fill(''),
      scores: new Array(questions.length).fill(0),
      feedbacks: new Array(questions.length).fill(''),
      suggestions: new Array(questions.length).fill([]),
      startTime: Date.now(),
      currentQuestionIndex: 0,
      isCompleted: false,
      totalScore: 0,
    };

    setSession(newSession);
    setPhase('interviewing');
    setTimeLeft(questions[0]?.timeLimit ?? 120);
    setIsTimerRunning(true);
    setCurrentAnswer('');
    setShowFeedback(false);
    setCurrentEvaluation(null);
  };

  const submitAnswer = async () => {
    if (!session || !currentAnswer.trim()) return;

    setEvaluating(true);
    const currentQuestion = session.questions[session.currentQuestionIndex];

    let evaluation: ExtendedEvaluationResult = evaluateAnswer(currentAnswer, currentQuestion);

    try {
      const res = await fetch('/api/ai-evaluate-interview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          role: session.role,
          difficulty: session.difficulty,
          question: currentQuestion.text,
          answer: currentAnswer,
        }),
      });

      if (res.ok) {
        const aiData = (await res.json()) as ExtendedEvaluationResult;
        if (aiData && typeof aiData.score === 'number') {
          evaluation = {
            score: aiData.score,
            feedback: aiData.feedback || evaluation.feedback,
            suggestions: aiData.suggestions?.length ? aiData.suggestions : evaluation.suggestions,
            confidence: aiData.confidence || evaluation.confidence,
            strengths: aiData.strengths?.length ? aiData.strengths : evaluation.strengths,
            weaknesses: aiData.weaknesses?.length ? aiData.weaknesses : evaluation.weaknesses,
            isAiGenerated: aiData.isAiGenerated,
            provider: aiData.provider,
            fallbackReason: aiData.fallbackReason,
          };
        }
      }
    } catch {
      // Fallback to rules engine
    }

    const updatedSession: InterviewSession = {
      ...session,
      answers: [...session.answers],
      scores: [...session.scores],
      feedbacks: [...session.feedbacks],
      suggestions: [...session.suggestions],
    };

    updatedSession.answers[session.currentQuestionIndex] = currentAnswer;
    updatedSession.scores[session.currentQuestionIndex] = evaluation.score;
    updatedSession.feedbacks[session.currentQuestionIndex] = evaluation.feedback;
    updatedSession.suggestions[session.currentQuestionIndex] = evaluation.suggestions;

    setCurrentEvaluation(evaluation);
    setShowFeedback(true);
    setIsTimerRunning(false);
    setSession(updatedSession);
    setEvaluating(false);
  };

  const nextQuestion = async () => {
    if (!session) return;

    const nextIndex = session.currentQuestionIndex + 1;
    const updatedSession = { ...session };

    if (nextIndex >= session.questions.length) {
      const { averageScore } = calculateOverallScore(session.scores);
      updatedSession.isCompleted = true;
      updatedSession.totalScore = averageScore;
      setSession(updatedSession);
      setPhase('completed');

      if (user) {
        const fullSummary = generateInterviewSummary({
          role: session.role,
          difficulty: session.difficulty,
          questions: session.questions,
          scores: session.scores,
          feedbacks: session.feedbacks,
        });

        const record = await saveInterviewRecord(user.id, {
          id: session.id,
          role: session.role,
          difficulty: session.difficulty,
          category,
          score: averageScore,
          questions: session.questions,
          answers: session.answers,
          feedbacks: session.feedbacks,
          suggestions: session.suggestions,
          summary: fullSummary,
        });

        setPastInterviews((prev) => [record, ...prev.filter((p) => p.id !== record.id)]);
        await logUserActivity(
          user.id,
          'interview_completed',
          `Finished ${session.role} mock interview with ${averageScore}% score`
        );
      }
      return;
    }

    updatedSession.currentQuestionIndex = nextIndex;
    setSession(updatedSession);
    setCurrentAnswer('');
    setShowFeedback(false);
    setCurrentEvaluation(null);
    setTimeLeft(session.questions[nextIndex].timeLimit);
    setIsTimerRunning(true);
  };

  const restartInterview = () => {
    setPhase('setup');
    setSession(null);
    setCurrentAnswer('');
    setTimeLeft(0);
    setIsTimerRunning(false);
    setShowFeedback(false);
    setCurrentEvaluation(null);
  };

  const currentSampleAnswer = useMemo(() => {
    if (!session) return SAMPLE_ANSWERS.React;
    const cat = session.questions[session.currentQuestionIndex]?.category || 'React';
    return (
      SAMPLE_ANSWERS[cat] ||
      SAMPLE_ANSWERS[role.split(' ')[0]] ||
      'Structure the answer using Situation, Task, Action, and Result (STAR). Address edge cases, trade-offs, and measurable outcomes.'
    );
  }, [session, role]);

  return (
    <div className="space-y-6 pb-12 max-w-5xl mx-auto selection:bg-secondary-container selection:text-primary font-body-md">
      {/* Top Header & Navigation (Stitch Specification) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-primary-container" />
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold">
              Live Evaluation Environment
            </span>
          </div>
          <h1 className="font-headline-lg text-2xl sm:text-3xl font-serif text-primary tracking-tight">
            Interview Simulator
          </h1>
          <p className="font-body-sm text-xs sm:text-sm text-on-surface-variant mt-0.5">
            Practice high-stakes scenarios with dynamic questions tailored to target roles.
          </p>
        </div>

        <div className="flex rounded-lg bg-surface-container p-1 border border-outline-variant/30 text-xs font-medium w-fit">
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
              phase !== 'history'
                ? 'bg-surface-container-lowest text-primary font-semibold border border-outline-variant/40 shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Simulator
          </button>
          <button
            type="button"
            onClick={() => setPhase('history')}
            className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
              phase === 'history'
                ? 'bg-surface-container-lowest text-primary font-semibold border border-outline-variant/40 shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Interview History ({pastInterviews.length})
          </button>
        </div>
      </div>

      {/* PHASE 1: SETUP FORM */}
      {phase === 'setup' && (
        <div className="bg-surface-container-lowest rounded-xl p-6 sm:p-8 border border-outline-variant/30 space-y-7 shadow-sm">
          {/* Transparency Disclaimer Banner */}
          <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant/20 flex items-start gap-3 text-xs leading-relaxed">
            <Sparkles className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div>
              <span className="font-label-sm text-[11px] font-semibold text-primary uppercase tracking-wider block mb-0.5">
                Dual-Engine Evaluation Architecture
              </span>
              <p className="text-on-surface-variant font-body-sm">
                Evaluations run via our domain-specific rubric engine testing keyword coverage, STAR structure, and technical depth. Deep reasoning models provide supplemental conversational feedback with transparent source verification.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            {/* Target Job Role */}
            <div className="space-y-1.5">
              <label className="block font-label-md text-xs font-semibold text-on-surface">
                Target Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-3.5 py-2.5 text-xs text-on-surface outline-none focus:border-primary focus:bg-surface-container-lowest transition-colors"
              >
                {roles.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            {/* Difficulty Level */}
            <div className="space-y-1.5">
              <label className="block font-label-md text-xs font-semibold text-on-surface">
                Difficulty Tier
              </label>
              <div className="flex gap-2">
                {(['beginner', 'intermediate', 'advanced'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`flex-1 py-2.5 rounded-lg border text-xs font-semibold capitalize transition-all cursor-pointer ${
                      difficulty === d
                        ? 'border-primary bg-primary text-on-primary shadow-xs'
                        : 'border-outline-variant/40 bg-surface-container-low hover:bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Category */}
            <div className="space-y-1.5">
              <label className="block font-label-md text-xs font-semibold text-on-surface">
                Round Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as 'All-Around' | 'Technical' | 'Architecture' | 'Behavioral')}
                className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-3.5 py-2.5 text-xs text-on-surface outline-none focus:border-primary focus:bg-surface-container-lowest transition-colors"
              >
                <option value="All-Around">Comprehensive (Tech + Architecture + Behavioral)</option>
                <option value="Technical">Pure Technical & Syntax Deep Dives</option>
                <option value="Architecture">System Design & High-Concurrency Architecture</option>
                <option value="Behavioral">Behavioral (STAR Method Leadership)</option>
              </select>
            </div>

            {/* Question count */}
            <div className="space-y-1.5">
              <label className="block font-label-md text-xs font-semibold text-on-surface">
                Question Count
              </label>
              <div className="flex gap-2">
                {[3, 5, 8].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setQuestionCount(count)}
                    className={`flex-1 py-2.5 rounded-lg border text-xs font-mono font-semibold transition-all cursor-pointer ${
                      questionCount === count
                        ? 'border-primary bg-primary text-on-primary shadow-xs'
                        : 'border-outline-variant/40 bg-surface-container-low hover:bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {count} Questions
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-outline-variant/20 flex justify-end">
            <button
              type="button"
              onClick={startInterview}
              className="px-6 py-2.5 rounded-lg bg-primary text-on-primary font-semibold text-xs hover:bg-primary-container transition-all flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-on-primary" />
              Launch Mock Interview Round
            </button>
          </div>
        </div>
      )}

      {/* PHASE 2: ACTIVE INTERVIEWING */}
      {phase === 'interviewing' && session && (
        <div className="space-y-6">
          {/* Progress & Timer Bar */}
          <div className="bg-surface-container-lowest rounded-xl p-4 sm:p-5 border border-outline-variant/30 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-secondary-container text-primary flex items-center justify-center font-mono font-bold text-xs border border-primary/20">
                {session.currentQuestionIndex + 1}/{session.questions.length}
              </span>
              <div>
                <span className="text-xs text-on-surface-variant font-mono">
                  {session.role} ({session.difficulty})
                </span>
                <p className="text-xs font-semibold text-on-surface font-sans">
                  Category: {session.questions[session.currentQuestionIndex]?.category}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg border text-xs font-mono font-bold tabular-nums ${
                  timeLeft < 30
                    ? 'border-error bg-error-container/40 text-on-error-container animate-pulse'
                    : 'border-outline-variant/40 bg-surface-container-low text-on-surface'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
              </div>
              <button
                type="button"
                onClick={() => setIsTimerRunning(!isTimerRunning)}
                className="p-2 rounded-lg border border-outline-variant/40 bg-surface-container-lowest hover:bg-surface-container-low text-on-surface-variant cursor-pointer transition-colors"
                title={isTimerRunning ? 'Pause timer' : 'Resume timer'}
              >
                {isTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Active Question Card */}
          <div className="bg-surface-container-lowest rounded-xl p-6 sm:p-8 border border-outline-variant/30 space-y-4 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-headline-sm text-base sm:text-lg font-serif text-primary leading-relaxed">
                "{session.questions[session.currentQuestionIndex]?.text}"
              </h2>
            </div>

            {/* Answer Input Area */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <label className="font-label-md text-xs font-semibold text-on-surface">
                  Your Response
                </label>
                <button
                  type="button"
                  onClick={() => setCurrentAnswer(currentSampleAnswer)}
                  className="text-xs text-primary hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <BookOpen className="w-3 h-3" />
                  Load Sample Answer
                </button>
              </div>
              <textarea
                rows={6}
                value={currentAnswer}
                disabled={showFeedback || evaluating}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                placeholder="Type your response here using the STAR method (Situation, Task, Action, Result), addressing trade-offs, architecture, and edge cases..."
                className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low p-4 text-xs outline-none focus:border-primary focus:bg-surface-container-lowest text-on-surface leading-relaxed transition-colors disabled:opacity-75"
              />
            </div>

            {/* Action Bar */}
            {!showFeedback ? (
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={evaluating || !currentAnswer.trim()}
                  onClick={submitAnswer}
                  className="px-6 py-2.5 rounded-lg bg-primary text-on-primary font-semibold text-xs hover:bg-primary-container transition-all flex items-center gap-2 shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {evaluating ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-on-primary border-t-transparent rounded-full animate-spin" />
                      Evaluating Technical Depth...
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      Submit Answer for Assessment
                    </>
                  )}
                </button>
              </div>
            ) : null}
          </div>

          {/* Instant Evaluation Feedback Card */}
          {showFeedback && currentEvaluation && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-surface-container-lowest rounded-xl p-6 sm:p-8 border border-outline-variant/30 space-y-6 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-outline-variant/20">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-lg flex items-center justify-center font-mono font-bold text-base border tabular-nums ${
                      currentEvaluation.score >= 80
                        ? 'bg-secondary-container text-primary border-primary/20'
                        : currentEvaluation.score >= 60
                        ? 'bg-surface-container-low text-primary border-outline-variant/40'
                        : 'bg-tertiary-fixed/30 text-on-tertiary-fixed-variant border-tertiary/20'
                    }`}
                  >
                    {currentEvaluation.score}%
                  </div>
                  <div>
                    <h3 className="font-headline-sm text-base font-serif text-primary">Response Evaluation</h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span
                        className={`text-[11px] font-sans px-2.5 py-0.5 rounded-md ${
                          currentEvaluation.isAiGenerated
                            ? 'bg-secondary-container text-primary border border-primary/20 font-semibold'
                            : 'bg-surface-container-low text-on-surface-variant border border-outline-variant/30'
                        }`}
                      >
                        {currentEvaluation.isAiGenerated
                          ? `Powered by AI (${currentEvaluation.provider || 'LLM'})`
                          : 'Semantic Rules Engine'}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={nextQuestion}
                  className="px-6 py-2.5 rounded-lg bg-primary text-on-primary font-semibold text-xs hover:bg-primary-container transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  {session.currentQuestionIndex + 1 >= session.questions.length ? 'Finalize & View Full Report' : 'Next Question'}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Assessment Text */}
              <div className="space-y-1.5 text-xs">
                <span className="font-label-sm uppercase tracking-wider text-secondary font-semibold block">
                  Assessment Diagnosis:
                </span>
                <p className="text-on-surface leading-relaxed bg-surface-container-low p-4 rounded-lg border border-outline-variant/20 font-body-sm">
                  {currentEvaluation.feedback}
                </p>
              </div>

              {/* Strengths & Weaknesses */}
              <div className="grid sm:grid-cols-2 gap-4">
                {currentEvaluation.strengths?.length > 0 && (
                  <div className="p-4 rounded-lg bg-surface-container-lowest border border-outline-variant/30 space-y-2">
                    <span className="font-label-sm text-xs font-semibold text-primary uppercase tracking-wider block">
                      Demonstrated Strengths
                    </span>
                    <ul className="space-y-1.5 text-xs text-on-surface-variant">
                      {currentEvaluation.strengths.map((s, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {currentEvaluation.suggestions?.length > 0 && (
                  <div className="p-4 rounded-lg bg-surface-container-lowest border border-outline-variant/30 space-y-2">
                    <span className="font-label-sm text-xs font-semibold text-on-tertiary-container uppercase tracking-wider block">
                      Recommended Improvements
                    </span>
                    <ul className="space-y-1.5 text-xs text-on-surface-variant">
                      {currentEvaluation.suggestions.map((s, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <ChevronRight className="w-3.5 h-3.5 text-on-tertiary-container shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* PHASE 3: COMPLETED REPORT */}
      {phase === 'completed' && session && (
        <div className="bg-surface-container-lowest rounded-xl p-6 sm:p-8 border border-outline-variant/30 space-y-8 shadow-sm">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-secondary-container text-primary flex items-center justify-center mx-auto mb-2 border border-primary/20">
              <Award className="w-6 h-6" />
            </div>
            <h2 className="font-headline-lg text-2xl font-serif text-primary">Simulation Round Complete</h2>
            <p className="font-body-sm text-xs text-on-surface-variant max-w-md mx-auto">
              Your responses have been benchmarked and saved to your persistent CareerBoost profile.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant/20 text-center space-y-1">
              <span className="text-[10px] font-mono text-on-surface-variant uppercase font-medium">Final Score</span>
              <div className="text-2xl font-bold font-mono text-primary tabular-nums">{session.totalScore}%</div>
              <p className="text-[11px] text-on-surface-variant">{session.totalScore >= 75 ? 'Strong Candidate' : 'Developing'}</p>
            </div>

            <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant/20 text-center space-y-1">
              <span className="text-[10px] font-mono text-on-surface-variant uppercase font-medium">Questions</span>
              <div className="text-2xl font-bold font-mono text-on-surface tabular-nums">{session.questions.length}</div>
              <p className="text-[11px] text-on-surface-variant">All answered</p>
            </div>

            <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant/20 text-center space-y-1">
              <span className="text-[10px] font-mono text-on-surface-variant uppercase font-medium">Difficulty</span>
              <div className="text-2xl font-bold font-sans text-on-surface capitalize">{session.difficulty}</div>
              <p className="text-[11px] text-on-surface-variant">{session.role}</p>
            </div>

            <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant/20 text-center space-y-1">
              <span className="text-[10px] font-mono text-on-surface-variant uppercase font-medium">XP Earned</span>
              <div className="text-2xl font-bold font-mono text-primary tabular-nums">+80 XP</div>
              <p className="text-[11px] text-on-surface-variant">Persisted in Supabase</p>
            </div>
          </div>

          {/* Breakdown per question */}
          <div className="space-y-4">
            <h3 className="font-headline-sm text-base font-serif text-primary">
              Question-by-Question Evaluation Breakdown
            </h3>
            <div className="space-y-3">
              {session.questions.map((q, idx) => (
                <div key={q.id} className="p-4 rounded-lg bg-surface-container-lowest border border-outline-variant/30 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-primary font-semibold">Q{idx + 1}: {q.category}</span>
                    <span className="font-mono font-bold text-on-surface tabular-nums">{session.scores[idx]}% Score</span>
                  </div>
                  <p className="text-xs text-on-surface font-medium">{q.text}</p>
                  <p className="text-xs text-on-surface-variant bg-surface-container-low p-3 rounded-lg border border-outline-variant/20 leading-relaxed font-body-sm">
                    {session.feedbacks[idx] || 'Answer recorded.'}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-outline-variant/20">
            <button
              type="button"
              onClick={restartInterview}
              className="flex-1 py-2.5 rounded-lg bg-primary text-on-primary font-semibold text-xs hover:bg-primary-container flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
            >
              <RotateCcw className="w-4 h-4" /> Start Another Interview
            </button>
            <button
              type="button"
              onClick={() => setPhase('history')}
              className="px-5 py-2.5 rounded-lg border border-outline-variant/40 bg-surface-container-low hover:bg-surface-container text-on-surface font-medium text-xs transition-colors cursor-pointer"
            >
              View All History
            </button>
          </div>
        </div>
      )}

      {/* PHASE 4: PAST HISTORY VIEW */}
      {phase === 'history' && (
        <div className="bg-surface-container-lowest rounded-xl p-6 sm:p-8 border border-outline-variant/30 space-y-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-sm text-base font-serif text-primary">
              Completed Interview Sessions ({pastInterviews.length})
            </h2>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="text-xs text-primary font-semibold hover:underline cursor-pointer"
            >
              + Start New Simulation
            </button>
          </div>

          {loadingHistory ? (
            <div className="flex justify-center py-12">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : pastInterviews.length === 0 ? (
            <div className="py-12 text-center text-on-surface-variant space-y-2">
              <History className="w-8 h-8 text-outline mx-auto" />
              <p className="text-xs font-medium">No completed interview sessions recorded yet.</p>
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="text-xs text-primary font-semibold hover:underline cursor-pointer"
              >
                Take your first interview round →
              </button>
            </div>
          ) : (
            <div className="grid gap-3">
              {pastInterviews.map((item) => {
                const isExpanded = expandedInterviewId === item.id;
                return (
                  <div
                    key={item.id}
                    className="p-5 rounded-lg bg-surface-container-lowest border border-outline-variant/30 space-y-3 hover:border-primary/40 transition-colors shadow-2xs"
                  >
                    <div className="flex items-start justify-between cursor-pointer" onClick={() => setExpandedInterviewId(isExpanded ? null : item.id)}>
                      <div>
                        <h3 className="font-headline-sm text-base font-serif text-primary">{item.role}</h3>
                        <div className="flex items-center gap-2 text-xs text-on-surface-variant mt-0.5 font-mono">
                          <span className="capitalize">{item.difficulty} Level</span>
                          <span>•</span>
                          <span>{new Date(item.created_at || '').toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-mono font-bold text-primary px-2.5 py-0.5 rounded-md bg-secondary-container border border-primary/20 tabular-nums">
                          {item.score}%
                        </span>
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-on-surface-variant" /> : <ChevronDown className="w-4 h-4 text-on-surface-variant" />}
                      </div>
                    </div>

                    {item.summary && (
                      <p className="text-xs text-on-surface-variant italic line-clamp-2 font-serif">
                        "{item.summary}"
                      </p>
                    )}

                    {isExpanded && Array.isArray(item.questions) && item.questions.length > 0 && (
                      <div className="pt-3 border-t border-outline-variant/20 space-y-3">
                        <span className="font-label-sm text-[11px] text-secondary uppercase tracking-wider block font-semibold">
                          Question & Answer Review:
                        </span>
                        {item.questions.map((q: unknown, qIdx: number) => {
                          const questionText = typeof q === 'object' && q !== null && 'text' in q ? String((q as { text?: unknown }).text || '') : String(q);
                          const feedbackText = item.feedbacks && item.feedbacks[qIdx] ? String(item.feedbacks[qIdx]) : null;
                          return (
                            <div key={qIdx} className="p-3.5 rounded-lg bg-surface-container-low border border-outline-variant/20 space-y-1.5 text-xs">
                              <span className="font-mono text-primary font-semibold block">Q{qIdx + 1}: {questionText}</span>
                              <div className="text-on-surface font-body-sm">
                                <span className="font-mono text-on-surface-variant">Answer: </span>
                                <span>{String(item.answers?.[qIdx] || 'No answer recorded')}</span>
                              </div>
                              {feedbackText ? (
                                <div className="text-on-surface-variant pt-1 border-t border-outline-variant/20 font-body-sm">
                                  <span className="font-mono">Feedback: </span>
                                  <span>{feedbackText}</span>
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
