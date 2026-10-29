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
  Clock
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
      <div className="space-y-6 animate-pulse max-w-5xl mx-auto">
        <div className="h-16 bg-white border border-[#E5E3DC] rounded-sm" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-[#E5E3DC] rounded-sm" />
          ))}
        </div>
        <div className="h-64 bg-white border border-[#E5E3DC] rounded-sm" />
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
        description: 'Upload your resume to extract your tech stack and uncover high-frequency skill gaps.',
        cta: 'Scan Resume',
        link: '/resume',
        icon: FileText,
      };
    }
    if (interviews.length === 0) {
      return {
        title: 'Complete your first timed Mock Interview',
        description: `Practice 3 realistic questions for ${targetRole} with instant STAR feedback.`,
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
    <div className="space-y-6 pb-12 max-w-5xl mx-auto selection:bg-[#DCE7D9] selection:text-[#173D35]">
      {/* 1. Header & Primary Recommended Action */}
      <div className="bg-white rounded-md border border-[#E5E3DC] p-6 sm:p-7 space-y-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E3DC] pb-5">
          <div className="space-y-1">
            <span className="px-2.5 py-0.5 rounded-sm bg-[#DCE7D9] text-[#173D35] font-mono text-[11px] font-semibold uppercase tracking-wider inline-block">
              Workspace Overview
            </span>
            <h1 className="text-2xl sm:text-3xl font-serif text-[#20231F]">
              Welcome back, {displayName}.
            </h1>
            <p className="text-xs sm:text-sm text-[#6B726C]">
              Target Track: <span className="font-semibold text-[#20231F]">{targetRole}</span> • Level {stats.level} ({stats.xp} XP)
            </p>
          </div>

          <Link
            to="/settings"
            className="text-xs font-mono text-[#6B726C] hover:text-[#173D35] self-start sm:self-auto py-1.5 px-3 rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] hover:bg-white transition-colors"
          >
            Edit Preferences →
          </Link>
        </div>

        {/* Highlighted Next Action Banner */}
        <div className="rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-sm bg-[#173D35] text-white flex items-center justify-center shrink-0">
              <NextActionIcon className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] font-mono uppercase tracking-wider font-semibold text-[#173D35]">
                Next Recommended Step
              </span>
              <h2 className="text-base font-serif text-[#20231F]">
                {nextAction.title}
              </h2>
              <p className="text-xs text-[#6B726C] max-w-xl">
                {nextAction.description}
              </p>
            </div>
          </div>

          <Link
            to={nextAction.link}
            className="px-4 py-2 rounded-sm bg-[#173D35] text-white text-xs font-medium hover:bg-[#0F2923] transition-all shadow-xs inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            {nextAction.cta}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* 2. Quick Access to Core Tools */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono uppercase tracking-wider text-[#6B726C] font-semibold">
            Core Instruments
          </span>
          <span className="text-xs font-mono text-[#6B726C]">
            5 Modules Integrated
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {/* Tool 1 */}
          <Link
            to="/resume"
            className="bg-white rounded-md p-4 border border-[#E5E3DC] hover:border-[#173D35] transition-colors flex flex-col justify-between space-y-3 group shadow-xs"
          >
            <div className="w-8 h-8 rounded-sm bg-[#DCE7D9] text-[#173D35] flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="font-serif text-sm text-[#20231F] group-hover:text-[#173D35] transition-colors">
                Resume Analyzer
              </div>
              <p className="text-[11px] font-mono text-[#6B726C] mt-0.5">
                {resumes.length === 0 ? 'Not yet scanned' : `${resumes.length} recorded`}
              </p>
            </div>
          </Link>

          {/* Tool 2 */}
          <Link
            to="/interview"
            className="bg-white rounded-md p-4 border border-[#E5E3DC] hover:border-[#173D35] transition-colors flex flex-col justify-between space-y-3 group shadow-xs"
          >
            <div className="w-8 h-8 rounded-sm bg-[#DCE7D9] text-[#173D35] flex items-center justify-center">
              <Mic className="w-4 h-4" />
            </div>
            <div>
              <div className="font-serif text-sm text-[#20231F] group-hover:text-[#173D35] transition-colors">
                Interview Simulator
              </div>
              <p className="text-[11px] font-mono text-[#6B726C] mt-0.5">
                {interviews.length === 0 ? '0 completed' : `${interviews.length} completed`}
              </p>
            </div>
          </Link>

          {/* Tool 3 */}
          <Link
            to="/jobs"
            className="bg-white rounded-md p-4 border border-[#E5E3DC] hover:border-[#173D35] transition-colors flex flex-col justify-between space-y-3 group shadow-xs"
          >
            <div className="w-8 h-8 rounded-sm bg-[#DCE7D9] text-[#173D35] flex items-center justify-center">
              <Crosshair className="w-4 h-4" />
            </div>
            <div>
              <div className="font-serif text-sm text-[#20231F] group-hover:text-[#173D35] transition-colors">
                Job Matcher
              </div>
              <p className="text-[11px] font-mono text-[#6B726C] mt-0.5">
                {savedJobs.length === 0 ? 'Browse positions' : `${savedJobs.length} saved`}
              </p>
            </div>
          </Link>

          {/* Tool 4 */}
          <Link
            to="/roadmap"
            className="bg-white rounded-md p-4 border border-[#E5E3DC] hover:border-[#173D35] transition-colors flex flex-col justify-between space-y-3 group shadow-xs"
          >
            <div className="w-8 h-8 rounded-sm bg-[#DCE7D9] text-[#173D35] flex items-center justify-center">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <div className="font-serif text-sm text-[#20231F] group-hover:text-[#173D35] transition-colors">
                Career Roadmap
              </div>
              <p className="text-[11px] font-mono text-[#6B726C] mt-0.5">
                {roadmaps.length > 0
                  ? `${roadmaps.length} active roadmap${roadmaps.length > 1 ? 's' : ''}`
                  : `${progress?.completed_skills?.length || 0} skills verified`}
              </p>
            </div>
          </Link>

          {/* Tool 5 */}
          <Link
            to="/portfolio"
            className="bg-white rounded-md p-4 border border-[#E5E3DC] hover:border-[#173D35] transition-colors flex flex-col justify-between space-y-3 group col-span-2 sm:col-span-1 shadow-xs"
          >
            <div className="w-8 h-8 rounded-sm bg-[#DCE7D9] text-[#173D35] flex items-center justify-center">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <div className="font-serif text-sm text-[#20231F] group-hover:text-[#173D35] transition-colors">
                Portfolio Builder
              </div>
              <p className="text-[11px] font-mono text-[#6B726C] mt-0.5">
                Ready to deploy
              </p>
            </div>
          </Link>
        </div>
      </div>

      {/* 3. Analytics & Recent Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Real Progress or Clean Setup Guide */}
        <div className="lg:col-span-7 bg-white rounded-md border border-[#E5E3DC] p-6 space-y-4 shadow-xs">
          {hasRealTrend ? (
            <>
              <div className="flex items-center justify-between border-b border-[#E5E3DC] pb-3">
                <div>
                  <h3 className="font-serif text-base text-[#20231F]">
                    ATS Score Trajectory
                  </h3>
                  <p className="text-xs text-[#6B726C]">
                    Progression across your {resumes.length} uploaded revisions
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-[#173D35]">
                  Latest: {resumes[0]?.ats_score}%
                </span>
              </div>

              <div className="h-[220px] w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={realTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DC" />
                    <XAxis
                      dataKey="name"
                      stroke="#6B726C"
                      className="text-xs font-mono"
                      tickLine={false}
                      axisLine={{ stroke: '#E5E3DC' }}
                    />
                    <YAxis
                      stroke="#6B726C"
                      className="text-xs font-mono"
                      domain={[0, 100]}
                      tickLine={false}
                      axisLine={{ stroke: '#E5E3DC' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E5E3DC',
                        borderRadius: '4px',
                        color: '#20231F',
                        fontSize: '12px',
                        fontFamily: 'monospace',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#173D35"
                      strokeWidth={2}
                      dot={{ r: 4, fill: '#173D35' }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="border-b border-[#E5E3DC] pb-3">
                <h3 className="font-serif text-base text-[#20231F]">
                  Getting Started Checklist
                </h3>
                <p className="text-xs text-[#6B726C]">
                  Follow the structured sequence to build your verified application profile
                </p>
              </div>

              <div className="space-y-2.5">
                <div className={`p-3.5 rounded-sm border flex items-center justify-between text-xs ${
                  resumes.length > 0 ? 'bg-[#F7F5F0] border-[#E5E3DC] text-[#6B726C]' : 'bg-white border-[#173D35]/30 text-[#20231F]'
                }`}>
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className={`w-4 h-4 ${resumes.length > 0 ? 'text-[#173D35]' : 'text-[#6B726C]'}`} />
                    <span className="font-medium">1. Scan & Benchmark Resume</span>
                  </div>
                  <Link to="/resume" className="text-xs font-semibold text-[#173D35] hover:underline">
                    {resumes.length > 0 ? 'View' : 'Start →'}
                  </Link>
                </div>

                <div className={`p-3.5 rounded-sm border flex items-center justify-between text-xs ${
                  interviews.length > 0 ? 'bg-[#F7F5F0] border-[#E5E3DC] text-[#6B726C]' : 'bg-white border-[#E5E3DC] text-[#20231F]'
                }`}>
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className={`w-4 h-4 ${interviews.length > 0 ? 'text-[#173D35]' : 'text-[#6B726C]'}`} />
                    <span className="font-medium">2. Complete 1 Mock Interview Session</span>
                  </div>
                  <Link to="/interview" className="text-xs font-semibold text-[#173D35] hover:underline">
                    {interviews.length > 0 ? 'View' : 'Start →'}
                  </Link>
                </div>

                <div className="p-3.5 rounded-sm border border-[#E5E3DC] bg-white flex items-center justify-between text-xs text-[#20231F]">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#6B726C]" />
                    <span className="font-medium">3. Publish Verified Recruiter Portfolio</span>
                  </div>
                  <Link to="/portfolio" className="text-xs font-semibold text-[#173D35] hover:underline">
                    Build →
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Genuine Activity Feed */}
        <div className="lg:col-span-5 bg-white rounded-md border border-[#E5E3DC] p-6 flex flex-col space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-[#E5E3DC] pb-3">
            <h3 className="font-serif text-base text-[#20231F]">
              Recent Activity
            </h3>
            <span className="text-xs font-mono text-[#6B726C]">
              {timelineItems.length} records
            </span>
          </div>

          <div className="flex-1 space-y-2.5">
            {timelineItems.length > 0 ? (
              timelineItems.map((item) => (
                <Link
                  key={item.id}
                  to={item.link}
                  className="flex items-start justify-between gap-3 p-3 rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] hover:bg-white transition-colors group"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-6 h-6 rounded-sm bg-white border border-[#E5E3DC] flex items-center justify-center shrink-0 mt-0.5">
                      {item.type === 'resume' ? (
                        <FileText className="w-3.5 h-3.5 text-[#173D35]" />
                      ) : (
                        <Mic className="w-3.5 h-3.5 text-[#173D35]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#20231F] truncate group-hover:text-[#173D35] transition-colors">
                        {item.title}
                      </p>
                      <span className="text-[10px] font-mono text-[#6B726C]">
                        {new Date(item.date).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <span className="font-mono text-xs font-bold text-[#173D35] shrink-0">
                    {item.score}%
                  </span>
                </Link>
              ))
            ) : (
              <div className="py-8 flex flex-col items-center justify-center text-center text-[#6B726C] space-y-2">
                <Clock className="w-6 h-6 text-[#6B726C]/60" />
                <p className="text-xs">No activity logged yet.</p>
                <p className="text-[11px] text-[#6B726C] max-w-xs">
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
