import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Mic,
  Crosshair,
  Compass,
  Globe,
  ArrowRight,
  Clock,
  ChevronRight,
  AlertCircle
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
  getUserPortfolio,
  subscribeToUserChanges,
  type UserStats,
  type ResumeRecord,
  type InterviewRecord,
  type UserProfile,
  type Progress,
  type RoadmapRecord,
  type PortfolioRecord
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
  const [loadError, setLoadError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserStats>({ user_id: '', xp: 0, level: 1 });
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [savedJobs, setSavedJobs] = useState<string[]>([]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [roadmaps, setRoadmaps] = useState<RoadmapRecord[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioRecord | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      if (!user) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const [userProfile, userStats, savedRes, savedInts, savedJobList, userProg, savedRoadmaps, userPortfolio] =
          await Promise.all([
            getUserProfile(user.id),
            getUserStats(user.id),
            getSavedResumes(user.id),
            getSavedInterviews(user.id),
            getSavedJobs(user.id),
            getUserProgress(user.id),
            getSavedRoadmaps(user.id),
            getUserPortfolio(user.id),
          ]);

        if (isMounted) {
          setProfile(userProfile);
          setStats(userStats);
          setResumes(savedRes);
          setInterviews(savedInts);
          setSavedJobs(savedJobList);
          setProgress(userProg);
          setRoadmaps(savedRoadmaps);
          setPortfolio(userPortfolio);
        }
      } catch (err) {
        console.error('Failed to load dashboard:', err);
        if (isMounted) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load some dashboard data.');
        }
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
        <div className="h-24 bg-white dark:bg-[#1A221F] border border-[#E5E3DC] rounded-2xl" />
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-32 bg-white dark:bg-[#1A221F] border border-[#E5E3DC] rounded-xl" />
          ))}
        </div>
        <div className="h-72 bg-white dark:bg-[#1A221F] border border-[#E5E3DC] rounded-2xl" />
      </div>
    );
  }

  const displayName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string) ||
    (user?.email ? user.email.split('@')[0] : 'Career Seeker');

  const targetRole = profile?.target_role || 'Full Stack Developer';

  const getNextRecommendedAction = () => {
    if (resumes.length === 0) {
      return {
        title: 'Check your resume score',
        description: 'Upload or paste your resume to get your score out of 100, identify missing keywords, and get bullet improvements.',
        cta: 'Check Resume Now',
        link: '/resume',
        icon: FileText,
      };
    }
    if (interviews.length === 0) {
      return {
        title: 'Practice your first mock interview',
        description: `Practice 3 realistic questions tailored for ${targetRole} and receive instant, constructive feedback.`,
        cta: 'Start Practice Session',
        link: '/interview',
        icon: Mic,
      };
    }
    if (savedJobs.length === 0) {
      return {
        title: 'Find matching job openings',
        description: `See how your ${profile?.skills?.length || 0} skills match with current job postings and discover what to learn next.`,
        cta: 'View Job Matches',
        link: '/jobs',
        icon: Crosshair,
      };
    }
    return {
      title: 'Review and publish your portfolio',
      description: 'Create a clean, shareable developer portfolio site to showcase your projects and experience to recruiters.',
      cta: 'Build Portfolio',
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
      name: `Scan ${idx + 1}`,
      score: r.ats_score,
    }));

  return (
    <div className="space-y-6 pb-12 max-w-6xl mx-auto text-[#191C19] dark:text-[#EDF0EC]">
      {loadError && (
        <div className="p-3.5 rounded-xl bg-[#FFDAD6]/60 text-[#BA1A1A] border border-[#FFDAD6] text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}
      {/* 1. Header & Recommended Next Step */}
      <div className="bg-white dark:bg-[#1A221F] rounded-2xl border border-[#E5E3DC] dark:border-[#2D3934] p-6 sm:p-8 space-y-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E3DC]/80 dark:border-[#2D3934] pb-6">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#C96F50] block">
              Personal Dashboard
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#002720] dark:text-[#E8F0EC] font-bold tracking-tight">
              Welcome back, {displayName}.
            </h1>
            <p className="text-xs sm:text-sm text-[#48534E] dark:text-[#9BAAA3]">
              Target Role: <span className="font-semibold text-[#002720] dark:text-white">{targetRole}</span> • Level {stats.level} ({stats.xp} XP)
            </p>
          </div>

          <Link
            to="/settings"
            className="text-xs text-[#002720] dark:text-[#A7DFCE] hover:text-[#173D35] self-start sm:self-auto py-2 px-3.5 rounded-lg border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] hover:bg-[#E5E3DC]/40 transition-colors inline-flex items-center gap-1.5 font-semibold"
          >
            <span>Change Target Role</span>
            <span>→</span>
          </Link>
        </div>

        {/* Recommended Next Step Banner */}
        <div className="rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#1E2623] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#002720] text-white flex items-center justify-center shrink-0 shadow-xs">
              <NextActionIcon className="w-5 h-5 text-white" />
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-[#C96F50] block">
                Recommended Next Step
              </span>
              <h2 className="font-serif text-base sm:text-lg font-bold text-[#002720] dark:text-white">
                {nextAction.title}
              </h2>
              <p className="text-xs text-[#48534E] dark:text-[#9BAAA3] max-w-xl leading-relaxed">
                {nextAction.description}
              </p>
            </div>
          </div>

          <Link
            to={nextAction.link}
            className="px-5 py-2.5 rounded-xl bg-[#002720] dark:bg-[#20493F] text-white text-xs font-semibold hover:bg-[#173D35] transition-all shadow-xs inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <span>{nextAction.cta}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* 2. Your Career Tools */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-[#616B66] dark:text-[#9BAAA3]">
            Your Career Tools
          </span>
          <span className="text-xs text-[#616B66] dark:text-[#9BAAA3]">
            5 Available
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
          {/* Tool 1: Resume Checker */}
          <Link
            to="/resume"
            className="bg-white dark:bg-[#1A221F] rounded-xl p-4 sm:p-5 border border-[#E5E3DC] dark:border-[#2D3934] hover:border-[#173D35]/40 transition-colors flex flex-col justify-between space-y-4 group shadow-xs"
          >
            <div className="w-9 h-9 rounded-lg bg-[#DBE6D8] dark:bg-[#203D32] text-[#002720] dark:text-[#A7DFCE] flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="font-serif text-sm font-bold text-[#002720] dark:text-white group-hover:text-[#173D35] transition-colors">
                Resume Checker
              </div>
              <p className="text-[11px] text-[#616B66] dark:text-[#8D9F95] mt-0.5">
                {resumes.length === 0 ? 'Upload & score' : `${resumes.length} saved scan${resumes.length > 1 ? 's' : ''}`}
              </p>
            </div>
          </Link>

          {/* Tool 2: Job Matcher */}
          <Link
            to="/jobs"
            className="bg-white dark:bg-[#1A221F] rounded-xl p-4 sm:p-5 border border-[#E5E3DC] dark:border-[#2D3934] hover:border-[#173D35]/40 transition-colors flex flex-col justify-between space-y-4 group shadow-xs"
          >
            <div className="w-9 h-9 rounded-lg bg-[#DBE6D8] dark:bg-[#203D32] text-[#002720] dark:text-[#A7DFCE] flex items-center justify-center">
              <Crosshair className="w-4 h-4" />
            </div>
            <div>
              <div className="font-serif text-sm font-bold text-[#002720] dark:text-white group-hover:text-[#173D35] transition-colors">
                Job Matcher
              </div>
              <p className="text-[11px] text-[#616B66] dark:text-[#8D9F95] mt-0.5">
                {savedJobs.length === 0 ? 'Find matches' : `${savedJobs.length} saved role${savedJobs.length > 1 ? 's' : ''}`}
              </p>
            </div>
          </Link>

          {/* Tool 3: Interview Practice */}
          <Link
            to="/interview"
            className="bg-white dark:bg-[#1A221F] rounded-xl p-4 sm:p-5 border border-[#E5E3DC] dark:border-[#2D3934] hover:border-[#173D35]/40 transition-colors flex flex-col justify-between space-y-4 group shadow-xs"
          >
            <div className="w-9 h-9 rounded-lg bg-[#DBE6D8] dark:bg-[#203D32] text-[#002720] dark:text-[#A7DFCE] flex items-center justify-center">
              <Mic className="w-4 h-4" />
            </div>
            <div>
              <div className="font-serif text-sm font-bold text-[#002720] dark:text-white group-hover:text-[#173D35] transition-colors">
                Interview Practice
              </div>
              <p className="text-[11px] text-[#616B66] dark:text-[#8D9F95] mt-0.5">
                {interviews.length === 0 ? 'Practice questions' : `${interviews.length} completed`}
              </p>
            </div>
          </Link>

          {/* Tool 4: Career Roadmap */}
          <Link
            to="/roadmap"
            className="bg-white dark:bg-[#1A221F] rounded-xl p-4 sm:p-5 border border-[#E5E3DC] dark:border-[#2D3934] hover:border-[#173D35]/40 transition-colors flex flex-col justify-between space-y-4 group shadow-xs"
          >
            <div className="w-9 h-9 rounded-lg bg-[#DBE6D8] dark:bg-[#203D32] text-[#002720] dark:text-[#A7DFCE] flex items-center justify-center">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <div className="font-serif text-sm font-bold text-[#002720] dark:text-white group-hover:text-[#173D35] transition-colors">
                Career Roadmap
              </div>
              <p className="text-[11px] text-[#616B66] dark:text-[#8D9F95] mt-0.5">
                {progress?.completed_skills?.length
                  ? `${progress.completed_skills.length} skills completed`
                  : roadmaps.length > 0
                  ? `${roadmaps.length} active path`
                  : 'Plan skills'}
              </p>
            </div>
          </Link>

          {/* Tool 5: Portfolio Builder */}
          <Link
            to="/portfolio"
            className="bg-white dark:bg-[#1A221F] rounded-xl p-4 sm:p-5 border border-[#E5E3DC] dark:border-[#2D3934] hover:border-[#173D35]/40 transition-colors flex flex-col justify-between space-y-4 group col-span-2 sm:col-span-1 shadow-xs"
          >
            <div className="w-9 h-9 rounded-lg bg-[#DBE6D8] dark:bg-[#203D32] text-[#002720] dark:text-[#A7DFCE] flex items-center justify-center">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <div className="font-serif text-sm font-bold text-[#002720] dark:text-white group-hover:text-[#173D35] transition-colors">
                Portfolio Builder
              </div>
              <p className="text-[11px] text-[#616B66] dark:text-[#8D9F95] mt-0.5">
                Build &amp; publish
              </p>
            </div>
          </Link>
        </div>
      </div>

      {/* 3. Analytics & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Score Progression or Getting Started */}
        <div className="lg:col-span-7 bg-white dark:bg-[#1A221F] rounded-2xl border border-[#E5E3DC] dark:border-[#2D3934] p-6 space-y-4 shadow-xs">
          {hasRealTrend ? (
            <>
              <div className="flex items-center justify-between border-b border-[#E5E3DC]/80 dark:border-[#2D3934] pb-4">
                <div>
                  <h3 className="font-serif text-base font-bold text-[#002720] dark:text-white">
                    Resume Score History
                  </h3>
                  <p className="text-xs text-[#48534E] dark:text-[#9BAAA3]">
                    Score improvements across your {resumes.length} uploaded revisions
                  </p>
                </div>
                <span className="text-xs font-bold text-[#002720] bg-[#DBE6D8] px-2.5 py-1 rounded-full">
                  Latest: {resumes[0]?.ats_score}/100
                </span>
              </div>

              <div className="h-[220px] w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={realTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DC" />
                    <XAxis
                      dataKey="name"
                      stroke="#616B66"
                      className="text-xs"
                      tickLine={false}
                      axisLine={{ stroke: '#E5E3DC' }}
                    />
                    <YAxis
                      stroke="#616B66"
                      className="text-xs"
                      domain={[0, 100]}
                      tickLine={false}
                      axisLine={{ stroke: '#E5E3DC' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#E5E3DC',
                        borderRadius: '8px',
                        color: '#191C19',
                        fontSize: '12px',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#002720"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#002720' }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="border-b border-[#E5E3DC]/80 dark:border-[#2D3934] pb-4">
                <h3 className="font-serif text-base font-bold text-[#002720] dark:text-white">
                  Getting Started Checklist
                </h3>
                <p className="text-xs text-[#48534E] dark:text-[#9BAAA3]">
                  Complete these three quick steps to get fully set up
                </p>
              </div>

              <div className="space-y-3">
                <Link
                  to="/resume"
                  className="flex items-center justify-between p-3.5 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] hover:bg-[#F7F6F2] dark:hover:bg-[#202925] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      resumes.length > 0 ? 'bg-[#002720] text-white' : 'bg-[#E5E3DC] text-[#616B66]'
                    }`}>
                      {resumes.length > 0 ? '✓' : '1'}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-[#002720] dark:text-white">Check Your Resume</div>
                      <div className="text-[11px] text-[#616B66]">Upload or paste text to see your score</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#616B66]" />
                </Link>

                <Link
                  to="/interview"
                  className="flex items-center justify-between p-3.5 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] hover:bg-[#F7F6F2] dark:hover:bg-[#202925] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      interviews.length > 0 ? 'bg-[#002720] text-white' : 'bg-[#E5E3DC] text-[#616B66]'
                    }`}>
                      {interviews.length > 0 ? '✓' : '2'}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-[#002720] dark:text-white">Practice Interview Questions</div>
                      <div className="text-[11px] text-[#616B66]">Practice realistic questions with instant feedback</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#616B66]" />
                </Link>

                <Link
                  to="/portfolio"
                  className="flex items-center justify-between p-3.5 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] hover:bg-[#F7F6F2] dark:hover:bg-[#202925] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      portfolio ? 'bg-[#002720] text-white' : 'bg-[#E5E3DC] text-[#616B66]'
                    }`}>
                      {portfolio ? '✓' : '3'}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-[#002720] dark:text-white">Build Your Portfolio</div>
                      <div className="text-[11px] text-[#616B66]">Publish a clean portfolio page to share with employers</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#616B66]" />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Right: Recent Activity */}
        <div className="lg:col-span-5 bg-white dark:bg-[#1A221F] rounded-2xl border border-[#E5E3DC] dark:border-[#2D3934] p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-[#E5E3DC]/80 dark:border-[#2D3934] pb-4">
            <h3 className="font-serif text-base font-bold text-[#002720] dark:text-white">
              Recent Activity
            </h3>
            <span className="text-[11px] text-[#616B66] font-medium">
              Real-time sync
            </span>
          </div>

          {timelineItems.length > 0 ? (
            <div className="space-y-3">
              {timelineItems.map((item) => (
                <Link
                  key={item.id}
                  to={item.link}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC]/60 hover:border-[#173D35]/30 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-white dark:bg-[#17201D] border border-[#E5E3DC] flex items-center justify-center shrink-0">
                      {item.type === 'resume' ? (
                        <FileText className="w-4 h-4 text-[#002720] dark:text-[#A7DFCE]" />
                      ) : (
                        <Mic className="w-4 h-4 text-[#C96F50]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#002720] dark:text-white truncate">
                        {item.title}
                      </div>
                      <div className="text-[10px] text-[#616B66]">
                        {new Date(item.date).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold text-[#002720] dark:text-[#A7DFCE] bg-[#DBE6D8] dark:bg-[#233830] px-2 py-0.5 rounded-full">
                      {item.score}/100
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center space-y-3">
              <div className="w-10 h-10 rounded-full bg-[#F7F6F2] mx-auto flex items-center justify-center text-[#616B66]">
                <Clock className="w-5 h-5" />
              </div>
              <p className="text-xs text-[#616B66]">
                No recent activity yet. Start by checking your resume or practicing an interview!
              </p>
              <Link
                to="/resume"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#002720] dark:text-[#A7DFCE] hover:underline"
              >
                <span>Check Resume First</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
