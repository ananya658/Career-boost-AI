-- ==============================================================================
-- CareerBoost AI — Migration 003: Jobs Seed, Resume Storage & RLS Hardening
-- Safe, idempotent migration: preserves all existing tables and user rows.
-- ==============================================================================

-- 1. Tighten increment_xp to prevent cross-user XP tampering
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

-- 2. Add explicit UPDATE / WITH CHECK policies on user-owned tables
DO $$
BEGIN
  DROP POLICY IF EXISTS "Users can update own resumes" ON resumes;
  CREATE POLICY "Users can update own resumes"
    ON resumes FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

  DROP POLICY IF EXISTS "Users can update own job matches" ON job_matches;
  CREATE POLICY "Users can update own job matches"
    ON job_matches FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

  DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
  CREATE POLICY "Users can update own profile"
    ON profiles FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

  DROP POLICY IF EXISTS "Users can update own stats" ON user_stats;
  CREATE POLICY "Users can update own stats"
    ON user_stats FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

  DROP POLICY IF EXISTS "Users can update own portfolio" ON portfolios;
  CREATE POLICY "Users can update own portfolio"
    ON portfolios FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

  DROP POLICY IF EXISTS "Users can update own roadmaps" ON roadmaps;
  CREATE POLICY "Users can update own roadmaps"
    ON roadmaps FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

  DROP POLICY IF EXISTS "Users can update own progress" ON progress;
  CREATE POLICY "Users can update own progress"
    ON progress FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);
END $$;

-- 3. Create Private Storage Bucket for Uploaded Resumes & User-Scoped Policies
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

-- 4. Seed Starter Job Role Catalog (matches deterministic UUIDs in src/lib/jobsData.ts)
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
