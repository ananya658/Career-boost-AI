import type { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import supabase, { isSupabaseConfigured } from './supabase';

// -----------------------------------------------------------------------------
// Database Interfaces
// -----------------------------------------------------------------------------
export interface UserProfile {
  id?: string;
  user_id: string;
  full_name?: string;
  headline?: string;
  bio?: string;
  target_role?: string;
  experience_level?: string;
  skills: string[];
  resume_text: string;
  created_at?: string;
  updated_at?: string;
}

export interface UserStats {
  id?: string;
  user_id: string;
  xp: number;
  level: number;
  resumes_analyzed?: number;
  interviews_completed?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Progress {
  id?: string;
  user_id: string;
  completed_skills: string[];
  created_at?: string;
  updated_at?: string;
}

export interface SavedJobRecord {
  id?: string;
  user_id: string;
  job_id: string;
  match_score?: number;
  notes?: string;
  created_at?: string;
}

export interface JobMatchRecord {
  id: string;
  user_id: string;
  job_title: string;
  company?: string;
  match_percentage: number;
  matching_skills: string[];
  missing_skills: string[];
  recommendations: string[];
  job_description?: string;
  created_at?: string;
}

export interface InterviewRecord {
  id: string;
  user_id: string;
  role: string;
  difficulty: string;
  category: string;
  score: number;
  questions: unknown[];
  answers: unknown[];
  feedbacks?: unknown[];
  suggestions?: unknown[];
  summary?: string;
  created_at?: string;
}

export interface ResumeRecord {
  id: string;
  user_id: string;
  title: string;
  content: string;
  target_role?: string;
  ats_score: number;
  missing_skills?: string[];
  strengths?: string[];
  suggestions?: string[];
  created_at?: string;
}

export interface RoadmapRecord {
  id: string;
  user_id: string;
  goal: string;
  skill_level?: string;
  current_skills?: string[];
  match_percentage?: number;
  missing_skills?: string[];
  steps: unknown[];
  created_at?: string;
  updated_at?: string;
}

export interface PortfolioRecord {
  id?: string;
  user_id: string;
  slug: string;
  name: string;
  title?: string;
  bio?: string;
  skills?: string[];
  experience?: unknown[];
  education?: unknown[];
  projects?: unknown[];
  social_links?: Record<string, string | undefined>;
  theme?: string;
  published?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface UserActivityRecord {
  id: string;
  user_id: string;
  type: string;
  title: string;
  details?: Record<string, unknown>;
  created_at: string;
}

// -----------------------------------------------------------------------------
// Safe local storage helpers (used ONLY for unconfigured/demo environments)
// -----------------------------------------------------------------------------
function isDemoAccount(userId?: string): boolean {
  return !isSupabaseConfigured || !userId || userId === 'demo-user-1';
}

function getLocalItem<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setLocalItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

// -----------------------------------------------------------------------------
// Realtime Subscriptions with Safe Cleanup
// -----------------------------------------------------------------------------
export function subscribeToUserChanges<T extends Record<string, unknown>>(
  table: string,
  userId: string,
  callback: (payload: RealtimePostgresChangesPayload<T>) => void
): () => void {
  if (isDemoAccount(userId)) {
    return () => {};
  }

  const channelName = `realtime_${table}_${userId}_${Math.random().toString(36).slice(2, 7)}`;
  const channel: RealtimeChannel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table,
        filter: `user_id=eq.${userId}`,
      },
      callback
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

// -----------------------------------------------------------------------------
// User Profile Helpers
// -----------------------------------------------------------------------------
export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  if (isDemoAccount(userId)) {
    return getLocalItem<UserProfile | null>(`profile_${userId}`, {
      user_id: userId,
      full_name: '',
      headline: '',
      bio: '',
      target_role: 'Full Stack Developer',
      experience_level: 'Mid-Level',
      skills: ['React', 'TypeScript', 'JavaScript', 'HTML', 'CSS'],
      resume_text: '',
    });
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load profile: ${error.message}`);
  }
  return data;
};

export const upsertUserProfile = async (profile: {
  user_id: string;
  full_name?: string;
  headline?: string;
  bio?: string;
  target_role?: string;
  experience_level?: string;
  skills?: string[];
  resume_text?: string;
}): Promise<UserProfile> => {
  if (isDemoAccount(profile.user_id)) {
    const existing = getLocalItem<UserProfile>(`profile_${profile.user_id}`, {
      user_id: profile.user_id,
      skills: [],
      resume_text: '',
    });
    const updated: UserProfile = { ...existing, ...profile, updated_at: new Date().toISOString() };
    setLocalItem(`profile_${profile.user_id}`, updated);
    return updated;
  }

  const { data: existingDb } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', profile.user_id)
    .maybeSingle();

  const { data, error } = await supabase
    .from('profiles')
    .upsert(
      {
        user_id: profile.user_id,
        full_name: profile.full_name ?? existingDb?.full_name ?? '',
        headline: profile.headline ?? existingDb?.headline ?? '',
        bio: profile.bio ?? existingDb?.bio ?? '',
        target_role: profile.target_role ?? existingDb?.target_role ?? 'Full Stack Developer',
        experience_level: profile.experience_level ?? existingDb?.experience_level ?? 'Mid-Level',
        skills: profile.skills ?? existingDb?.skills ?? [],
        resume_text: profile.resume_text ?? existingDb?.resume_text ?? '',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .select('*')
    .single();

  if (error) {
    throw new Error(`Could not save profile: ${error.message}`);
  }
  return data;
};

// -----------------------------------------------------------------------------
// User Progress & Stats Helpers
// -----------------------------------------------------------------------------
export const getUserProgress = async (userId: string): Promise<Progress | null> => {
  if (isDemoAccount(userId)) {
    return getLocalItem<Progress | null>(`progress_${userId}`, null);
  }

  const { data, error } = await supabase
    .from('progress')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load learning progress: ${error.message}`);
  }
  return data;
};

export const upsertUserProgress = async (progress: {
  user_id: string;
  completed_skills: string[];
}): Promise<Progress> => {
  const updated: Progress = {
    user_id: progress.user_id,
    completed_skills: progress.completed_skills,
    updated_at: new Date().toISOString(),
  };

  if (isDemoAccount(progress.user_id)) {
    setLocalItem(`progress_${progress.user_id}`, updated);
    return updated;
  }

  const { data, error } = await supabase
    .from('progress')
    .upsert(
      {
        user_id: progress.user_id,
        completed_skills: progress.completed_skills,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .select('*')
    .single();

  if (error) {
    throw new Error(`Could not save learning progress: ${error.message}`);
  }
  return data;
};

export const getUserStats = async (userId: string): Promise<UserStats> => {
  const defaultStats: UserStats = { user_id: userId, xp: 0, level: 1, resumes_analyzed: 0, interviews_completed: 0 };
  if (isDemoAccount(userId)) {
    return getLocalItem<UserStats>(`stats_${userId}`, defaultStats);
  }

  const { data, error } = await supabase
    .from('user_stats')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.warn('Could not load user stats:', error.message);
    return defaultStats;
  }
  return data || defaultStats;
};

export const awardXp = async (userId: string, amount: number): Promise<UserStats> => {
  const safeAmount = Math.max(1, Math.min(500, Math.round(amount)));
  const current = await getUserStats(userId);
  const newXp = (current.xp || 0) + safeAmount;
  const newLevel = Math.floor(newXp / 100) + 1;
  const updated: UserStats = {
    user_id: userId,
    xp: newXp,
    level: newLevel,
    resumes_analyzed: current.resumes_analyzed ?? 0,
    interviews_completed: current.interviews_completed ?? 0,
    updated_at: new Date().toISOString(),
  };

  if (isDemoAccount(userId)) {
    setLocalItem(`stats_${userId}`, updated);
    return updated;
  }

  const { error: rpcError } = await supabase.rpc('increment_xp', {
    user_id: userId,
    amount: safeAmount,
  });

  if (!rpcError) {
    return await getUserStats(userId);
  }

  const { data, error } = await supabase
    .from('user_stats')
    .upsert(
      {
        user_id: userId,
        xp: newXp,
        level: newLevel,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .select('*')
    .single();

  if (error) {
    console.warn('Could not update XP:', error.message);
    return current;
  }
  return data as UserStats;
};

// -----------------------------------------------------------------------------
// Saved Jobs & Custom Matches
// -----------------------------------------------------------------------------
export const getSavedJobs = async (userId: string): Promise<string[]> => {
  if (isDemoAccount(userId)) {
    return getLocalItem<string[]>(`saved_jobs_${userId}`, []);
  }

  const { data, error } = await supabase
    .from('saved_jobs')
    .select('job_id')
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Could not load saved jobs: ${error.message}`);
  }
  return (data || []).map((item) => item.job_id);
};

export const toggleSaveJob = async (
  userId: string,
  jobId: string,
  matchScore?: number
): Promise<{ saved: boolean }> => {
  if (isDemoAccount(userId)) {
    const localSaved = getLocalItem<string[]>(`saved_jobs_${userId}`, []);
    const exists = localSaved.includes(jobId);
    const next = exists ? localSaved.filter((id) => id !== jobId) : [...localSaved, jobId];
    setLocalItem(`saved_jobs_${userId}`, next);
    return { saved: !exists };
  }

  const { data: existingRow, error: checkError } = await supabase
    .from('saved_jobs')
    .select('id')
    .eq('user_id', userId)
    .eq('job_id', jobId)
    .maybeSingle();

  if (checkError) {
    throw new Error(`Could not check saved job status: ${checkError.message}`);
  }

  if (existingRow) {
    const { error: delError } = await supabase
      .from('saved_jobs')
      .delete()
      .eq('user_id', userId)
      .eq('job_id', jobId);
    if (delError) throw new Error(`Could not remove saved job: ${delError.message}`);
    return { saved: false };
  }

  const { error: insError } = await supabase
    .from('saved_jobs')
    .insert({ user_id: userId, job_id: jobId, match_score: matchScore ?? 0 });
  if (insError) throw new Error(`Could not save job: ${insError.message}`);
  return { saved: true };
};

export const getSavedJobMatches = async (userId: string): Promise<JobMatchRecord[]> => {
  if (isDemoAccount(userId)) {
    return getLocalItem<JobMatchRecord[]>(`job_matches_${userId}`, []);
  }

  const { data, error } = await supabase
    .from('job_matches')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Could not load past job matches: ${error.message}`);
  }
  return (data || []) as JobMatchRecord[];
};

export const saveJobMatch = async (
  userId: string,
  match: Omit<JobMatchRecord, 'user_id'>
): Promise<JobMatchRecord> => {
  const fullRecord: JobMatchRecord = {
    ...match,
    user_id: userId,
    created_at: match.created_at || new Date().toISOString(),
  };

  if (isDemoAccount(userId)) {
    const localList = getLocalItem<JobMatchRecord[]>(`job_matches_${userId}`, []);
    const updatedList = [fullRecord, ...localList.filter((m) => m.id !== fullRecord.id)].slice(0, 30);
    setLocalItem(`job_matches_${userId}`, updatedList);
    return fullRecord;
  }

  const { data, error } = await supabase
    .from('job_matches')
    .insert(fullRecord)
    .select('*')
    .single();

  if (error) {
    throw new Error(`Could not save job match: ${error.message}`);
  }
  return data as JobMatchRecord;
};

export const deleteJobMatch = async (userId: string, id: string): Promise<void> => {
  if (isDemoAccount(userId)) {
    const localList = getLocalItem<JobMatchRecord[]>(`job_matches_${userId}`, []);
    setLocalItem(`job_matches_${userId}`, localList.filter((m) => m.id !== id));
    return;
  }

  const { error } = await supabase.from('job_matches').delete().eq('id', id).eq('user_id', userId);
  if (error) {
    throw new Error(`Could not delete job match: ${error.message}`);
  }
};

// -----------------------------------------------------------------------------
// Interview History
// -----------------------------------------------------------------------------
export const getSavedInterviews = async (userId: string): Promise<InterviewRecord[]> => {
  if (isDemoAccount(userId)) {
    return getLocalItem<InterviewRecord[]>(`interviews_${userId}`, []);
  }

  const { data, error } = await supabase
    .from('interviews')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Could not load past interviews: ${error.message}`);
  }
  return (data || []) as InterviewRecord[];
};

export const saveInterviewRecord = async (
  userId: string,
  record: Omit<InterviewRecord, 'user_id'>
): Promise<InterviewRecord> => {
  const fullRecord: InterviewRecord = {
    ...record,
    user_id: userId,
    created_at: record.created_at || new Date().toISOString(),
  };

  if (isDemoAccount(userId)) {
    const localList = getLocalItem<InterviewRecord[]>(`interviews_${userId}`, []);
    const updatedList = [fullRecord, ...localList.filter((r) => r.id !== fullRecord.id)].slice(0, 30);
    setLocalItem(`interviews_${userId}`, updatedList);
    await awardXp(userId, 80);
    return fullRecord;
  }

  const { data, error } = await supabase
    .from('interviews')
    .insert(fullRecord)
    .select('*')
    .single();

  if (error) {
    throw new Error(`Could not save interview session: ${error.message}`);
  }

  await awardXp(userId, 80);
  return data as InterviewRecord;
};

// -----------------------------------------------------------------------------
// Resume Analyses History
// -----------------------------------------------------------------------------
export const getSavedResumes = async (userId: string): Promise<ResumeRecord[]> => {
  if (isDemoAccount(userId)) {
    return getLocalItem<ResumeRecord[]>(`resumes_${userId}`, []);
  }

  const { data, error } = await supabase
    .from('resumes')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Could not load saved resume checks: ${error.message}`);
  }
  return (data || []) as ResumeRecord[];
};

