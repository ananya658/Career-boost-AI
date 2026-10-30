import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Mic,
  Crosshair,
  Compass,
  Globe,
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import {
  getUserProfile,
  getUserStats,
  getSavedResumes,
  getSavedInterviews,
  getSavedJobs,
  getUserProgress,
  getSavedRoadmaps,
  subscribeToUserChanges,
  type UserStats,
  type ResumeRecord,
  type InterviewRecord,
  type UserProfile,
  type Progress,
  type RoadmapRecord
} from '../lib/database';

interface TimelineItem {
  id: string;
  type: 'resume' | 'interview';
  title: string;
  score: number;
  date: string;
  link: string;
}

export default function Dashboard() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserStats>({ user_id: '', xp: 0, level: 1 });
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [savedJobs, setSavedJobs] = useState<string[]>([]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [roadmaps, setRoadmaps] = useState<RoadmapRecord[]>([]);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      if (!user) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const [userProfile, userStats, savedRes, savedInts, savedJobList, userProg, savedRoadmaps] =
          await Promise.all([
            getUserProfile(user.id),
            getUserStats(user.id),
            getSavedResumes(user.id),
            getSavedInterviews(user.id),
            getSavedJobs(user.id),
            getUserProgress(user.id),
            getSavedRoadmaps(user.id),
          ]);

        if (isMounted) {
          setProfile(userProfile);
          setStats(userStats);
          setResumes(savedRes);
          setInterviews(savedInts);
          setSavedJobs(savedJobList);
          setProgress(userProg);
          setRoadmaps(savedRoadmaps);
        }
      } catch (err) {
        console.error('Failed to load dashboard:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void loadData();

    const unsubResumes = subscribeToUserChanges('resumes', user?.id || '', () => {
      if (user) void getSavedResumes(user.id).then((r) => isMounted && setResumes(r));
    });

    const unsubInterviews = subscribeToUserChanges('interviews', user?.id || '', () => {
      if (user) void getSavedInterviews(user.id).then((i) => isMounted && setInterviews(i));
    });

    const unsubStats = subscribeToUserChanges('user_stats', user?.id || '', () => {
      if (user) void getUserStats(user.id).then((s) => isMounted && setStats(s));
    });

    const unsubRoadmaps = subscribeToUserChanges('roadmaps', user?.id || '', () => {
      if (user) void getSavedRoadmaps(user.id).then((rm) => isMounted && setRoadmaps(rm));
    });

    const unsubJobs = subscribeToUserChanges('saved_jobs', user?.id || '', () => {
      if (user) void getSavedJobs(user.id).then((j) => isMounted && setSavedJobs(j));
    });

    return () => {
      isMounted = false;
      unsubResumes();
      unsubInterviews();
      unsubStats();
      unsubRoadmaps();
      unsubJobs();
    };
  }, [user]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse max-w-6xl mx-auto py-4">
        <div className="h-20 bg-surface-container-lowest border border-outline-variant/30 rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-32 bg-surface-container-lowest border border-outline-variant/30 rounded-xl" />
          ))}
        </div>
        <div className="h-72 bg-surface-container-lowest border border-outline-variant/30 rounded-xl" />
      </div>
    );
  }

  const displayName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string) ||
    (user?.email ? user.email.split('@')[0] : 'Engineer');

  const targetRole = profile?.target_role || 'Full Stack Developer';

  const getNextRecommendedAction = () => {
    if (resumes.length === 0) {
      return {
        title: 'Run your initial Resume ATS Benchmark',
        description: 'Upload your resume to audit qualification alignment and surface high-frequency skill gaps.',
        cta: 'Scan Resume',
        link: '/resume',
        icon: FileText,
      };
    }
    if (interviews.length === 0) {
      return {
        title: 'Complete your first timed Mock Interview',
        description: `Practice 3 realistic scenarios for ${targetRole} with instant STAR feedback.`,
        cta: 'Start Mock Interview',
        link: '/interview',
        icon: Mic,
      };
    }
    if (savedJobs.length === 0) {
      return {
        title: 'Explore matching market positions',
        description: `See how closely your ${profile?.skills?.length || 0} skills align with curated open positions.`,
        cta: 'View Job Matches',
        link: '/jobs',
        icon: Crosshair,
      };
    }
    return {
      title: 'Review and publish your live portfolio',
      description: 'Deploy your verified experience and projects to a recruiter-ready shareable link.',
      cta: 'Open Portfolio Builder',
      link: '/portfolio',
      icon: Globe,
    };
  };

  const nextAction = getNextRecommendedAction();
  const NextActionIcon = nextAction.icon;

  const timelineItems: TimelineItem[] = [
    ...resumes.map((r) => ({
      id: r.id,
      type: 'resume' as const,
      title: r.title,
      score: r.ats_score,
      date: r.created_at || new Date().toISOString(),
      link: '/resume',
    })),
    ...interviews.map((i) => ({
      id: i.id,
      type: 'interview' as const,
      title: `${i.role} (${i.difficulty})`,
      score: i.score,
      date: i.created_at || new Date().toISOString(),
      link: '/interview',
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  const hasRealTrend = resumes.length >= 2;
  const realTrendData = resumes
    .slice(0, 8)
    .reverse()
    .map((r, idx) => ({
      name: `R${idx + 1}`,
      score: r.ats_score,
    }));

  return (
    <div className="space-y-6 pb-12 max-w-6xl mx-auto selection:bg-secondary-container selection:text-primary font-body-md">
      {/* 1. Header & Primary Recommended Action (Stitch Editorial Card) */}
      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/30 p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-outline-variant/20 pb-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary-container" />
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold">
                Executive Workspace Overview
              </span>
            </div>
            <h1 className="font-headline-lg text-2xl sm:text-3xl font-serif text-primary tracking-tight">
              Welcome back, {displayName}.
            </h1>
            <p className="font-body-sm text-xs sm:text-sm text-on-surface-variant">
              Target Track: <span className="font-semibold text-on-surface">{targetRole}</span> · Level {stats.level} ({stats.xp} XP)
            </p>
          </div>

          <Link
            to="/settings"
            className="font-label-md text-xs text-on-surface-variant hover:text-primary self-start sm:self-auto py-2 px-3.5 rounded-lg border border-outline-variant/40 bg-surface-container-low hover:bg-surface-container transition-colors inline-flex items-center gap-1.5"
          >
            <span>Edit Target Track</span>
            <span>→</span>
          </Link>
        </div>

        {/* Highlighted Next Action Banner */}
        <div className="rounded-xl border border-outline-variant/30 bg-surface-container-low/70 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-primary-container text-on-primary flex items-center justify-center shrink-0 shadow-xs">
              <NextActionIcon className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-none rotate-45 bg-on-tertiary-container" />
                <span className="font-label-sm text-[11px] uppercase tracking-wider font-semibold text-on-tertiary-container">
                  Next Priority Action
                </span>
              </div>
              <h2 className="font-headline-sm text-lg font-serif text-primary">
                {nextAction.title}
              </h2>
              <p className="font-body-sm text-xs text-on-surface-variant max-w-xl leading-relaxed">
                {nextAction.description}
              </p>
            </div>
          </div>

          <Link
            to={nextAction.link}
            className="px-5 py-2.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-all shadow-xs inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <span>{nextAction.cta}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* 2. Quick Access to 5 Core Tools (Matching Stitch Grid Module Styling) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold">
            Functional Modules
          </span>
          <span className="font-label-sm text-xs text-on-surface-variant font-mono">
            5 Modules Integrated
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
          {/* Tool 1: Job Matcher */}
          <Link
            to="/jobs"
            className="bg-surface-container-lowest rounded-xl p-5 border border-outline-variant/30 hover:border-primary/40 transition-colors flex flex-col justify-between space-y-4 group shadow-xs"
          >
            <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary-container">
              <Crosshair className="w-4 h-4" />
            </div>
            <div>
              <div className="font-headline-sm text-sm text-primary group-hover:text-primary-container font-serif transition-colors">
                Job Matcher
              </div>
              <p className="font-mono text-[11px] text-on-surface-variant mt-1">
                {savedJobs.length === 0 ? 'Explore positions' : `${savedJobs.length} saved roles`}
              </p>
            </div>
          </Link>

          {/* Tool 2: Interview Simulator */}
          <Link
            to="/interview"
            className="bg-surface-container-lowest rounded-xl p-5 border border-outline-variant/30 hover:border-primary/40 transition-colors flex flex-col justify-between space-y-4 group shadow-xs"
          >
            <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary-container">
              <Mic className="w-4 h-4" />
            </div>
            <div>
              <div className="font-headline-sm text-sm text-primary group-hover:text-primary-container font-serif transition-colors">
                Interview Simulator
              </div>
              <p className="font-mono text-[11px] text-on-surface-variant mt-1">
                {interviews.length === 0 ? '0 completed' : `${interviews.length} completed`}
              </p>
            </div>
          </Link>

          {/* Tool 3: Resume Analyzer */}
          <Link
            to="/resume"
            className="bg-surface-container-lowest rounded-xl p-5 border border-outline-variant/30 hover:border-primary/40 transition-colors flex flex-col justify-between space-y-4 group shadow-xs"
          >
            <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary-container">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="font-headline-sm text-sm text-primary group-hover:text-primary-container font-serif transition-colors">
                Resume Analyzer
              </div>
              <p className="font-mono text-[11px] text-on-surface-variant mt-1">
                {resumes.length === 0 ? 'Not yet scanned' : `${resumes.length} recorded`}
              </p>
            </div>
          </Link>

          {/* Tool 4: Portfolio Builder */}
          <Link
            to="/portfolio"
            className="bg-surface-container-lowest rounded-xl p-5 border border-outline-variant/30 hover:border-primary/40 transition-colors flex flex-col justify-between space-y-4 group shadow-xs"
          >
            <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary-container">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <div className="font-headline-sm text-sm text-primary group-hover:text-primary-container font-serif transition-colors">
                Portfolio Builder
              </div>
              <p className="font-mono text-[11px] text-on-surface-variant mt-1">
                Ready to deploy
              </p>
            </div>
          </Link>

          {/* Tool 5: Career Roadmap */}
          <Link
            to="/roadmap"
            className="bg-surface-container-lowest rounded-xl p-5 border border-outline-variant/30 hover:border-primary/40 transition-colors flex flex-col justify-between space-y-4 group col-span-2 sm:col-span-1 shadow-xs"
          >
            <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary-container">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <div className="font-headline-sm text-sm text-primary group-hover:text-primary-container font-serif transition-colors">
                Career Roadmap
              </div>
              <p className="font-mono text-[11px] text-on-surface-variant mt-1">
                {roadmaps.length > 0
                  ? `${roadmaps.length} active roadmap${roadmaps.length > 1 ? 's' : ''}`
                  : `${progress?.completed_skills?.length || 0} skills verified`}
              </p>
            </div>
          </Link>
        </div>
      </div>

      {/* 3. Analytics & Recent Activity Grid (Swiss 7/5 Asymmetrical Split) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Progress or Checklist */}
        <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl border border-outline-variant/30 p-6 sm:p-7 space-y-4 shadow-sm">
          {hasRealTrend ? (
            <>
              <div className="flex items-center justify-between border-b border-outline-variant/20 pb-4">
                <div>
                  <h3 className="font-headline-sm text-base text-primary font-serif">
                    ATS Score Trajectory
                  </h3>
                  <p className="font-body-sm text-xs text-on-surface-variant">
                    Progression across your {resumes.length} uploaded revisions
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-primary bg-secondary-container px-2.5 py-1 rounded">
                  Latest: {resumes[0]?.ats_score}%
                </span>
              </div>

              <div className="h-[220px] w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={realTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e1e3dd" />
                    <XAxis
                      dataKey="name"
                      stroke="#717976"
                      className="text-xs font-mono"
                      tickLine={false}
                      axisLine={{ stroke: '#e1e3dd' }}
                    />
                    <YAxis
                      stroke="#717976"
                      className="text-xs font-mono"
                      domain={[0, 100]}
                      tickLine={false}
                      axisLine={{ stroke: '#e1e3dd' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#c0c8c5',
                        borderRadius: '6px',
                        color: '#191c19',
                        fontSize: '12px',
                        fontFamily: 'monospace',
                        boxShadow: '0 2px 4px rgba(32, 35, 31, 0.04)',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#173d35"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#173d35' }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="border-b border-outline-variant/20 pb-4">
                <h3 className="font-headline-sm text-base text-primary font-serif">
                  Getting Started Checklist
                </h3>
                <p className="font-body-sm text-xs text-on-surface-variant">
                  Follow the structured protocol to build your verified application profile
                </p>
              </div>

              <div className="space-y-2.5">
                <div
                  className={`p-4 rounded-lg border flex items-center justify-between text-xs ${
                    resumes.length > 0
                      ? 'bg-surface-container-low border-outline-variant/30 text-on-surface-variant'
                      : 'bg-surface-container-lowest border-primary/30 text-on-surface'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle2
                      className={`w-4 h-4 ${resumes.length > 0 ? 'text-primary' : 'text-on-surface-variant'}`}
                    />
                    <span className="font-medium">1. Scan & Benchmark Resume</span>
                  </div>
                  <Link to="/resume" className="text-xs font-semibold text-primary hover:underline">
                    {resumes.length > 0 ? 'View' : 'Start →'}
                  </Link>
                </div>

                <div
                  className={`p-4 rounded-lg border flex items-center justify-between text-xs ${
                    interviews.length > 0
                      ? 'bg-surface-container-low border-outline-variant/30 text-on-surface-variant'
                      : 'bg-surface-container-lowest border-outline-variant/30 text-on-surface'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle2
                      className={`w-4 h-4 ${interviews.length > 0 ? 'text-primary' : 'text-on-surface-variant'}`}
                    />
                    <span className="font-medium">2. Complete 1 Mock Interview Session</span>
                  </div>
                  <Link to="/interview" className="text-xs font-semibold text-primary hover:underline">
                    {interviews.length > 0 ? 'View' : 'Start →'}
                  </Link>
                </div>

                <div className="p-4 rounded-lg border border-outline-variant/30 bg-surface-container-lowest flex items-center justify-between text-xs text-on-surface">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-4 h-4 text-on-surface-variant" />
                    <span className="font-medium">3. Publish Verified Recruiter Portfolio</span>
                  </div>
                  <Link to="/portfolio" className="text-xs font-semibold text-primary hover:underline">
                    Build →
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Genuine Activity Feed */}
        <div className="lg:col-span-5 bg-surface-container-lowest rounded-xl border border-outline-variant/30 p-6 sm:p-7 flex flex-col space-y-4 shadow-sm">
          <div className="flex items-center justify-between border-b border-outline-variant/20 pb-4">
            <h3 className="font-headline-sm text-base text-primary font-serif">
              Recent Activity
            </h3>
            <span className="font-mono text-xs text-on-surface-variant">
              {timelineItems.length} records
            </span>
          </div>

          <div className="flex-1 space-y-2.5">
            {timelineItems.length > 0 ? (
              timelineItems.map((item) => (
                <Link
                  key={item.id}
                  to={item.link}
                  className="flex items-start justify-between gap-3 p-3.5 rounded-lg border border-outline-variant/30 bg-surface-container-low hover:bg-surface-container-lowest transition-colors group"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-7 h-7 rounded-md bg-surface-container-lowest border border-outline-variant/30 flex items-center justify-center shrink-0 mt-0.5">
                      {item.type === 'resume' ? (
                        <FileText className="w-3.5 h-3.5 text-primary" />
                      ) : (
                        <Mic className="w-3.5 h-3.5 text-primary" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-on-surface truncate group-hover:text-primary transition-colors">
                        {item.title}
                      </p>
                      <span className="text-[10px] font-mono text-on-surface-variant">
                        {new Date(item.date).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <span className="font-mono text-xs font-bold text-primary shrink-0 tabular-nums bg-secondary-container/80 px-2 py-0.5 rounded">
                    {item.score}%
                  </span>
                </Link>
              ))
            ) : (
              <div className="py-10 flex flex-col items-center justify-center text-center text-on-surface-variant space-y-2">
                <Clock className="w-6 h-6 text-outline" />
                <p className="text-xs font-medium">No activity logged yet.</p>
                <p className="text-[11px] text-on-surface-variant max-w-xs leading-relaxed">
                  Your resume evaluations and completed mock interviews will be recorded here automatically.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
