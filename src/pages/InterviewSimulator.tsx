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
  ChevronDown,
  ChevronUp,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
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
  const [saveError, setSaveError] = useState<string | null>(null);
  const [startingSession, setStartingSession] = useState(false);
  const [questionSourceNotice, setQuestionSourceNotice] = useState<string | null>(null);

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
      }
      void getSavedInterviews(user.id)
        .then((items) => {
          if (isMounted) setPastInterviews(items);
        })
        .finally(() => {
          if (isMounted) setLoadingHistory(false);
        });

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

  const startInterview = async () => {
    setSaveError(null);
    setStartingSession(true);

    let questions = [];
    let notice = 'Questions selected from curated role-specific bank.';

    try {
      const res = await fetch('/api/ai-generate-questions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          role,
          difficulty,
          category,
          count: questionCount,
        }),
      });
      const aiData = await res.json().catch(() => ({}));
      if (res.ok && aiData?.isAiGenerated === true && Array.isArray(aiData.questions) && aiData.questions.length > 0) {
        questions = aiData.questions;
        notice = `Generated dynamically with AI (${aiData.provider || 'AI model'}).`;
      } else if (aiData?.error) {
        notice = `Curated question bank active (${aiData.error})`;
      }
    } catch {
      notice = 'Curated question bank active (AI server unreachable).';
    }

    if (questions.length === 0) {
      let availableQuestions = getQuestionsForRole(role, difficulty);

      if (category === 'Behavioral') {
        const filtered = availableQuestions.filter((q) => q.category === 'Behavioral');
        if (filtered.length > 0) availableQuestions = filtered;
      } else if (category === 'Architecture') {
        const archCats = new Set([
          'Architecture',
          'System Design',
          'Distributed Systems',
          'Infrastructure',
          'Reliability',
          'Scalability',
          'Frontend Architecture',
        ]);
        const filtered = availableQuestions.filter((q) => archCats.has(q.category));
        if (filtered.length > 0) availableQuestions = filtered;
      } else if (category === 'Technical') {
        const nonTech = new Set(['Behavioral', 'Collaboration', 'Team Productivity', 'Workflow']);
        const filtered = availableQuestions.filter((q) => !nonTech.has(q.category));
        if (filtered.length > 0) availableQuestions = filtered;
      }

      questions = shuffleArray(availableQuestions).slice(0, questionCount);
    }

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

    setQuestionSourceNotice(notice);
    setSession(newSession);
    setPhase('interviewing');
    setTimeLeft(questions[0]?.timeLimit ?? 120);
    setIsTimerRunning(true);
    setCurrentAnswer('');
    setShowFeedback(false);
    setCurrentEvaluation(null);
    setStartingSession(false);
  };

  const submitAnswer = async () => {
    if (!session || !currentAnswer.trim()) return;

    setEvaluating(true);
    const currentQuestion = session.questions[session.currentQuestionIndex];

    let evaluation: ExtendedEvaluationResult = {
      ...evaluateAnswer(currentAnswer, currentQuestion),
      isAiGenerated: false,
      provider: 'rule-based-checker',
    };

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

      const aiData = (await res.json().catch(() => ({}))) as ExtendedEvaluationResult & { error?: string };
      if (res.ok && aiData?.isAiGenerated === true && typeof aiData.score === 'number') {
        evaluation = {
          score: aiData.score,
          feedback: aiData.feedback || evaluation.feedback,
          suggestions: aiData.suggestions?.length ? aiData.suggestions : evaluation.suggestions,
          confidence: aiData.confidence || evaluation.confidence,
          strengths: aiData.strengths?.length ? aiData.strengths : evaluation.strengths,
          weaknesses: aiData.weaknesses?.length ? aiData.weaknesses : evaluation.weaknesses,
          isAiGenerated: true,
          provider: aiData.provider,
        };
      } else if (aiData?.error) {
        evaluation.fallbackReason = aiData.error;
      }
    } catch {
      evaluation.fallbackReason = 'AI server unreachable; evaluated with built-in answer checker.';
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
        try {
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
            `Finished ${session.role} interview practice (${averageScore}/100)`
          );
        } catch (err: unknown) {
          setSaveError(
            err instanceof Error
              ? err.message
              : 'Session completed, but saving to your account failed.'
          );
        }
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
    <div className="space-y-6 pb-12 max-w-5xl mx-auto text-[#191C19] dark:text-[#EDF0EC]">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-[#C96F50]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#616B66] dark:text-[#9BAAA3]">
              Interview Practice
            </span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#002720] dark:text-[#E8F0EC] tracking-tight">
            Practice Interview Questions
          </h1>
          <p className="text-xs sm:text-sm text-[#48534E] dark:text-[#9BAAA3] mt-1">
            Rehearse realistic questions under timed conditions and get instant, constructive feedback with sample answers.
          </p>
        </div>

        <div className="flex rounded-xl bg-[#F7F6F2] dark:bg-[#202925] p-1 border border-[#E5E3DC] dark:border-[#2D3934] text-xs font-medium w-fit">
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              phase !== 'history'
                ? 'bg-white dark:bg-[#1A221F] text-[#002720] dark:text-white font-semibold shadow-xs'
                : 'text-[#616B66] dark:text-[#9BAAA3] hover:text-[#002720]'
            }`}
          >
            Practice Session
          </button>
          <button
            type="button"
            onClick={() => setPhase('history')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              phase === 'history'
                ? 'bg-white dark:bg-[#1A221F] text-[#002720] dark:text-white font-semibold shadow-xs'
                : 'text-[#616B66] dark:text-[#9BAAA3] hover:text-[#002720]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Past Sessions ({pastInterviews.length})</span>
          </button>
        </div>
      </div>

      {/* PHASE 1: SETUP FORM */}
      {phase === 'setup' && (
        <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 sm:p-8 border border-[#E5E3DC] dark:border-[#2D3934] space-y-7 shadow-xs">
          {/* Helpful Info Banner */}
          <div className="p-4 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC]/70 flex items-start gap-3 text-xs leading-relaxed">
            <Sparkles className="w-4 h-4 text-[#002720] dark:text-[#A7DFCE] shrink-0 mt-0.5" />
            <div>
              <span className="text-[11px] font-bold text-[#002720] dark:text-white uppercase tracking-wider block mb-0.5">
                How Your Answers Are Evaluated
              </span>
              <p className="text-[#48534E] dark:text-[#9BAAA3]">
                Your answers are checked for key technical concepts, clear communication structure (STAR method: Situation, Task, Action, Result), and depth. You will receive an immediate score out of 100 with actionable tips to improve.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            {/* Target Job Role */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#002720] dark:text-white">
                Target Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3.5 py-2.5 text-xs text-[#002720] dark:text-white outline-none focus:border-[#002720] transition-colors"
              >
                {roles.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            {/* Difficulty Level */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#002720] dark:text-white">
                Difficulty Level
              </label>
              <div className="flex gap-2">
                {(['beginner', 'intermediate', 'advanced'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`flex-1 py-2.5 rounded-xl border text-xs font-semibold capitalize transition-all cursor-pointer ${
                      difficulty === d
                        ? 'border-[#002720] bg-[#002720] text-white shadow-xs'
                        : 'border-[#E5E3DC] bg-[#F7F6F2] dark:bg-[#202925] text-[#616B66] hover:text-[#002720]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Category */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#002720] dark:text-white">
                Question Type
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as 'All-Around' | 'Technical' | 'Architecture' | 'Behavioral')}
                className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3.5 py-2.5 text-xs text-[#002720] dark:text-white outline-none focus:border-[#002720] transition-colors"
              >
                <option value="All-Around">All-Around (Technical, System Design, Behavioral)</option>
                <option value="Technical">Technical &amp; Coding Concepts</option>
                <option value="Architecture">System Design &amp; Architecture</option>
                <option value="Behavioral">Behavioral (Leadership &amp; Teamwork)</option>
              </select>
            </div>

            {/* Question count */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#002720] dark:text-white">
                Number of Questions
              </label>
              <div className="flex gap-2">
                {[3, 5, 8].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setQuestionCount(count)}
                    className={`flex-1 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      questionCount === count
                        ? 'border-[#002720] bg-[#002720] text-white shadow-xs'
                        : 'border-[#E5E3DC] bg-[#F7F6F2] dark:bg-[#202925] text-[#616B66] hover:text-[#002720]'
                    }`}
                  >
                    {count} Questions
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E5E3DC]/70 dark:border-[#2D3934] flex justify-end">
            <button
              type="button"
              disabled={startingSession}
              onClick={() => void startInterview()}
              className="px-6 py-3 rounded-xl bg-[#002720] dark:bg-[#20493F] text-white font-semibold text-xs hover:bg-[#173D35] disabled:opacity-50 transition-all flex items-center gap-2 shadow-xs cursor-pointer"
            >
              {startingSession ? (
                <Clock className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-white" />
              )}
              <span>{startingSession ? 'Preparing Questions...' : 'Start Practice Session'}</span>
            </button>
          </div>
        </div>
      )}

      {/* PHASE 2: ACTIVE INTERVIEWING */}
      {phase === 'interviewing' && session && (
        <div className="space-y-6">
          {/* Progress & Timer Bar */}
          <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-4 sm:p-5 border border-[#E5E3DC] dark:border-[#2D3934] flex flex-wrap items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#DBE6D8] text-[#002720] flex items-center justify-center font-bold text-xs">
                {session.currentQuestionIndex + 1}/{session.questions.length}
              </span>
              <div>
                <span className="text-xs text-[#616B66]">
                  {session.role} • {session.difficulty}
                </span>
                <p className="text-xs font-bold text-[#002720] dark:text-white">
                  {session.questions[session.currentQuestionIndex]?.category}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold font-mono border ${
                  timeLeft <= 30
                    ? 'bg-[#FFDAD6] text-[#BA1A1A] border-[#FFDAD6]'
                    : 'bg-[#F7F6F2] text-[#002720] border-[#E5E3DC]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsTimerRunning(!isTimerRunning)}
                className="p-1.5 rounded-lg border border-[#E5E3DC] text-[#616B66] hover:text-[#002720] transition-colors cursor-pointer"
                title={isTimerRunning ? 'Pause timer' : 'Resume timer'}
              >
                {isTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Question Prompt Card */}
          <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 sm:p-8 border border-[#E5E3DC] dark:border-[#2D3934] space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C96F50]">
                Interview Question
              </span>
              {questionSourceNotice && (
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC] dark:border-[#2D3934] text-[#48534E] dark:text-[#9BAAA3]">
                  {questionSourceNotice}
                </span>
              )}
            </div>
            <h2 className="font-serif text-lg sm:text-xl font-bold text-[#002720] dark:text-white leading-relaxed">
              "{session.questions[session.currentQuestionIndex]?.text}"
            </h2>

            {/* Answer Input */}
            <div className="pt-2 space-y-2">
              <label className="block text-xs font-semibold text-[#002720] dark:text-white">
                Your Answer (Speak or type your response using the STAR method):
              </label>
              <textarea
                rows={6}
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                disabled={showFeedback}
                placeholder="Structure your answer: Situation (context), Task (your goal), Action (what you specifically did), Result (measurable outcome)..."
                className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] p-4 text-xs outline-none focus:border-[#002720] text-[#002720] dark:text-white leading-relaxed transition-colors disabled:opacity-75 resize-y"
              />
            </div>

            {/* Submit or Next Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5E3DC]/70 dark:border-[#2D3934]">
              <button
                type="button"
                onClick={restartInterview}
                className="text-xs text-[#616B66] hover:text-[#BA1A1A] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Exit Session</span>
              </button>

              {!showFeedback ? (
                <button
                  type="button"
                  disabled={evaluating || !currentAnswer.trim()}
                  onClick={submitAnswer}
                  className="px-6 py-2.5 rounded-xl bg-[#002720] dark:bg-[#20493F] text-white font-semibold text-xs hover:bg-[#173D35] disabled:opacity-50 flex items-center gap-2 transition-all shadow-xs cursor-pointer"
                >
                  {evaluating ? (
                    <>
                      <Clock className="w-3.5 h-3.5 animate-spin" />
                      Evaluating your answer...
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      Submit Answer for Evaluation
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={nextQuestion}
                  className="px-6 py-2.5 rounded-xl bg-[#002720] dark:bg-[#20493F] text-white font-semibold text-xs hover:bg-[#173D35] flex items-center gap-2 transition-all shadow-xs cursor-pointer"
                >
                  <span>
                    {session.currentQuestionIndex + 1 >= session.questions.length
                      ? 'View Full Session Results'
                      : 'Next Question'}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Feedback Card */}
          {showFeedback && currentEvaluation && (
            <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 sm:p-7 border border-[#E5E3DC] dark:border-[#2D3934] space-y-6 shadow-xs">
              <div className="flex items-center justify-between border-b border-[#E5E3DC]/80 dark:border-[#2D3934] pb-4">
                <div>
                  <span className="text-[11px] font-bold text-[#C96F50] uppercase tracking-wider block">
                    Answer Evaluation
                  </span>
                  <h3 className="font-serif text-lg font-bold text-[#002720] dark:text-white">
                    Feedback &amp; Coaching
                  </h3>
                  <span className="inline-block mt-1 text-[11px] px-2 py-0.5 rounded-md bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC] dark:border-[#2D3934] text-[#48534E] dark:text-[#9BAAA3]">
                    {currentEvaluation.isAiGenerated
                      ? `AI Interview Coach (${currentEvaluation.provider})`
                      : currentEvaluation.fallbackReason || 'Rule-based answer evaluation'}
                  </span>
                </div>
                <div className="w-14 h-14 rounded-2xl bg-[#002720] text-white flex flex-col items-center justify-center font-bold shadow-xs">
                  <span className="text-xl leading-none">{currentEvaluation.score}</span>
                  <span className="text-[9px] font-normal opacity-80">/ 100</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC]/70 text-xs">
                <p className="text-[#191C19] dark:text-[#E8F0EC] leading-relaxed">{currentEvaluation.feedback}</p>
              </div>

              {/* Strengths & Weaknesses */}
              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-white dark:bg-[#202925] border border-[#E5E3DC] dark:border-[#2D3934] space-y-2">
                  <span className="text-xs font-bold text-[#173D35] dark:text-[#A7DFCE] flex items-center gap-1.5 uppercase tracking-wider">
                    <CheckCircle2 className="w-3.5 h-3.5" /> What You Did Well
                  </span>
                  <ul className="space-y-1.5 text-[#48534E] dark:text-[#9BAAA3] pl-4 list-disc">
                    {currentEvaluation.strengths.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-white dark:bg-[#202925] border border-[#E5E3DC] dark:border-[#2D3934] space-y-2">
                  <span className="text-xs font-bold text-[#C96F50] flex items-center gap-1.5 uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5" /> Tips to Improve
                  </span>
                  <ul className="space-y-1.5 text-[#48534E] dark:text-[#9BAAA3] pl-4 list-disc">
                    {currentEvaluation.suggestions.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Sample Answer Box */}
              <div className="p-4 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC] space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#002720] dark:text-white">
                  <BookOpen className="w-4 h-4 text-[#C96F50]" />
                  <span>Sample Senior Answer:</span>
                </div>
                <p className="text-xs text-[#48534E] dark:text-[#9BAAA3] leading-relaxed italic">
                  "{currentSampleAnswer}"
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PHASE 3: COMPLETED RESULTS */}
      {phase === 'completed' && session && (
        <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 sm:p-8 border border-[#E5E3DC] dark:border-[#2D3934] space-y-7 shadow-xs">
          {saveError && (
            <div className="p-3.5 rounded-xl bg-[#FFDAD6]/60 text-[#BA1A1A] border border-[#FFDAD6] text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}
          <div className="text-center max-w-md mx-auto space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-[#002720] text-white flex items-center justify-center mx-auto text-2xl font-bold shadow-xs">
              <Award className="w-8 h-8 text-white" />
            </div>
            <h2 className="font-serif text-2xl font-bold text-[#002720] dark:text-white">
              Practice Session Completed!
            </h2>
            <p className="text-xs text-[#48534E] dark:text-[#9BAAA3]">
              You completed all {session.questions.length} questions for {session.role} ({session.difficulty}).
            </p>
            <div className="inline-block px-4 py-2 rounded-xl bg-[#DBE6D8] text-[#002720] font-bold text-lg">
              Overall Score: {session.totalScore}/100
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#E5E3DC]/70 dark:border-[#2D3934]">
            <h3 className="font-serif text-base font-bold text-[#002720] dark:text-white">
              Question Breakdown
            </h3>
            {session.questions.map((q, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC] space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="font-semibold text-[#002720] dark:text-white">
                    Q{idx + 1}: {q.text}
                  </div>
                  <span className="font-bold text-[#002720] bg-white px-2 py-0.5 rounded-md border border-[#E5E3DC] shrink-0">
                    {session.scores[idx]}/100
                  </span>
                </div>
                <p className="text-[#48534E] dark:text-[#9BAAA3] leading-relaxed">
                  <strong className="text-[#002720] dark:text-white">Feedback:</strong> {session.feedbacks[idx]}
                </p>
              </div>
            ))}
          </div>

          <div className="flex justify-center gap-3 pt-4">
            <button
              type="button"
              onClick={restartInterview}
              className="px-6 py-2.5 rounded-xl bg-[#002720] text-white font-semibold text-xs hover:bg-[#173D35] cursor-pointer"
            >
              Start New Session
            </button>
            <button
              type="button"
              onClick={() => setPhase('history')}
              className="px-6 py-2.5 rounded-xl border border-[#E5E3DC] text-[#002720] dark:text-white font-semibold text-xs hover:bg-[#F7F6F2] cursor-pointer"
            >
              View History
            </button>
          </div>
        </div>
      )}

      {/* PHASE 4: PAST INTERVIEW HISTORY */}
      {phase === 'history' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-base font-bold text-[#002720] dark:text-white">
              Past Interview Sessions ({pastInterviews.length})
            </h2>
          </div>

          {loadingHistory ? (
            <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-12 text-center border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs">
              <Clock className="w-8 h-8 animate-spin text-[#002720] mx-auto mb-2" />
              <p className="text-xs text-[#616B66]">Loading your past interview sessions...</p>
            </div>
          ) : pastInterviews.length === 0 ? (
            <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-12 text-center space-y-3 border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs">
              <History className="w-10 h-10 text-[#616B66] mx-auto" />
              <h3 className="font-serif text-base font-bold text-[#002720] dark:text-white">No past interview sessions</h3>
              <p className="text-xs text-[#48534E] dark:text-[#9BAAA3] max-w-sm mx-auto">
                Start your first interview practice round to get scored and track your improvement over time.
              </p>
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="px-4 py-2 rounded-xl bg-[#002720] text-white font-semibold text-xs mt-2 cursor-pointer"
              >
                Start Practice Session
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {pastInterviews.map((item) => {
                const isExpanded = expandedInterviewId === item.id;
                return (
                  <div
                    key={item.id}
                    className="bg-white dark:bg-[#1A221F] rounded-2xl border border-[#E5E3DC] dark:border-[#2D3934] p-5 shadow-xs space-y-3"
                  >
                    <div
                      className="flex items-center justify-between cursor-pointer"
                      onClick={() => setExpandedInterviewId(isExpanded ? null : item.id)}
                    >
                      <div className="space-y-0.5">
                        <div className="font-serif text-base font-bold text-[#002720] dark:text-white">
                          {item.role} ({item.difficulty})
                        </div>
                        <div className="text-xs text-[#616B66]">
                          {item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Recent'} • {item.questions?.length || 0} questions
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="px-3 py-1 rounded-full bg-[#DBE6D8] text-[#002720] font-bold text-xs">
                          {item.score}/100
                        </span>
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-[#616B66]" /> : <ChevronDown className="w-4 h-4 text-[#616B66]" />}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="pt-3 border-t border-[#E5E3DC]/70 dark:border-[#2D3934] space-y-3 text-xs">
                        {item.questions?.map((q: unknown, qIdx: number) => {
                          const questionText =
                            typeof q === 'string'
                              ? q
                              : typeof q === 'object' && q !== null && 'text' in q
                              ? String((q as { text?: unknown }).text || `Question ${qIdx + 1}`)
                              : `Question ${qIdx + 1}`;
                          const userAnswer = item.answers?.[qIdx];
                          return (
                            <div key={qIdx} className="p-3 bg-[#F7F6F2] dark:bg-[#202925] rounded-xl space-y-1.5">
                              <div className="font-semibold text-[#002720] dark:text-white">
                                Q{qIdx + 1}: {questionText}
                              </div>
                              {Boolean(userAnswer) && (
                                <p className="text-[#48534E] dark:text-[#9BAAA3]">
                                  <strong>Your answer:</strong> {String(userAnswer)}
                                </p>
                              )}
                              <p className="text-[#48534E] dark:text-[#9BAAA3]">
                                <strong>Feedback:</strong> {String(item.feedbacks?.[qIdx] || 'No feedback recorded.')}
                              </p>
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