export const saveResumeRecord = async (
  userId: string,
  record: Omit<ResumeRecord, 'user_id'>
): Promise<ResumeRecord> => {
  const fullRecord: ResumeRecord = {
    ...record,
    user_id: userId,
    created_at: record.created_at || new Date().toISOString(),
  };

  if (isDemoAccount(userId)) {
    const localList = getLocalItem<ResumeRecord[]>(`resumes_${userId}`, []);
    const updatedList = [fullRecord, ...localList.filter((r) => r.id !== fullRecord.id)].slice(0, 20);
    setLocalItem(`resumes_${userId}`, updatedList);
    await awardXp(userId, 50);
    return fullRecord;
  }

  const { data, error } = await supabase
    .from('resumes')
    .insert(fullRecord)
    .select('*')
    .single();

  if (error) {
    throw new Error(`Could not save resume report: ${error.message}`);
  }

  await awardXp(userId, 50);
  return data as ResumeRecord;
};

export const deleteResumeRecord = async (userId: string, id: string): Promise<void> => {
  if (isDemoAccount(userId)) {
    const localList = getLocalItem<ResumeRecord[]>(`resumes_${userId}`, []);
    setLocalItem(
      `resumes_${userId}`,
      localList.filter((r) => r.id !== id)
    );
    return;
  }

  const { error } = await supabase.from('resumes').delete().eq('id', id).eq('user_id', userId);
  if (error) {
    throw new Error(`Could not delete resume report: ${error.message}`);
  }
};

