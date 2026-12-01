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
  Github,
  Linkedin,
  Mail,
  Smartphone,
  Monitor,
  GraduationCap,
  Download,
  Briefcase,
  AlertCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getUserProfile,
  getUserPortfolio,
  saveUserPortfolio,
  subscribeToUserChanges,
  logUserActivity
} from '../lib/database';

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
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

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
      title: 'Collaborative Task Workspace',
      description: 'Built a full-stack collaborative productivity web application with real-time updates and PostgreSQL backend.',
      link: '',
      github: '',
      tags: 'React, TypeScript, Node.js, PostgreSQL'
    }
  ]);

  const [experience, setExperience] = useState<WorkExperience[]>([
    {
      role: 'Software Engineer',
      company: 'TechFlow Systems',
      duration: '2023 - Present',
      highlights: 'Built responsive client web applications with React and Tailwind CSS, improving page load speed by 35%.'
    }
  ]);

  const [education, setEducation] = useState<EducationItem[]>([
    {
      degree: 'B.S. in Computer Science',
      institution: 'State University',
      year: '2023'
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
        const dbPortfolio = await getUserPortfolio(user.id);

        if (dbPortfolio) {
          existingPortfolio = {
            id: dbPortfolio.id,
            slug: dbPortfolio.slug,
            name: dbPortfolio.name,
            headline: dbPortfolio.title || '',
            bio: dbPortfolio.bio || '',
            theme: (dbPortfolio.theme as PortfolioData['theme']) || 'modern',
            skills: dbPortfolio.skills || [],
            projects: (dbPortfolio.projects as PortfolioProject[]) || [],
            experience: (dbPortfolio.experience as WorkExperience[]) || [],
            education: (dbPortfolio.education as EducationItem[]) || [],
            socialLinks: (dbPortfolio.social_links as PortfolioData['socialLinks']) || { email: user.email || '' },
          };
        }

        if (!existingPortfolio) {
          const profile = await getUserProfile(user.id);
          const initialName =
            profile?.full_name ||
            (user.user_metadata?.full_name as string) ||
            (user.user_metadata?.name as string) ||
            defaultSlug;

          existingPortfolio = {
            slug: defaultSlug,
            name: initialName,
            headline: profile?.headline || 'Full Stack Developer',
            bio: profile?.bio || 'Software developer focused on building clean, user-friendly web applications.',
            theme: 'modern',
            skills: profile?.skills || ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
            projects: [
              {
                title: 'Real-Time Web Application',
                description: 'Full-stack application built with React, TypeScript, and modern backend services.',
                link: '',
                github: '',
                tags: 'React, TypeScript, Node.js'
              }
            ],
            experience: [
              {
                role: 'Software Developer',
                company: 'Tech Solutions',
                duration: '2023 - Present',
                highlights: 'Developed responsive frontend interfaces and integrated REST APIs.'
              }
            ],
            education: [
              {
                degree: 'B.S. in Computer Science',
                institution: 'University',
                year: '2023'
              }
            ],
            socialLinks: {
              email: user.email || '',
              github: '',
              linkedin: ''
            }
          };
        }

        if (isMounted && existingPortfolio) {
          setSlug(existingPortfolio.slug || defaultSlug);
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

    const cleanSlug = (slug || user.email?.split('@')[0] || 'dev').toLowerCase().replace(/[^a-z0-9-]/g, '') || `user-${user.id.slice(0, 6)}`;
    const cleanSkills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      await saveUserPortfolio(user.id, {
        slug: cleanSlug,
        name: name.trim() || 'Software Developer',
        title: headline.trim(),
        bio: bio.trim(),
        theme,
        skills: cleanSkills,
        projects,
        experience,
        education,
        social_links: {
          email: email.trim() || undefined,
          github: github.trim() || undefined,
          linkedin: linkedin.trim() || undefined,
          website: website.trim() || undefined,
        },
        published: true,
      });

      setSlug(cleanSlug);
      await logUserActivity(user.id, 'portfolio_published', `Published portfolio at /p/${cleanSlug}`);
      setStatusMessage({ text: 'Portfolio published and saved to your account.', type: 'success' });
      setTimeout(() => setStatusMessage(null), 4000);
    } catch (saveErr: unknown) {
      setStatusMessage({
        text: saveErr instanceof Error ? saveErr.message : 'Could not save your portfolio. Please try again.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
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
        <Loader2 className="w-8 h-8 animate-spin text-[#002720]" />
      </div>
    );
  }

  const publicUrl = `/p/${slug}`;

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto text-[#191C19] dark:text-[#EDF0EC]">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-[#C96F50]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#616B66] dark:text-[#9BAAA3]">
              Portfolio Builder
            </span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#002720] dark:text-[#E8F0EC] tracking-tight">
            Build Your Professional Portfolio
          </h1>
          <p className="text-xs sm:text-sm text-[#48534E] dark:text-[#9BAAA3] mt-1">
            Enter your details, projects, and work history to create a live, mobile-responsive portfolio site to share with recruiters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-white dark:bg-[#1A221F] text-xs text-[#002720] dark:text-white font-medium hover:bg-[#F7F6F2] transition-colors cursor-pointer shadow-xs"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-[#173D35]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Link Copied!' : 'Copy Share Link'}</span>
          </button>

          <Link
            to={publicUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-white dark:bg-[#1A221F] text-xs text-[#002720] dark:text-white font-medium hover:bg-[#F7F6F2] transition-colors shadow-xs"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Live Site</span>
          </Link>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-white dark:bg-[#1A221F] text-xs text-[#002720] dark:text-white font-medium hover:bg-[#F7F6F2] transition-colors cursor-pointer shadow-xs"
            title="Download profile as JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#002720] dark:bg-[#20493F] text-white text-xs font-semibold hover:bg-[#173D35] disabled:opacity-50 transition-colors shadow-xs cursor-pointer"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save &amp; Publish</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            statusMessage.type === 'success'
              ? 'bg-[#DBE6D8] border-[#002720]/20 text-[#002720]'
              : 'bg-[#FFDAD6] border-[#FFDAD6] text-[#BA1A1A]'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <Check className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Editor & Preview Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Form Editor */}
        <div className="lg:col-span-6 space-y-5">
          {/* Public Link & Theme */}
          <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-5 sm:p-6 border border-[#E5E3DC] dark:border-[#2D3934] space-y-4 shadow-xs">
            <h2 className="font-serif text-base font-bold text-[#002720] dark:text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#002720] dark:text-[#A7DFCE]" />
              Public URL &amp; Design Theme
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                  Your Custom URL
                </label>
                <div className="flex items-center rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-2 text-xs">
                  <span className="text-[#616B66]">/p/</span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    placeholder="your-name"
                    className="flex-1 bg-transparent outline-none text-[#002720] dark:text-white ml-1 font-sans"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                  Portfolio Style
                </label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as 'modern' | 'executive' | 'creative' | 'cyber')}
                  className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-2 text-xs text-[#002720] dark:text-white font-medium outline-none focus:border-[#002720] transition-colors"
                >
                  <option value="modern">Clean Ivory (Light &amp; Minimal)</option>
                  <option value="executive">Classic Slate (High Contrast)</option>
                  <option value="creative">Warm Forest (Soft Green)</option>
                  <option value="cyber">Technical Mono (Dark Code)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Developer"
                className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3.5 py-2 text-xs text-[#002720] dark:text-white outline-none focus:border-[#002720] transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                Professional Headline
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Full Stack Software Engineer | React, TypeScript, Node.js"
                className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3.5 py-2 text-xs text-[#002720] dark:text-white outline-none focus:border-[#002720] transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                Bio / About Me
              </label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                placeholder="Write a brief intro about yourself and what you love to build..."
                className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] p-3 text-xs text-[#002720] dark:text-white outline-none focus:border-[#002720] resize-none transition-colors leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                Key Skills (Comma separated)
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="React, TypeScript, Next.js, Node.js, SQL, Docker"
                className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3.5 py-2 text-xs text-[#002720] dark:text-white outline-none focus:border-[#002720] transition-colors"
              />
            </div>
          </div>

          {/* Featured Projects */}
          <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-5 sm:p-6 border border-[#E5E3DC] dark:border-[#2D3934] space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-base font-bold text-[#002720] dark:text-white">
                Featured Projects ({projects.length})
              </h2>
              <button
                type="button"
                onClick={addProject}
                className="inline-flex items-center gap-1 text-xs text-[#002720] dark:text-[#A7DFCE] font-semibold hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Project
              </button>
            </div>

            <div className="space-y-4">
              {projects.map((proj, pIdx) => (
                <div
                  key={pIdx}
                  className="p-4 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] space-y-3 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#002720] dark:text-white">
                      Project #{pIdx + 1}
                    </span>
                    {projects.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeProject(pIdx)}
                        className="text-[#616B66] hover:text-[#BA1A1A] transition-colors"
                        title="Remove project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    value={proj.title}
                    onChange={(e) => {
                      const updated = [...projects];
                      updated[pIdx].title = e.target.value;
                      setProjects(updated);
                    }}
                    placeholder="Project Name"
                    className="w-full rounded-lg border border-[#E5E3DC] bg-white dark:bg-[#1A221F] px-3 py-1.5 text-xs text-[#002720] dark:text-white outline-none"
                  />

                  <textarea
                    rows={2}
                    value={proj.description}
                    onChange={(e) => {
                      const updated = [...projects];
                      updated[pIdx].description = e.target.value;
                      setProjects(updated);
                    }}
                    placeholder="Brief description of what you built and the impact..."
                    className="w-full rounded-lg border border-[#E5E3DC] bg-white dark:bg-[#1A221F] p-2.5 text-xs text-[#002720] dark:text-white outline-none resize-none"
                  />

                  <div className="grid sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={proj.link || ''}
                      onChange={(e) => {
                        const updated = [...projects];
                        updated[pIdx].link = e.target.value;
                        setProjects(updated);
                      }}
                      placeholder="Live Demo URL (https://...)"
                      className="rounded-lg border border-[#E5E3DC] bg-white dark:bg-[#1A221F] px-3 py-1.5 text-xs text-[#002720] dark:text-white outline-none"
                    />
                    <input
                      type="text"
                      value={proj.github || ''}
                      onChange={(e) => {
                        const updated = [...projects];
                        updated[pIdx].github = e.target.value;
                        setProjects(updated);
                      }}
                      placeholder="GitHub URL (https://...)"
                      className="rounded-lg border border-[#E5E3DC] bg-white dark:bg-[#1A221F] px-3 py-1.5 text-xs text-[#002720] dark:text-white outline-none"
                    />
                  </div>

                  <input
                    type="text"
                    value={proj.tags || ''}
                    onChange={(e) => {
                      const updated = [...projects];
                      updated[pIdx].tags = e.target.value;
                      setProjects(updated);
                    }}
                    placeholder="Tech Tags (e.g. React, Node.js, SQL)"
                    className="w-full rounded-lg border border-[#E5E3DC] bg-white dark:bg-[#1A221F] px-3 py-1.5 text-xs text-[#002720] dark:text-white outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Work Experience */}
          <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-5 sm:p-6 border border-[#E5E3DC] dark:border-[#2D3934] space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-base font-bold text-[#002720] dark:text-white flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#002720] dark:text-[#A7DFCE]" />
                Work Experience ({experience.length})
              </h2>
              <button
                type="button"
                onClick={addExperience}
                className="inline-flex items-center gap-1 text-xs text-[#002720] dark:text-[#A7DFCE] font-semibold hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Position
              </button>
            </div>

            <div className="space-y-4">
              {experience.map((exp, eIdx) => (
                <div
                  key={eIdx}
                  className="p-4 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] space-y-3 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#002720] dark:text-white">
                      Position #{eIdx + 1}
                    </span>
                    {experience.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeExperience(eIdx)}
                        className="text-[#616B66] hover:text-[#BA1A1A] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={exp.role}
                      onChange={(e) => {
                        const updated = [...experience];
                        updated[eIdx].role = e.target.value;
                        setExperience(updated);
                      }}
                      placeholder="Role (e.g. Frontend Dev)"
                      className="rounded-lg border border-[#E5E3DC] bg-white dark:bg-[#1A221F] px-3 py-1.5 text-xs text-[#002720] dark:text-white outline-none"
                    />
                    <input
                      type="text"
                      value={exp.company}
                      onChange={(e) => {
                        const updated = [...experience];
                        updated[eIdx].company = e.target.value;
                        setExperience(updated);
                      }}
                      placeholder="Company"
                      className="rounded-lg border border-[#E5E3DC] bg-white dark:bg-[#1A221F] px-3 py-1.5 text-xs text-[#002720] dark:text-white outline-none"
                    />
                    <input
                      type="text"
                      value={exp.duration}
                      onChange={(e) => {
                        const updated = [...experience];
                        updated[eIdx].duration = e.target.value;
                        setExperience(updated);
                      }}
                      placeholder="e.g. 2022 - Present"
                      className="rounded-lg border border-[#E5E3DC] bg-white dark:bg-[#1A221F] px-3 py-1.5 text-xs text-[#002720] dark:text-white outline-none"
                    />
                  </div>

                  <textarea
                    rows={2}
                    value={exp.highlights}
                    onChange={(e) => {
                      const updated = [...experience];
                      updated[eIdx].highlights = e.target.value;
                      setExperience(updated);
                    }}
                    placeholder="Key contributions and achievements..."
                    className="w-full rounded-lg border border-[#E5E3DC] bg-white dark:bg-[#1A221F] p-2.5 text-xs text-[#002720] dark:text-white outline-none resize-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Education */}
          <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-5 sm:p-6 border border-[#E5E3DC] dark:border-[#2D3934] space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-base font-bold text-[#002720] dark:text-white flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#002720] dark:text-[#A7DFCE]" />
                Education ({education.length})
              </h2>
              <button
                type="button"
                onClick={addEducation}
                className="inline-flex items-center gap-1 text-xs text-[#002720] dark:text-[#A7DFCE] font-semibold hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Education
              </button>
            </div>

            <div className="space-y-3">
              {education.map((edu, edIdx) => (
                <div
                  key={edIdx}
                  className="p-4 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#002720] dark:text-white">
                      Education #{edIdx + 1}
                    </span>
                    {education.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeEducation(edIdx)}
                        className="text-[#616B66] hover:text-[#BA1A1A] transition-colors cursor-pointer"
                        title="Remove education"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={edu.degree}
                      onChange={(e) => {
                        const updated = [...education];
                        updated[edIdx].degree = e.target.value;
                        setEducation(updated);
                      }}
                      placeholder="Degree or Certificate"
                      className="rounded-lg border border-[#E5E3DC] bg-white dark:bg-[#1A221F] px-3 py-1.5 text-xs text-[#002720] dark:text-white outline-none"
                    />
                    <input
                      type="text"
                      value={edu.institution}
                      onChange={(e) => {
                        const updated = [...education];
                        updated[edIdx].institution = e.target.value;
                        setEducation(updated);
                      }}
                      placeholder="School / University"
                      className="rounded-lg border border-[#E5E3DC] bg-white dark:bg-[#1A221F] px-3 py-1.5 text-xs text-[#002720] dark:text-white outline-none"
                    />
                    <input
                      type="text"
                      value={edu.year}
                      onChange={(e) => {
                        const updated = [...education];
                        updated[edIdx].year = e.target.value;
                        setEducation(updated);
                      }}
                      placeholder="Year (e.g. 2024)"
                      className="rounded-lg border border-[#E5E3DC] bg-white dark:bg-[#1A221F] px-3 py-1.5 text-xs text-[#002720] dark:text-white outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Social & Contact */}
          <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-5 sm:p-6 border border-[#E5E3DC] dark:border-[#2D3934] space-y-4 shadow-xs">
            <h2 className="font-serif text-base font-bold text-[#002720] dark:text-white">
              Contact &amp; Social Links
            </h2>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-2 text-xs text-[#002720] dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1">GitHub URL</label>
                <input
                  type="text"
                  value={github}
                  onChange={(e) => setGithub(e.target.value)}
                  placeholder="https://github.com/yourhandle"
                  className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-2 text-xs text-[#002720] dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1">LinkedIn URL</label>
                <input
                  type="text"
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                  placeholder="https://linkedin.com/in/yourhandle"
                  className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-2 text-xs text-[#002720] dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1">Personal Website</label>
                <input
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://yourwebsite.com"
                  className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-2 text-xs text-[#002720] dark:text-white outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Interactive Preview */}
        <div className="lg:col-span-6 space-y-4 sticky top-6">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#616B66] dark:text-[#9BAAA3]">
              Live Preview
            </span>
            <div className="flex items-center gap-1 bg-[#F7F6F2] dark:bg-[#202925] p-1 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934]">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  previewDevice === 'desktop'
                    ? 'bg-white dark:bg-[#1A221F] text-[#002720] dark:text-white shadow-2xs'
                    : 'text-[#616B66]'
                }`}
                title="Desktop Preview"
              >
                <Monitor className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  previewDevice === 'mobile'
                    ? 'bg-white dark:bg-[#1A221F] text-[#002720] dark:text-white shadow-2xs'
                    : 'text-[#616B66]'
                }`}
                title="Mobile Preview"
              >
                <Smartphone className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Browser Shell Preview */}
          <div
            className={`mx-auto bg-white dark:bg-[#18211E] rounded-2xl border border-[#E5E3DC] dark:border-[#2D3934] shadow-sm overflow-hidden transition-all duration-300 ${
              previewDevice === 'mobile' ? 'max-w-[360px]' : 'w-full'
            }`}
          >
            {/* Chrome Bar */}
            <div className="bg-[#F7F6F2] dark:bg-[#1F2724] px-4 py-2.5 border-b border-[#E5E3DC] dark:border-[#2D3934] flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E58373]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#E5C269]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#75C88E]" />
              </div>
              <div className="text-[11px] font-mono text-[#616B66] bg-white dark:bg-[#1A221F] px-3 py-0.5 rounded-md border border-[#E5E3DC] dark:border-[#2D3934]">
                careerboost.ai/p/{slug || 'preview'}
              </div>
              <div className="w-8" />
            </div>

            {/* Rendered Portfolio Preview */}
            <div
              className={`p-6 sm:p-8 space-y-6 max-h-[700px] overflow-y-auto transition-colors ${
                theme === 'cyber'
                  ? 'bg-[#121917] text-[#E8F0EC] font-mono'
                  : theme === 'executive'
                  ? 'bg-[#F3F5F7] text-[#111827]'
                  : theme === 'creative'
                  ? 'bg-[#F2F6F0] text-[#0F241E]'
                  : 'bg-white dark:bg-[#18211E] text-[#191C19] dark:text-[#EDF0EC]'
              }`}
            >
              <div className="space-y-2">
                <h1 className={`text-2xl font-bold ${theme === 'cyber' ? 'font-mono text-[#77CBB5]' : 'font-serif text-[#002720] dark:text-white'}`}>
                  {name || 'Your Name'}
                </h1>
                <p className={`text-xs font-semibold ${theme === 'cyber' ? 'text-[#A7DFCE]' : 'text-[#173D35] dark:text-[#88D3BF]'}`}>
                  {headline || 'Your Title & Focus'}
                </p>
                <p className={`text-xs leading-relaxed ${theme === 'cyber' ? 'text-[#C5D5CC]' : 'text-[#48534E] dark:text-[#A1B2A9]'}`}>
                  {bio || 'Your bio will appear here...'}
                </p>

                {/* Social Links Bar */}
                <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-[#002720] dark:text-[#A7DFCE]">
                  {email && (
                    <span className="flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5" /> {email}
                    </span>
                  )}
                  {github && (
                    <span className="flex items-center gap-1">
                      <Github className="w-3.5 h-3.5" /> GitHub
                    </span>
                  )}
                  {linkedin && (
                    <span className="flex items-center gap-1">
                      <Linkedin className="w-3.5 h-3.5" /> LinkedIn
                    </span>
                  )}
                </div>
              </div>

              {/* Skills */}
              {skillsText && (
                <div className="space-y-2 pt-2 border-t border-[#E5E3DC]/70 dark:border-[#2D3934]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#616B66]">Skills</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {skillsText.split(',').map((s) => s.trim()).filter(Boolean).map((skill) => (
                      <span key={skill} className="px-2 py-0.5 rounded-md bg-[#DBE6D8] text-[#002720] text-[11px] font-medium">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Projects */}
              {projects.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-[#E5E3DC]/70 dark:border-[#2D3934]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#616B66]">Projects</h3>
                  <div className="space-y-2.5">
                    {projects.map((proj, idx) => (
                      <div key={idx} className="p-3 bg-[#F7F6F2] dark:bg-[#202925] rounded-xl space-y-1 text-xs">
                        <div className="font-bold text-[#002720] dark:text-white">
                          {proj.title || `Project #${idx + 1}`}
                        </div>
                        <p className="text-[#48534E] dark:text-[#A1B2A9] text-[11px] leading-relaxed">
                          {proj.description}
                        </p>
                        {proj.tags && (
                          <div className="text-[10px] text-[#616B66] font-medium pt-0.5">
                            {proj.tags}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Experience */}
              {experience.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-[#E5E3DC]/70 dark:border-[#2D3934]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#616B66]">Experience</h3>
                  <div className="space-y-2.5">
                    {experience.map((exp, idx) => (
                      <div key={idx} className="space-y-0.5 text-xs">
                        <div className="font-bold text-[#002720] dark:text-white">
                          {exp.role} • {exp.company}
                        </div>
                        <span className="text-[10px] text-[#616B66]">{exp.duration}</span>
                        <p className="text-[11px] text-[#48534E] dark:text-[#A1B2A9] pt-0.5">{exp.highlights}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Education */}
              {education.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-[#E5E3DC]/70 dark:border-[#2D3934]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#616B66]">Education</h3>
                  <div className="space-y-2">
                    {education.map((edu, idx) => (
                      <div key={idx} className="text-xs">
                        <div className="font-bold text-[#002720] dark:text-white">{edu.degree}</div>
                        <div className="text-[11px] text-[#616B66]">
                          {edu.institution} {edu.year ? `• ${edu.year}` : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
