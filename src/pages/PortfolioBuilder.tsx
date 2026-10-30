import { useEffect, useState } from 'react';
import {
  ExternalLink,
  Loader2,
  Save,
  Plus,
  Trash2,
  Globe,
  Copy,
  Check,
  Eye,
  Github,
  Linkedin,
  Mail,
  Smartphone,
  Monitor,
  GraduationCap,
  Download
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getUserProfile, awardXp, subscribeToUserChanges, logUserActivity } from '../lib/database';
import supabase, { isSupabaseConfigured } from '../lib/supabase';

interface PortfolioProject {
  title: string;
  description: string;
  link?: string;
  github?: string;
  tags?: string;
}

interface WorkExperience {
  role: string;
  company: string;
  duration: string;
  highlights: string;
}

interface EducationItem {
  degree: string;
  institution: string;
  year: string;
}

interface PortfolioData {
  id?: string;
  slug: string;
  name: string;
  headline: string;
  bio: string;
  theme: 'modern' | 'executive' | 'creative' | 'cyber';
  skills: string[];
  projects: PortfolioProject[];
  experience: WorkExperience[];
  education: EducationItem[];
  socialLinks: {
    email: string;
    github?: string;
    linkedin?: string;
    website?: string;
  };
}

export default function PortfolioBuilder() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [theme, setTheme] = useState<'modern' | 'executive' | 'creative' | 'cyber'>('modern');
  const [skillsText, setSkillsText] = useState('');
  const [email, setEmail] = useState('');
  const [github, setGithub] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [website, setWebsite] = useState('');

  const [projects, setProjects] = useState<PortfolioProject[]>([
    {
      title: 'Real-Time SaaS Platform',
      description: 'Engineered full-stack collaborative productivity suite with optimistic UI updates and PostgreSQL backend.',
      link: 'https://example.com/demo',
      github: 'https://github.com/example/saas',
      tags: 'React, TypeScript, Node.js, PostgreSQL'
    }
  ]);

  const [experience, setExperience] = useState<WorkExperience[]>([
    {
      role: 'Full Stack Engineer',
      company: 'TechFlow Systems',
      duration: '2023 - Present',
      highlights: 'Spearheaded migration to Next.js and Tailwind CSS, reducing average page load latency by 45%.'
    }
  ]);

  const [education, setEducation] = useState<EducationItem[]>([
    {
      degree: 'B.S. in Computer Science',
      institution: 'State University',
      year: '2022'
    }
  ]);

  useEffect(() => {
    let isMounted = true;

    const loadPortfolioData = async () => {
      if (!user) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const defaultSlug = `${(user.email ?? 'dev').split('@')[0]}`.toLowerCase().replace(/[^a-z0-9-]/g, '');

        let existingPortfolio: PortfolioData | null = null;

        if (isSupabaseConfigured) {
          const { data } = await supabase
            .from('portfolios')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle();

          if (data) {
            existingPortfolio = {
              id: data.id,
              slug: data.slug,
              name: data.name,
              headline: data.title || '',
              bio: data.bio || '',
              theme: data.theme || 'modern',
              skills: data.skills || [],
              projects: data.projects || [],
              experience: data.experience || [],
              education: data.education || [],
              socialLinks: data.social_links || { email: user.email || '' },
            };
          }
        }

        if (!existingPortfolio) {
          const local = localStorage.getItem(`portfolio_${user.id}`);
          if (local) existingPortfolio = JSON.parse(local) as PortfolioData;
        }

        if (!existingPortfolio) {
          const profile = await getUserProfile(user.id);
          existingPortfolio = {
            slug: defaultSlug,
            name: profile?.full_name || user.email?.split('@')[0] || 'Software Engineer',
            headline: profile?.headline || 'Full Stack Engineer & Problem Solver',
            bio: profile?.bio || 'Building scalable, accessible, and user-first web applications using modern cloud architectures.',
            theme: 'modern',
            skills: profile?.skills?.length ? profile.skills : ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Tailwind CSS'],
            projects: [
              {
                title: 'High-Throughput Analytics Dashboard',
                description: 'Real-time telemetry and charting application handling 50k+ daily events with React and Supabase.',
                link: 'https://example.com',
                github: 'https://github.com',
                tags: 'React, Recharts, TypeScript'
              }
            ],
            experience: [
              {
                role: 'Software Engineer',
                company: 'TechCorp',
                duration: '2023 - Present',
                highlights: 'Designed responsive user interfaces and GraphQL microservices with 99.9% uptime.'
              }
            ],
            education: [
              {
                degree: 'B.S. in Computer Science / Software Engineering',
                institution: 'Tech Institute',
                year: '2023'
              }
            ],
            socialLinks: {
              email: user.email || '',
              github: 'https://github.com',
              linkedin: 'https://linkedin.com',
              website: 'https://example.com'
            }
          };
        }

        if (isMounted && existingPortfolio) {
          setSlug(existingPortfolio.slug);
          setName(existingPortfolio.name);
          setHeadline(existingPortfolio.headline);
          setBio(existingPortfolio.bio);
          setTheme(existingPortfolio.theme || 'modern');
          setSkillsText(existingPortfolio.skills.join(', '));
          setEmail(existingPortfolio.socialLinks.email || user.email || '');
          setGithub(existingPortfolio.socialLinks.github || '');
          setLinkedin(existingPortfolio.socialLinks.linkedin || '');
          setWebsite(existingPortfolio.socialLinks.website || '');
          if (existingPortfolio.projects?.length) setProjects(existingPortfolio.projects);
          if (existingPortfolio.experience?.length) setExperience(existingPortfolio.experience);
          if (existingPortfolio.education?.length) setEducation(existingPortfolio.education);
        }
      } catch (err) {
        console.error('Error loading portfolio:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void loadPortfolioData();

    const unsubscribe = subscribeToUserChanges('portfolios', user?.id || '', () => {
      void loadPortfolioData();
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [user]);

  const handleExportJson = () => {
    const cleanSkills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const dataToExport = {
      slug,
      name,
      headline,
      bio,
      theme,
      skills: cleanSkills,
      projects,
      experience,
      education,
      socialLinks: { email, github, linkedin, website },
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug || 'portfolio'}-profile.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!user) return;

    setSaving(true);
    setStatusMessage(null);

    const cleanSlug = (slug || user.email?.split('@')[0] || 'dev').toLowerCase().replace(/[^a-z0-9-]/g, '');
    const cleanSkills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const portfolioRecord: PortfolioData = {
      slug: cleanSlug,
      name: name.trim() || 'Software Engineer',
      headline: headline.trim(),
      bio: bio.trim(),
      theme,
      skills: cleanSkills,
      projects,
      experience,
      education,
      socialLinks: {
        email: email.trim(),
        github: github.trim() || undefined,
        linkedin: linkedin.trim() || undefined,
        website: website.trim() || undefined,
      },
    };

    localStorage.setItem(`public_portfolio_${cleanSlug}`, JSON.stringify(portfolioRecord));
    localStorage.setItem(`portfolio_${user.id}`, JSON.stringify(portfolioRecord));

    if (isSupabaseConfigured) {
      try {
        await supabase.from('portfolios').upsert(
          {
            user_id: user.id,
            slug: cleanSlug,
            name: portfolioRecord.name,
            title: portfolioRecord.headline,
            bio: portfolioRecord.bio,
            skills: portfolioRecord.skills,
            projects: portfolioRecord.projects,
            experience: portfolioRecord.experience,
            education: portfolioRecord.education,
            social_links: portfolioRecord.socialLinks,
            theme: portfolioRecord.theme,
            published: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );
      } catch (err) {
        console.warn('Supabase portfolio sync error:', err);
      }
    }

    await awardXp(user.id, 60);
    await logUserActivity(user.id, 'portfolio_published', `Published live portfolio at /p/${cleanSlug}`);

    setStatusMessage('Portfolio successfully published & saved!');
    setTimeout(() => setStatusMessage(null), 4000);
    setSaving(false);
  };

  const handleCopyShareLink = () => {
    const fullUrl = `${window.location.origin}/p/${slug}`;
    void navigator.clipboard.writeText(fullUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const addProject = () => {
    setProjects((prev) => [
      ...prev,
      { title: '', description: '', link: '', github: '', tags: '' }
    ]);
  };

  const removeProject = (index: number) => {
    setProjects((prev) => prev.filter((_, idx) => idx !== index));
  };

  const addExperience = () => {
    setExperience((prev) => [
      ...prev,
      { role: '', company: '', duration: '', highlights: '' }
    ]);
  };

  const removeExperience = (index: number) => {
    setExperience((prev) => prev.filter((_, idx) => idx !== index));
  };

  const addEducation = () => {
    setEducation((prev) => [
      ...prev,
      { degree: '', institution: '', year: '' }
    ]);
  };

  const removeEducation = (index: number) => {
    setEducation((prev) => prev.filter((_, idx) => idx !== index));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const publicUrl = `/p/${slug}`;

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto selection:bg-secondary-container selection:text-primary font-body-md">
      {/* Top Header & Publishing Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-primary-container" />
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold">
              Publication Studio
            </span>
          </div>
          <h1 className="font-headline-lg text-2xl sm:text-3xl font-serif text-primary tracking-tight">
            Portfolio Builder
          </h1>
          <p className="font-body-sm text-xs sm:text-sm text-on-surface-variant mt-0.5">
            Structure and present case studies that highlight leadership and measurable outcomes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-lowest hover:bg-surface-container-low text-xs font-mono text-on-surface transition-colors cursor-pointer shadow-2xs"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedLink ? 'Link Copied' : 'Share URL'}
          </button>

          <Link
            to={publicUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-lowest hover:bg-surface-container-low text-on-surface text-xs font-mono transition-colors shadow-2xs"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Live Preview
          </Link>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-lowest hover:bg-surface-container-low text-on-surface text-xs font-mono transition-colors cursor-pointer shadow-2xs"
            title="Download portfolio data as JSON"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave()}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container disabled:opacity-50 transition-colors shadow-xs cursor-pointer"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save & Publish
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-lg bg-secondary-container border border-primary/20 text-primary text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          {statusMessage}
        </div>
      )}

      {/* Editor & Preview Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Form Editor (Stitch Pure White Work Surface) */}
        <div className="lg:col-span-6 space-y-5">
          {/* Identity & Slug Settings */}
          <div className="bg-surface-container-lowest rounded-xl p-5 sm:p-6 border border-outline-variant/30 space-y-4 shadow-sm">
            <h2 className="font-headline-sm text-base font-serif text-primary flex items-center gap-2">
              <Globe className="w-4 h-4 text-primary" />
              Public URL & Theme
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-label-md text-xs font-semibold text-on-surface mb-1.5">
                  Custom URL Slug
                </label>
                <div className="flex items-center rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-2 text-xs">
                  <span className="text-on-surface-variant font-mono">/p/</span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    placeholder="your-name"
                    className="flex-1 bg-transparent font-mono outline-none text-on-surface ml-1"
                  />
                </div>
              </div>

              <div>
                <label className="block font-label-md text-xs font-semibold text-on-surface mb-1.5">
                  Visual Theme Template
                </label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as 'modern' | 'executive' | 'creative' | 'cyber')}
                  className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-2 text-xs text-on-surface font-medium outline-none focus:border-primary focus:bg-surface-container-lowest transition-colors"
                >
                  <option value="modern">Editorial Ivory (Default)</option>
                  <option value="executive">Executive Slate</option>
                  <option value="creative">Creative Forest</option>
                  <option value="cyber">Technical Monospace</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-label-md text-xs font-semibold text-on-surface mb-1.5">
                Full Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Developer"
                className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-3.5 py-2 text-xs text-on-surface outline-none focus:border-primary focus:bg-surface-container-lowest transition-colors"
              />
            </div>

            <div>
              <label className="block font-label-md text-xs font-semibold text-on-surface mb-1.5">
                Professional Headline
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Full Stack Engineer | React, TypeScript, Cloud"
                className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-3.5 py-2 text-xs text-on-surface outline-none focus:border-primary focus:bg-surface-container-lowest transition-colors"
              />
            </div>

            <div>
              <label className="block font-label-md text-xs font-semibold text-on-surface mb-1.5">
                About & Bio Summary
              </label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                placeholder="Tell recruiters and visitors about your technical passion and achievements..."
                className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low p-3 text-xs text-on-surface outline-none focus:border-primary focus:bg-surface-container-lowest resize-none transition-colors leading-relaxed"
              />
            </div>

            <div>
              <label className="block font-label-md text-xs font-semibold text-on-surface mb-1.5">
                Key Skills (Comma Separated)
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="React, TypeScript, Next.js, PostgreSQL, Docker, Tailwind CSS"
                className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-3.5 py-2 text-xs text-on-surface outline-none focus:border-primary focus:bg-surface-container-lowest transition-colors"
              />
            </div>
          </div>

          {/* Featured Projects */}
          <div className="bg-surface-container-lowest rounded-xl p-5 sm:p-6 border border-outline-variant/30 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-headline-sm text-base font-serif text-primary">Featured Projects ({projects.length})</h2>
              <button
                type="button"
                onClick={addProject}
                className="inline-flex items-center gap-1 text-xs text-primary font-semibold hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Project
              </button>
            </div>

            <div className="space-y-3">
              {projects.map((proj, idx) => (
                <div key={idx} className="p-4 rounded-lg bg-surface-container-low border border-outline-variant/30 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-semibold text-primary">Project #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeProject(idx)}
                      className="text-on-surface-variant hover:text-error p-1 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={proj.title}
                    onChange={(e) => {
                      const updated = [...projects];
                      updated[idx].title = e.target.value;
                      setProjects(updated);
                    }}
                    placeholder="Project Name"
                    className="w-full rounded-lg border border-outline-variant/40 bg-surface-container-lowest px-3 py-1.5 text-xs text-on-surface outline-none focus:border-primary"
                  />

                  <textarea
                    value={proj.description}
                    onChange={(e) => {
                      const updated = [...projects];
                      updated[idx].description = e.target.value;
                      setProjects(updated);
                    }}
                    rows={2}
                    placeholder="Brief description of the problem solved, architecture, and impact..."
                    className="w-full rounded-lg border border-outline-variant/40 bg-surface-container-lowest p-2.5 text-xs text-on-surface outline-none resize-none focus:border-primary"
                  />

                  <div className="grid sm:grid-cols-2 gap-2">
                    <input
                      type="url"
                      value={proj.link || ''}
                      onChange={(e) => {
                        const updated = [...projects];
                        updated[idx].link = e.target.value;
                        setProjects(updated);
                      }}
                      placeholder="Live Demo URL (https://...)"
                      className="rounded-lg border border-outline-variant/40 bg-surface-container-lowest px-3 py-1.5 text-xs text-on-surface outline-none focus:border-primary"
                    />
                    <input
                      type="url"
                      value={proj.github || ''}
                      onChange={(e) => {
                        const updated = [...projects];
                        updated[idx].github = e.target.value;
                        setProjects(updated);
                      }}
                      placeholder="GitHub Repository URL"
                      className="rounded-lg border border-outline-variant/40 bg-surface-container-lowest px-3 py-1.5 text-xs text-on-surface outline-none focus:border-primary"
                    />
                  </div>

                  <input
                    type="text"
                    value={proj.tags || ''}
                    onChange={(e) => {
                      const updated = [...projects];
                      updated[idx].tags = e.target.value;
                      setProjects(updated);
                    }}
                    placeholder="Tags (e.g. Next.js, Supabase, Tailwind)"
                    className="w-full rounded-lg border border-outline-variant/40 bg-surface-container-lowest px-3 py-1.5 text-xs text-on-surface outline-none focus:border-primary"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Work Experience */}
          <div className="bg-surface-container-lowest rounded-xl p-5 sm:p-6 border border-outline-variant/30 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-headline-sm text-base font-serif text-primary">Work Experience ({experience.length})</h2>
              <button
                type="button"
                onClick={addExperience}
                className="inline-flex items-center gap-1 text-xs text-primary font-semibold hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Experience
              </button>
            </div>

            <div className="space-y-3">
              {experience.map((exp, idx) => (
                <div key={idx} className="p-4 rounded-lg bg-surface-container-low border border-outline-variant/30 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-semibold text-primary">Experience #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeExperience(idx)}
                      className="text-on-surface-variant hover:text-error p-1 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={exp.role}
                      onChange={(e) => {
                        const updated = [...experience];
                        updated[idx].role = e.target.value;
                        setExperience(updated);
                      }}
                      placeholder="Role Title"
                      className="rounded-lg border border-outline-variant/40 bg-surface-container-lowest px-3 py-1.5 text-xs text-on-surface outline-none focus:border-primary sm:col-span-1"
                    />
                    <input
                      type="text"
                      value={exp.company}
                      onChange={(e) => {
                        const updated = [...experience];
                        updated[idx].company = e.target.value;
                        setExperience(updated);
                      }}
                      placeholder="Company Name"
                      className="rounded-lg border border-outline-variant/40 bg-surface-container-lowest px-3 py-1.5 text-xs text-on-surface outline-none focus:border-primary sm:col-span-1"
                    />
                    <input
                      type="text"
                      value={exp.duration}
                      onChange={(e) => {
                        const updated = [...experience];
                        updated[idx].duration = e.target.value;
                        setExperience(updated);
                      }}
                      placeholder="2022 - Present"
                      className="rounded-lg border border-outline-variant/40 bg-surface-container-lowest px-3 py-1.5 text-xs text-on-surface outline-none focus:border-primary sm:col-span-1"
                    />
                  </div>

                  <textarea
                    value={exp.highlights}
                    onChange={(e) => {
                      const updated = [...experience];
                      updated[idx].highlights = e.target.value;
                      setExperience(updated);
                    }}
                    rows={2}
                    placeholder="Key impact, accomplishments, and technologies used..."
                    className="w-full rounded-lg border border-outline-variant/40 bg-surface-container-lowest p-2.5 text-xs text-on-surface outline-none resize-none focus:border-primary"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Social & Contact Links */}
          <div className="bg-surface-container-lowest rounded-xl p-5 sm:p-6 border border-outline-variant/30 space-y-4 shadow-sm">
            <h2 className="font-headline-sm text-base font-serif text-primary">Social Links & Contact</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Work Email (public contact)"
                className="rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
              />
              <input
                type="url"
                value={github}
                onChange={(e) => setGithub(e.target.value)}
                placeholder="GitHub Profile URL"
                className="rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
              />
              <input
                type="url"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                placeholder="LinkedIn Profile URL"
                className="rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
              />
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="Personal Website URL"
                className="rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Live Responsive Preview Frame */}
        <div className="lg:col-span-6 sticky top-4 space-y-3">
          <div className="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant/30 flex items-center justify-between shadow-sm">
            <span className="font-label-sm text-xs font-semibold text-secondary uppercase tracking-wider flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-primary" /> Live Document Preview
            </span>

            <div className="flex items-center gap-1 bg-surface-container p-1 rounded-lg border border-outline-variant/30">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  previewDevice === 'desktop' ? 'bg-surface-container-lowest text-primary shadow-2xs' : 'text-on-surface-variant'
                }`}
                title="Desktop View"
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  previewDevice === 'mobile' ? 'bg-surface-container-lowest text-primary shadow-2xs' : 'text-on-surface-variant'
                }`}
                title="Mobile View"
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Mock Canvas Container */}
          <div
            className={`mx-auto bg-surface border border-outline-variant/40 rounded-xl overflow-hidden transition-all duration-300 shadow-sm ${
              previewDevice === 'mobile' ? 'max-w-sm' : 'w-full'
            }`}
          >
            <div className="p-6 sm:p-8 space-y-6">
              {/* Profile Card Header */}
              <div className="border-b border-outline-variant/30 pb-5 space-y-2">
                <span className="font-label-sm text-[10px] uppercase tracking-wider text-secondary font-semibold">
                  Verified Candidate Portfolio
                </span>
                <h3 className="font-headline-lg text-2xl font-serif text-primary leading-tight">
                  {name || 'Candidate Name'}
                </h3>
                <p className="font-body-sm text-xs font-medium text-on-surface">
                  {headline || 'Professional Headline'}
                </p>
                <p className="font-body-sm text-xs text-on-surface-variant leading-relaxed">
                  {bio || 'Candidate summary and engineering perspective...'}
                </p>

                {/* Social Badges */}
                <div className="flex flex-wrap gap-2 pt-2">
                  {email && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-primary bg-secondary-container px-2 py-0.5 rounded">
                      <Mail className="w-3 h-3" /> {email}
                    </span>
                  )}
                  {github && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
                      <Github className="w-3 h-3" /> GitHub
                    </span>
                  )}
                  {linkedin && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
                      <Linkedin className="w-3 h-3" /> LinkedIn
                    </span>
                  )}
                </div>
              </div>

              {/* Skills */}
              <div className="space-y-2">
                <span className="font-label-sm text-[10px] uppercase tracking-wider text-secondary font-semibold block">
                  Core Skills
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(skillsText ? skillsText.split(',').map((s) => s.trim()).filter(Boolean) : ['React', 'TypeScript', 'Node.js']).map((s) => (
                    <span key={s} className="px-2.5 py-0.5 rounded-md bg-secondary-container text-primary text-xs font-sans font-medium border border-primary/10">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* Projects Preview */}
              <div className="space-y-3">
                <span className="font-label-sm text-[10px] uppercase tracking-wider text-secondary font-semibold block">
                  Featured Case Studies ({projects.length})
                </span>
                {projects.map((p, idx) => (
                  <div key={idx} className="p-4 rounded-lg bg-surface-container-lowest border border-outline-variant/30 space-y-1.5 shadow-2xs">
                    <h4 className="font-headline-sm text-sm font-serif text-primary font-medium">{p.title || `Project #${idx + 1}`}</h4>
                    <p className="font-body-sm text-xs text-on-surface-variant leading-relaxed">{p.description || 'Project description and quantifiable outcomes...'}</p>
                    {p.tags && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {p.tags.split(',').map((t) => (
                          <span key={t} className="text-[10px] font-mono bg-surface-container text-on-surface-variant px-1.5 py-0.5 rounded">
                            {t.trim()}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Experience Preview */}
              {experience.length > 0 && (
                <div className="space-y-3">
                  <span className="font-label-sm text-[10px] uppercase tracking-wider text-secondary font-semibold block">
                    Career Timeline
                  </span>
                  {experience.map((exp, idx) => (
                    <div key={idx} className="p-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant/30 space-y-1 shadow-2xs">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-primary font-sans">{exp.role || 'Role'} · {exp.company || 'Company'}</span>
                        <span className="text-[10px] font-mono text-on-surface-variant">{exp.duration}</span>
                      </div>
                      <p className="font-body-sm text-xs text-on-surface-variant leading-relaxed">{exp.highlights}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
