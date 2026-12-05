-- ==============================================================================
-- CareerBoost AI — Supabase Database Schema
-- Version: 3.0.0
-- Complete production schema with Row Level Security (RLS) policies,
-- indexed foreign keys, Realtime subscriptions, and stored procedures.
-- ==============================================================================

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  full_name TEXT DEFAULT '',
  headline TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  target_role TEXT DEFAULT 'Full Stack Developer',
  experience_level TEXT DEFAULT 'Mid-Level',
  skills TEXT[] DEFAULT '{}',
  resume_text TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. User Stats & Gamification Table
CREATE TABLE IF NOT EXISTS user_stats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  xp INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  resumes_analyzed INTEGER DEFAULT 0,
  interviews_completed INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Resumes & ATS Analyses Table
CREATE TABLE IF NOT EXISTS resumes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  target_role TEXT,
  ats_score INTEGER NOT NULL DEFAULT 70,
  missing_skills TEXT[] DEFAULT '{}',
  strengths TEXT[] DEFAULT '{}',
  suggestions TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Interview Simulations Table
CREATE TABLE IF NOT EXISTS interviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  difficulty TEXT DEFAULT 'intermediate',
  category TEXT DEFAULT 'Full Stack',
  score INTEGER,
  questions JSONB NOT NULL DEFAULT '[]',
  answers JSONB NOT NULL DEFAULT '[]',
  feedbacks JSONB DEFAULT '[]',
  suggestions JSONB DEFAULT '[]',
  summary TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Jobs Dataset Table
CREATE TABLE IF NOT EXISTS jobs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  required_skills TEXT[] DEFAULT '{}',
  preferred_skills TEXT[] DEFAULT '{}',
  description TEXT NOT NULL,
  location TEXT DEFAULT 'Remote',
  type TEXT DEFAULT 'Full-time',
  salary_range TEXT DEFAULT '$90,000 - $140,000',
  experience_level TEXT DEFAULT 'Mid-Level',
  url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Saved Job Matches Table
CREATE TABLE IF NOT EXISTS saved_jobs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
  match_score INTEGER DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, job_id)
);

