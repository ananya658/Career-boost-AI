import { useEffect, useState } from 'react';
import {
  User,
  Mail,
  Shield,
  Award,
  Briefcase,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Plus,
  X,
  KeyRound,
  Database
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getUserProfile, upsertUserProfile, getUserStats, mergeUniqueSkills, type UserStats } from '../lib/database';
import { isSupabaseConfigured } from '../lib/supabase';

const TARGET_ROLES = [
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'DevOps Engineer',
  'Data Analyst',
  'AI/ML Engineer',
  'UI/UX Design Engineer',
  'Cloud Architect'
];

const EXPERIENCE_LEVELS = ['Junior / Entry Level', 'Mid-Level', 'Senior Level', 'Lead / Staff Engineer'];

export default function ProfileSettings() {
  const { user, signOut } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [fullName, setFullName] = useState('');
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [targetRole, setTargetRole] = useState('Full Stack Developer');
  const [experienceLevel, setExperienceLevel] = useState('Mid-Level');
  const [skills, setSkills] = useState<string[]>([]);
  const [resumeText, setResumeText] = useState('');
  const [newSkillInput, setNewSkillInput] = useState('');
  const [stats, setStats] = useState<UserStats | null>(null);

  useEffect(() => {
    const loadProfileData = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const [profile, userStats] = await Promise.all([
          getUserProfile(user.id),
          getUserStats(user.id),
        ]);

        const defaultName =
          (user.user_metadata?.full_name as string) ||
          (user.user_metadata?.name as string) ||
          (user.email ? user.email.split('@')[0] : '');

        if (profile) {
          setFullName(profile.full_name || defaultName);
          setHeadline(profile.headline || 'Software Engineer');
          setBio(profile.bio || '');
          setTargetRole(profile.target_role || 'Full Stack Developer');
          setExperienceLevel(profile.experience_level || 'Mid-Level');
          setSkills(profile.skills || ['React', 'TypeScript', 'Node.js']);
          setResumeText(profile.resume_text || '');
        } else {
          setFullName(defaultName);
          setHeadline('Software Engineer');
        }

        setStats(userStats);
      } catch (err) {
        console.error('Failed to load profile:', err);
      } finally {
        setLoading(false);
      }
    };

    void loadProfileData();
  }, [user]);

  const handleAddSkill = () => {
    const trimmed = newSkillInput.trim();
    if (!trimmed) return;
    setSkills((prev) => mergeUniqueSkills(prev, [trimmed]));
    setNewSkillInput('');
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills((prev) => prev.filter((s) => s.toLowerCase() !== skillToRemove.toLowerCase()));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    setStatusMessage(null);

    try {
      await upsertUserProfile({
        user_id: user.id,
        full_name: fullName.trim(),
        headline: headline.trim(),
        bio: bio.trim(),
        target_role: targetRole,
        experience_level: experienceLevel,
        skills,
        resume_text: resumeText.trim(),
      });

      setStatusMessage({ text: 'Profile & preferences saved successfully!', type: 'success' });
      setTimeout(() => setStatusMessage(null), 4000);
    } catch (err) {
      console.error(err);
      setStatusMessage({ text: 'Failed to update profile. Please try again.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-[#173D35]" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12 selection:bg-[#DCE7D9] selection:text-[#173D35]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#20231F]">Account & Career Profile</h1>
          <p className="text-[#6B726C] mt-0.5 text-xs sm:text-sm">
            Manage your personal credentials, target roles, and baseline career preferences.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="px-3 py-1 rounded-sm bg-[#DCE7D9] border border-[#173D35]/20 text-[#173D35] text-xs font-mono font-bold flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5" />
            Level {stats?.level || 1} • {stats?.xp || 0} XP
          </div>
          <div className={`px-3 py-1 rounded-sm text-xs font-mono font-semibold flex items-center gap-1.5 border ${
            isSupabaseConfigured
              ? 'bg-[#F7F5F0] text-[#173D35] border-[#E5E3DC]'
              : 'bg-[#C96F50]/10 text-[#C96F50] border-[#C96F50]/20'
          }`}>
            <Database className="w-3.5 h-3.5" />
            {isSupabaseConfigured ? 'Supabase Connected' : 'Local Sandbox Mode'}
          </div>
        </div>
      </div>

      {statusMessage && (
        <div
          className={`p-3.5 rounded-sm flex items-center gap-2.5 text-xs font-medium border ${
            statusMessage.type === 'success'
              ? 'bg-[#DCE7D9] text-[#173D35] border-[#173D35]/20'
              : 'bg-[#C96F50]/10 text-[#C96F50] border-[#C96F50]/20'
          }`}
        >
          {statusMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-[#173D35]" /> : <AlertCircle className="w-4 h-4 text-[#C96F50]" />}
          {statusMessage.text}
        </div>
      )}

      {/* Main Settings Form */}
      <form onSubmit={handleSaveProfile} className="space-y-5">
        {/* Personal Details Card */}
        <div className="bg-white rounded-md p-6 sm:p-7 space-y-4 border border-[#E5E3DC] shadow-xs">
          <h2 className="text-base font-serif text-[#20231F] flex items-center gap-2">
            <User className="w-4 h-4 text-[#173D35]" />
            Personal Details
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono font-medium text-[#6B726C] uppercase tracking-wider mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Alex Developer"
                className="w-full rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] px-3.5 py-2 text-xs text-[#20231F] outline-none focus:border-[#173D35] focus:bg-white transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-[#6B726C] uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] px-3.5 py-2 text-xs text-[#6B726C] cursor-not-allowed outline-none font-mono"
                />
                <Mail className="w-4 h-4 text-[#6B726C] absolute right-3.5 top-2.5" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono font-medium text-[#6B726C] uppercase tracking-wider mb-1.5">
              Professional Headline
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Full Stack Engineer | React & Node.js"
              className="w-full rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] px-3.5 py-2 text-xs text-[#20231F] outline-none focus:border-[#173D35] focus:bg-white transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-mono font-medium text-[#6B726C] uppercase tracking-wider mb-1.5">
              Career Bio
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              placeholder="Brief professional summary about your background and technical passions..."
              className="w-full rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] p-3 text-xs text-[#20231F] outline-none focus:border-[#173D35] focus:bg-white resize-none transition-colors leading-relaxed"
            />
          </div>
        </div>

        {/* Role & Seniority Preferences */}
        <div className="bg-white rounded-md p-6 sm:p-7 space-y-4 border border-[#E5E3DC] shadow-xs">
          <h2 className="text-base font-serif text-[#20231F] flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[#173D35]" />
            Target Role & Seniority
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono font-medium text-[#6B726C] uppercase tracking-wider mb-1.5">
                Primary Target Role
              </label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] px-3.5 py-2 text-xs text-[#20231F] outline-none focus:border-[#173D35] focus:bg-white transition-colors"
              >
                {TARGET_ROLES.map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-[#6B726C] uppercase tracking-wider mb-1.5">
                Experience Level
              </label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] px-3.5 py-2 text-xs text-[#20231F] outline-none focus:border-[#173D35] focus:bg-white transition-colors"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>{lvl}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Skills Management */}
        <div className="bg-white rounded-md p-6 sm:p-7 space-y-4 border border-[#E5E3DC] shadow-xs">
          <h2 className="text-base font-serif text-[#20231F] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#173D35]" />
            Core Technical Skills ({skills.length})
          </h2>
          <p className="text-xs text-[#6B726C]">
            These skills are used to match jobs, calibrate mock interview questions, and populate your portfolio.
          </p>

          <div className="flex gap-2 max-w-md">
            <input
              type="text"
              value={newSkillInput}
              onChange={(e) => setNewSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSkill();
                }
              }}
              placeholder="Add skill (e.g. Next.js, Docker, PostgreSQL)"
              className="flex-1 rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] px-3 py-1.5 text-xs text-[#20231F] outline-none focus:border-[#173D35] focus:bg-white transition-colors"
            />
            <button
              type="button"
              onClick={handleAddSkill}
              className="px-3 py-1.5 rounded-sm bg-[#173D35] text-white font-medium text-xs hover:bg-[#0F2923] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-[#DCE7D9] text-[#173D35] text-xs font-mono border border-[#173D35]/15"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => handleRemoveSkill(skill)}
                  className="hover:text-[#C96F50] transition-colors ml-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Master Resume Text */}
        <div className="bg-white rounded-md p-6 sm:p-7 space-y-3 border border-[#E5E3DC] shadow-xs">
          <h2 className="text-base font-serif text-[#20231F] flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#173D35]" />
            Master Resume Content (Plain Text)
          </h2>
          <p className="text-xs text-[#6B726C]">
            Save your baseline resume text here so Job Matcher and Interview Simulator can pull from it automatically.
          </p>
          <textarea
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            rows={5}
            placeholder="Paste your raw resume text here to use across tools..."
            className="w-full rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] p-3 text-xs font-mono text-[#20231F] outline-none focus:border-[#173D35] focus:bg-white resize-y transition-colors leading-relaxed"
          />
        </div>

        {/* Submit Button */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-[#173D35] text-white font-medium text-xs hover:bg-[#0F2923] transition-all disabled:opacity-50 shadow-xs cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Profile Settings
          </button>

          <button
            type="button"
            onClick={signOut}
            className="px-4 py-2 rounded-sm text-[#C96F50] hover:bg-[#C96F50]/10 text-xs font-mono transition-colors cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </form>
    </div>
  );
}