// -----------------------------------------------------------------------------
// Career Roadmaps CRUD
// -----------------------------------------------------------------------------
export const getSavedRoadmaps = async (userId: string): Promise<RoadmapRecord[]> => {
  if (isDemoAccount(userId)) {
    return getLocalItem<RoadmapRecord[]>(`roadmaps_${userId}`, []);
  }

  const { data, error } = await supabase
    .from('roadmaps')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Could not load saved roadmaps: ${error.message}`);
  }
  return (data || []) as RoadmapRecord[];
};

export const saveRoadmapRecord = async (
  userId: string,
  record: Omit<RoadmapRecord, 'user_id'>
): Promise<RoadmapRecord> => {
  const fullRecord: RoadmapRecord = {
    ...record,
    user_id: userId,
    created_at: record.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (isDemoAccount(userId)) {
    const localList = getLocalItem<RoadmapRecord[]>(`roadmaps_${userId}`, []);
    const updatedList = [fullRecord, ...localList.filter((r) => r.id !== fullRecord.id)].slice(0, 10);
    setLocalItem(`roadmaps_${userId}`, updatedList);
    await awardXp(userId, 30);
    return fullRecord;
  }

  const { data, error } = await supabase.from('roadmaps').insert(fullRecord).select().single();
  if (error) {
    throw new Error(`Could not save roadmap: ${error.message}`);
  }

  await awardXp(userId, 30);
  return data as RoadmapRecord;
};

export const updateRoadmapRecord = async (
  userId: string,
  id: string,
  updates: Partial<RoadmapRecord>
): Promise<RoadmapRecord | null> => {
  if (isDemoAccount(userId)) {
    const localList = getLocalItem<RoadmapRecord[]>(`roadmaps_${userId}`, []);
    let result: RoadmapRecord | null = null;
    const nextList = localList.map((r) => {
      if (r.id === id) {
        result = { ...r, ...updates, updated_at: new Date().toISOString() };
        return result;
      }
      return r;
    });
    setLocalItem(`roadmaps_${userId}`, nextList);
    return result;
  }

  const { data, error } = await supabase
    .from('roadmaps')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) {
    throw new Error(`Could not update roadmap progress: ${error.message}`);
  }
  return (data as RoadmapRecord) || null;
};

export const deleteRoadmapRecord = async (userId: string, id: string): Promise<void> => {
  if (isDemoAccount(userId)) {
    const localList = getLocalItem<RoadmapRecord[]>(`roadmaps_${userId}`, []);
    setLocalItem(`roadmaps_${userId}`, localList.filter((r) => r.id !== id));
    return;
  }

  const { error } = await supabase.from('roadmaps').delete().eq('id', id).eq('user_id', userId);
  if (error) {
    throw new Error(`Could not delete roadmap: ${error.message}`);
  }
};

// -----------------------------------------------------------------------------
// Portfolios CRUD
// -----------------------------------------------------------------------------
export const getUserPortfolio = async (userId: string): Promise<PortfolioRecord | null> => {
  if (isDemoAccount(userId)) {
    return getLocalItem<PortfolioRecord | null>(`portfolio_${userId}`, null);
  }

  const { data, error } = await supabase
    .from('portfolios')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load portfolio: ${error.message}`);
  }
  return (data as PortfolioRecord) || null;
};

