-- ==============================================================================
-- CareerBoost AI — Migration 002: Row Level Security, Realtime & Functions
-- ==============================================================================

-- 1. Enable Row Level Security (RLS) on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolios ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_activities ENABLE ROW LEVEL SECURITY;

-- 2. Clean Drop Existing Policies if re-running
DO $$
BEGIN
  -- Drop existing policies gracefully
  DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
  DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
  DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
  DROP POLICY IF EXISTS "Users can delete own profile" ON profiles;

  DROP POLICY IF EXISTS "Users can view own stats" ON user_stats;
  DROP POLICY IF EXISTS "Users can update own stats" ON user_stats;
  DROP POLICY IF EXISTS "Users can insert own stats" ON user_stats;

  DROP POLICY IF EXISTS "Users can view own resumes" ON resumes;
  DROP POLICY IF EXISTS "Users can insert own resumes" ON resumes;
  DROP POLICY IF EXISTS "Users can update own resumes" ON resumes;
  DROP POLICY IF EXISTS "Users can delete own resumes" ON resumes;

  DROP POLICY IF EXISTS "Users can view own interviews" ON interviews;
  DROP POLICY IF EXISTS "Users can insert own interviews" ON interviews;
  DROP POLICY IF EXISTS "Users can update own interviews" ON interviews;
  DROP POLICY IF EXISTS "Users can delete own interviews" ON interviews;

  DROP POLICY IF EXISTS "Anyone can view jobs" ON jobs;

  DROP POLICY IF EXISTS "Users can view own saved jobs" ON saved_jobs;
  DROP POLICY IF EXISTS "Users can insert own saved jobs" ON saved_jobs;
  DROP POLICY IF EXISTS "Users can delete own saved jobs" ON saved_jobs;

  DROP POLICY IF EXISTS "Users can view own job matches" ON job_matches;
  DROP POLICY IF EXISTS "Users can insert own job matches" ON job_matches;
  DROP POLICY IF EXISTS "Users can delete own job matches" ON job_matches;

  DROP POLICY IF EXISTS "Users can view own roadmaps" ON roadmaps;
  DROP POLICY IF EXISTS "Users can insert own roadmaps" ON roadmaps;
  DROP POLICY IF EXISTS "Users can update own roadmaps" ON roadmaps;
  DROP POLICY IF EXISTS "Users can delete own roadmaps" ON roadmaps;

  DROP POLICY IF EXISTS "Users can view own portfolio" ON portfolios;
  DROP POLICY IF EXISTS "Users can insert own portfolio" ON portfolios;
  DROP POLICY IF EXISTS "Users can update own portfolio" ON portfolios;
  DROP POLICY IF EXISTS "Users can delete own portfolio" ON portfolios;
  DROP POLICY IF EXISTS "Public can view published portfolios" ON portfolios;

  DROP POLICY IF EXISTS "Users can view own progress" ON progress;
  DROP POLICY IF EXISTS "Users can update own progress" ON progress;
  DROP POLICY IF EXISTS "Users can insert own progress" ON progress;

  DROP POLICY IF EXISTS "Users can view own activities" ON user_activities;
  DROP POLICY IF EXISTS "Users can insert own activities" ON user_activities;
END $$;

-- 3. Profiles Policies
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own profile" ON profiles FOR DELETE USING (auth.uid() = user_id);

-- 4. User Stats Policies
CREATE POLICY "Users can view own stats" ON user_stats FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own stats" ON user_stats FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own stats" ON user_stats FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 5. Resumes Policies
CREATE POLICY "Users can view own resumes" ON resumes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own resumes" ON resumes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own resumes" ON resumes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own resumes" ON resumes FOR DELETE USING (auth.uid() = user_id);

-- 6. Interviews Policies
CREATE POLICY "Users can view own interviews" ON interviews FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own interviews" ON interviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own interviews" ON interviews FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own interviews" ON interviews FOR DELETE USING (auth.uid() = user_id);

-- 7. Jobs (Public catalogue)
CREATE POLICY "Anyone can view jobs" ON jobs FOR SELECT USING (true);

-- 8. Saved Jobs Policies
CREATE POLICY "Users can view own saved jobs" ON saved_jobs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own saved jobs" ON saved_jobs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own saved jobs" ON saved_jobs FOR DELETE USING (auth.uid() = user_id);

-- 9. Job Matches Policies
CREATE POLICY "Users can view own job matches" ON job_matches FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own job matches" ON job_matches FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own job matches" ON job_matches FOR DELETE USING (auth.uid() = user_id);

-- 10. Roadmaps Policies
CREATE POLICY "Users can view own roadmaps" ON roadmaps FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own roadmaps" ON roadmaps FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own roadmaps" ON roadmaps FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own roadmaps" ON roadmaps FOR DELETE USING (auth.uid() = user_id);

-- 11. Portfolios Policies (Private CRUD + Public Read for published)
CREATE POLICY "Users can view own portfolio" ON portfolios FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own portfolio" ON portfolios FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own portfolio" ON portfolios FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own portfolio" ON portfolios FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Public can view published portfolios" ON portfolios FOR SELECT USING (published = true);

-- 12. Progress Policies
CREATE POLICY "Users can view own progress" ON progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own progress" ON progress FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own progress" ON progress FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 13. Activities Policies
CREATE POLICY "Users can view own activities" ON user_activities FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own activities" ON user_activities FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 14. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_stats_user_id ON user_stats(user_id);
CREATE INDEX IF NOT EXISTS idx_resumes_user_id ON resumes(user_id);
CREATE INDEX IF NOT EXISTS idx_interviews_user_id ON interviews(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_jobs_user_id ON saved_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_job_matches_user_id ON job_matches(user_id);
CREATE INDEX IF NOT EXISTS idx_roadmaps_user_id ON roadmaps(user_id);
CREATE INDEX IF NOT EXISTS idx_portfolios_slug ON portfolios(slug);
CREATE INDEX IF NOT EXISTS idx_portfolios_user_id ON portfolios(user_id);
CREATE INDEX IF NOT EXISTS idx_progress_user_id ON progress(user_id);
CREATE INDEX IF NOT EXISTS idx_activities_user_id ON user_activities(user_id);
CREATE INDEX IF NOT EXISTS idx_jobs_title ON jobs(title);
CREATE INDEX IF NOT EXISTS idx_jobs_required_skills ON jobs USING GIN(required_skills);

-- 15. Realtime Publication
DO $$
BEGIN
  -- Add tables to supabase_realtime publication for real-time Postgres change broadcast
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE profiles, user_stats, resumes, interviews, saved_jobs, job_matches, roadmaps, portfolios, progress, user_activities;
  EXCEPTION WHEN duplicate_object THEN
    -- Table already in publication
    NULL;
  END;
END $$;

-- 16. Stored Function for Gamification XP Increment
CREATE OR REPLACE FUNCTION increment_xp(user_id UUID, amount INT)
RETURNS VOID AS $$
BEGIN
  INSERT INTO user_stats (user_id, xp, level)
  VALUES (user_id, amount, 1)
  ON CONFLICT (user_id)
  DO UPDATE SET xp = user_stats.xp + amount,
                level = FLOOR((user_stats.xp + amount) / 100) + 1,
                updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 17. Automatic User Profile & Stats Bootstrap Trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, target_role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    'Full Stack Developer'
  )
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_stats (user_id, xp, level)
  VALUES (NEW.id, 50, 1)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