-- 7. Job Match Results Table (Custom Analyses)
CREATE TABLE IF NOT EXISTS job_matches (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  job_title TEXT NOT NULL,
  company TEXT DEFAULT '',
  match_percentage INTEGER DEFAULT 0,
  matching_skills TEXT[] DEFAULT '{}',
  missing_skills TEXT[] DEFAULT '{}',
  recommendations TEXT[] DEFAULT '{}',
  job_description TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Career Roadmaps Table
CREATE TABLE IF NOT EXISTS roadmaps (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  goal TEXT NOT NULL,
  skill_level TEXT DEFAULT 'Intermediate',
  current_skills TEXT[] DEFAULT '{}',
  match_percentage INTEGER DEFAULT 50,
  missing_skills TEXT[] DEFAULT '{}',
  steps JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Portfolios Table
CREATE TABLE IF NOT EXISTS portfolios (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  title TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  skills TEXT[] DEFAULT '{}',
  experience JSONB DEFAULT '[]',
  education JSONB DEFAULT '[]',
  projects JSONB DEFAULT '[]',
  social_links JSONB DEFAULT '{}',
  theme TEXT DEFAULT 'modern',
  published BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. Progress Tracking Table
CREATE TABLE IF NOT EXISTS progress (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  completed_skills TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. User Activity History Table
CREATE TABLE IF NOT EXISTS user_activities (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  details JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==============================================================================
-- Row Level Security (RLS) Policies
-- ==============================================================================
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

DO $$
BEGIN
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

CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own profile" ON profiles FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own stats" ON user_stats FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own stats" ON user_stats FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can insert own stats" ON user_stats FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own resumes" ON resumes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own resumes" ON resumes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own resumes" ON resumes FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own resumes" ON resumes FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own interviews" ON interviews FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own interviews" ON interviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own interviews" ON interviews FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own interviews" ON interviews FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Anyone can view jobs" ON jobs FOR SELECT USING (true);

CREATE POLICY "Users can view own saved jobs" ON saved_jobs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own saved jobs" ON saved_jobs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own saved jobs" ON saved_jobs FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own job matches" ON job_matches FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own job matches" ON job_matches FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own job matches" ON job_matches FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own job matches" ON job_matches FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own roadmaps" ON roadmaps FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own roadmaps" ON roadmaps FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own roadmaps" ON roadmaps FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own roadmaps" ON roadmaps FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own portfolio" ON portfolios FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own portfolio" ON portfolios FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own portfolio" ON portfolios FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own portfolio" ON portfolios FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Public can view published portfolios" ON portfolios FOR SELECT USING (published = true);

CREATE POLICY "Users can view own progress" ON progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own progress" ON progress FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can insert own progress" ON progress FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own activities" ON user_activities FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own activities" ON user_activities FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ==============================================================================
-- Private Storage Bucket for Resumes (User-Scoped Permissions)
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'resumes',
  'resumes',
  false,
  5242880,
  ARRAY['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain']
)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  DROP POLICY IF EXISTS "Users can upload own resumes files" ON storage.objects;
  CREATE POLICY "Users can upload own resumes files"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
      bucket_id = 'resumes'
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  DROP POLICY IF EXISTS "Users can view own resumes files" ON storage.objects;
  CREATE POLICY "Users can view own resumes files"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
      bucket_id = 'resumes'
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  DROP POLICY IF EXISTS "Users can delete own resumes files" ON storage.objects;
  CREATE POLICY "Users can delete own resumes files"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
      bucket_id = 'resumes'
      AND (storage.foldername(name))[1] = auth.uid()::text
    );
END $$;

-- ==============================================================================
-- Stored Procedures & User Bootstrap Trigger
-- ==============================================================================
CREATE OR REPLACE FUNCTION increment_xp(user_id UUID, amount INT)
RETURNS VOID AS $$
BEGIN
  IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM increment_xp.user_id THEN
    RAISE EXCEPTION 'Unauthorized XP modification';
  END IF;

  IF amount < 1 OR amount > 500 THEN
    RAISE EXCEPTION 'XP increment out of allowed range';
  END IF;

  INSERT INTO user_stats (user_id, xp, level)
  VALUES (increment_xp.user_id, amount, FLOOR(amount / 100) + 1)
  ON CONFLICT (user_id)
  DO UPDATE SET xp = user_stats.xp + amount,
                level = FLOOR((user_stats.xp + amount) / 100) + 1,
                updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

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

-- ==============================================================================
-- Realtime Subscriptions Configuration
-- ==============================================================================
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE profiles, user_stats, resumes, interviews, saved_jobs, job_matches, roadmaps, portfolios, progress, user_activities;
  EXCEPTION WHEN duplicate_object THEN
    NULL;
  END;
END $$;

-- ==============================================================================
-- Indexes for High Performance
-- ==============================================================================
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

-- ==============================================================================
-- Curated Initial Jobs Data (deterministic UUIDs matching src/lib/jobsData.ts)
-- ==============================================================================
INSERT INTO public.jobs (id, title, company, required_skills, description, location, type, salary_range, experience_level, url)
VALUES
  ('00000000-0000-4000-8000-000000000101', 'Frontend Developer', 'TechCorp Inc.', ARRAY['React', 'TypeScript', 'CSS', 'HTML', 'JavaScript'], 'Build and maintain interactive web interfaces with strong performance and accessibility.', 'Remote', 'Full-time', '$85,000 - $125,000', 'Mid-Level', NULL),
  ('00000000-0000-4000-8000-000000000102', 'Full Stack Developer', 'StartupXYZ', ARRAY['React', 'Node.js', 'Express', 'MongoDB', 'REST API'], 'Own features end-to-end from UI implementation to backend APIs and deployment.', 'San Francisco, CA', 'Full-time', '$100,000 - $145,000', 'Mid-Level', NULL),
  ('00000000-0000-4000-8000-000000000103', 'Data Analyst', 'DataDriven Co.', ARRAY['Python', 'Pandas', 'SQL', 'Tableau', 'Excel'], 'Analyze product and business data to deliver clear, actionable reports to teams.', 'New York, NY', 'Full-time', '$75,000 - $110,000', 'Entry / Junior Level', NULL),
  ('00000000-0000-4000-8000-000000000104', 'DevOps Engineer', 'CloudTech Solutions', ARRAY['AWS', 'Docker', 'Kubernetes', 'CI/CD', 'Terraform'], 'Design reliable cloud infrastructure and automate release pipelines.', 'Remote', 'Full-time', '$110,000 - $155,000', 'Senior Level', NULL),
  ('00000000-0000-4000-8000-000000000105', 'Backend Developer', 'ServerSide Ltd.', ARRAY['Node.js', 'Express', 'PostgreSQL', 'Redis', 'System Design'], 'Build resilient APIs and data services with strong reliability and monitoring.', 'Remote', 'Full-time', '$95,000 - $140,000', 'Mid-Level', NULL),
  ('00000000-0000-4000-8000-000000000106', 'Machine Learning Engineer', 'AI Innovations', ARRAY['Python', 'TensorFlow', 'PyTorch', 'Scikit-learn', 'SQL'], 'Train and deploy machine learning models for production workflows.', 'Seattle, WA', 'Full-time', '$125,000 - $175,000', 'Senior Level', NULL),
  ('00000000-0000-4000-8000-000000000107', 'UI Engineer', 'DesignTech', ARRAY['React', 'CSS', 'Figma', 'Tailwind CSS', 'Accessibility'], 'Turn design systems into clean, accessible, reusable UI components.', 'Los Angeles, CA', 'Full-time', '$90,000 - $130,000', 'Mid-Level', NULL),
  ('00000000-0000-4000-8000-000000000108', 'Software Engineer Intern', 'BigTech Corp', ARRAY['JavaScript', 'Python', 'Git', 'SQL', 'Problem Solving'], 'Contribute to product features while learning software engineering best practices.', 'Mountain View, CA', 'Internship', '$40 - $55 / hr', 'Entry / Junior Level', NULL),
  ('00000000-0000-4000-8000-000000000109', 'Cloud Architect', 'CloudMasters', ARRAY['AWS', 'Azure', 'Terraform', 'Docker', 'Kubernetes'], 'Design cloud migration plans and scalable distributed infrastructure.', 'Remote', 'Full-time', '$140,000 - $190,000', 'Lead / Staff', NULL),
  ('00000000-0000-4000-8000-000000000110', 'QA Automation Engineer', 'QualityFirst Inc.', ARRAY['Selenium', 'Playwright', 'Jest', 'Cypress', 'CI/CD'], 'Build automated test suites for web applications and API workflows.', 'Chicago, IL', 'Full-time', '$80,000 - $115,000', 'Mid-Level', NULL),
  ('00000000-0000-4000-8000-000000000111', 'Product Analyst', 'ProductVision', ARRAY['SQL', 'Statistics', 'Excel', 'Tableau', 'Communication'], 'Support product decisions with A/B test analysis and clear metric reporting.', 'Boston, MA', 'Full-time', '$80,000 - $115,000', 'Entry / Junior Level', NULL),
  ('00000000-0000-4000-8000-000000000112', 'Senior Frontend Engineer', 'TechGiant', ARRAY['React', 'TypeScript', 'Next.js', 'GraphQL', 'System Design'], 'Lead frontend architecture and mentor engineers building web applications.', 'Remote', 'Full-time', '$135,000 - $180,000', 'Senior Level', NULL),
  ('00000000-0000-4000-8000-000000000113', 'Data Scientist', 'DataLabs', ARRAY['Python', 'Machine Learning', 'Statistics', 'SQL', 'Pandas'], 'Build predictive models and share clear findings with product teams.', 'San Francisco, CA', 'Full-time', '$120,000 - $165,000', 'Mid-Level', NULL),
  ('00000000-0000-4000-8000-000000000114', 'Security Engineer', 'SecureNet', ARRAY['Python', 'AWS', 'Docker', 'Linux', 'System Design'], 'Improve application security and automate vulnerability checks.', 'Washington, DC', 'Full-time', '$125,000 - $170,000', 'Senior Level', NULL),
  ('00000000-0000-4000-8000-000000000115', 'Mobile Developer', 'AppWorks', ARRAY['React Native', 'TypeScript', 'iOS', 'Android', 'REST API'], 'Build fast cross-platform mobile apps for iOS and Android users.', 'Austin, TX', 'Full-time', '$95,000 - $135,000', 'Mid-Level', NULL),
  ('00000000-0000-4000-8000-000000000116', 'Platform Engineer', 'InfraCorp', ARRAY['Linux', 'Docker', 'Kubernetes', 'Terraform', 'GitHub Actions'], 'Maintain internal developer tooling and cloud deployment automation.', 'Denver, CO', 'Full-time', '$120,000 - $160,000', 'Senior Level', NULL),
  ('00000000-0000-4000-8000-000000000117', 'Technical Writer', 'DocuTech', ARRAY['Technical Writing', 'API', 'Markdown', 'Git', 'Communication'], 'Write clear guides and API docs that help developers get started quickly.', 'Remote', 'Full-time', '$75,000 - $105,000', 'Entry / Junior Level', NULL),
  ('00000000-0000-4000-8000-000000000118', 'Database Administrator', 'DataCore', ARRAY['PostgreSQL', 'MySQL', 'MongoDB', 'SQL', 'Performance Tuning'], 'Maintain, tune, and back up production databases safely.', 'Phoenix, AZ', 'Full-time', '$100,000 - $140,000', 'Mid-Level', NULL),
  ('00000000-0000-4000-8000-000000000119', 'MLOps Engineer', 'ModelOps Labs', ARRAY['Python', 'Docker', 'Kubernetes', 'AWS', 'CI/CD'], 'Automate model training pipelines and production model monitoring.', 'Remote', 'Full-time', '$125,000 - $165,000', 'Senior Level', NULL),
  ('00000000-0000-4000-8000-000000000120', 'Business Intelligence Engineer', 'InsightFlow', ARRAY['SQL', 'Power BI', 'Tableau', 'Data Analysis', 'Communication'], 'Create company dashboards and clean reporting pipelines.', 'Atlanta, GA', 'Full-time', '$90,000 - $125,000', 'Mid-Level', NULL),
  ('00000000-0000-4000-8000-000000000121', 'Site Reliability Engineer', 'ScaleOps', ARRAY['Linux', 'AWS', 'Kubernetes', 'Monitoring', 'Automation'], 'Keep production services fast and reliable with monitoring and automation.', 'Remote', 'Full-time', '$125,000 - $170,000', 'Senior Level', NULL),
  ('00000000-0000-4000-8000-000000000122', 'AI Product Engineer', 'PromptForge', ARRAY['Python', 'TypeScript', 'React', 'Node.js', 'System Design'], 'Build practical AI features across frontend interfaces and backend APIs.', 'Remote', 'Full-time', '$115,000 - $160,000', 'Mid-Level', NULL)
ON CONFLICT (id) DO NOTHING;