export const saveUserPortfolio = async (
  userId: string,
  portfolio: Omit<PortfolioRecord, 'user_id'>
): Promise<PortfolioRecord> => {
  const fullRecord: PortfolioRecord = {
    ...portfolio,
    user_id: userId,
    updated_at: new Date().toISOString(),
  };

  if (isDemoAccount(userId)) {
    setLocalItem(`portfolio_${userId}`, fullRecord);
    setLocalItem(`public_portfolio_${portfolio.slug}`, fullRecord);
    await awardXp(userId, 40);
    return fullRecord;
  }

  const { data, error } = await supabase
    .from('portfolios')
    .upsert(fullRecord, { onConflict: 'user_id' })
    .select()
    .single();

  if (error) {
    throw new Error(`Could not save portfolio: ${error.message}`);
  }

  await awardXp(userId, 40);
  return data as PortfolioRecord;
};

// -----------------------------------------------------------------------------
// User Activity Logging
// -----------------------------------------------------------------------------
export const logUserActivity = async (
  userId: string,
  type: string,
  title: string,
  details: Record<string, unknown> = {}
): Promise<void> => {
  const activity: UserActivityRecord = {
    id: crypto.randomUUID(),
    user_id: userId,
    type,
    title,
    details,
    created_at: new Date().toISOString(),
  };

  if (isDemoAccount(userId)) {
    const localActivities = getLocalItem<UserActivityRecord[]>(`activities_${userId}`, []);
    setLocalItem(`activities_${userId}`, [activity, ...localActivities].slice(0, 30));
    return;
  }

  const { error } = await supabase.from('user_activities').insert(activity);
  if (error) {
    console.warn('Could not log activity:', error.message);
  }
};

// -----------------------------------------------------------------------------
// Utilities
// -----------------------------------------------------------------------------
export function mergeUniqueSkills(...skillGroups: string[][]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];

  for (const group of skillGroups) {
    if (!group) continue;
    for (const skill of group) {
      if (!skill) continue;
      const normalized = skill.trim().toLowerCase();
      if (!normalized || seen.has(normalized)) continue;
      seen.add(normalized);
      merged.push(skill.trim());
    }
  }

  return merged;
}
