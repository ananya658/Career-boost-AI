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
  FileText,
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

      setStatusMessage({ text: 'Profile & preferences saved successfully.', type: 'success' });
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
        <Loader2 className="w-8 h-8 animate-spin text-[#002720]" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12 text-[#191C19] dark:text-[#EDF0EC]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-[#C96F50]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#616B66] dark:text-[#9BAAA3]">
              Account &amp; Goals
            </span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#002720] dark:text-[#E8F0EC] tracking-tight">
            Profile &amp; Settings
          </h1>
          <p className="text-xs sm:text-sm text-[#48534E] dark:text-[#9BAAA3] mt-1">
            Manage your personal profile, target job title, and saved skills used across all career tools.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="px-3 py-1 rounded-full bg-[#DBE6D8] text-[#002720] text-xs font-bold flex items-center gap-1.5 tabular-nums">
            <Award className="w-3.5 h-3.5 text-[#002720]" />
            Level {stats?.level || 1} • {stats?.xp || 0} XP
          </div>
          <div
            className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 border ${
              isSupabaseConfigured
                ? 'bg-[#F7F6F2] dark:bg-[#202925] text-[#002720] dark:text-white border-[#E5E3DC]'
                : 'bg-[#FFF3EE] text-[#C96F50] border-[#F3D7CD]'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>{isSupabaseConfigured ? 'Cloud Connected' : 'Local Mode'}</span>
          </div>
        </div>
      </div>

      {statusMessage && (
        <div
          className={`p-3.5 rounded-xl flex items-center gap-2.5 text-xs font-medium border ${
            statusMessage.type === 'success'
              ? 'bg-[#DBE6D8] text-[#002720] border-[#002720]/20'
              : 'bg-[#FFDAD6] text-[#BA1A1A] border-[#FFDAD6]'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#173D35]" />
          ) : (
            <AlertCircle className="w-4 h-4 text-[#BA1A1A]" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Main Settings Form */}
      <form onSubmit={handleSaveProfile} className="space-y-5">
        {/* Personal Details Card */}
        <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 sm:p-7 space-y-4 border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs">
          <h2 className="font-serif text-base font-bold text-[#002720] dark:text-white flex items-center gap-2">
            <User className="w-4 h-4 text-[#002720] dark:text-[#A7DFCE]" />
            Personal Details
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Alex Developer"
                className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3.5 py-2 text-xs text-[#002720] dark:text-white outline-none focus:border-[#002720] transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3.5 py-2 text-xs text-[#616B66] cursor-not-allowed outline-none font-mono"
                />
                <Mail className="w-4 h-4 text-[#616B66] absolute right-3.5 top-2.5" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
              Professional Headline
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Full Stack Engineer | React & Node.js"
              className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3.5 py-2 text-xs text-[#002720] dark:text-white outline-none focus:border-[#002720] transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
              Career Bio
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              placeholder="Brief summary of your career experience and technical interests..."
              className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] p-3 text-xs text-[#002720] dark:text-white outline-none focus:border-[#002720] resize-none transition-colors leading-relaxed"
            />
          </div>
        </div>

        {/* Target Role & Seniority */}
        <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 sm:p-7 space-y-4 border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs">
          <h2 className="font-serif text-base font-bold text-[#002720] dark:text-white flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[#002720] dark:text-[#A7DFCE]" />
            Target Role &amp; Experience
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                Primary Target Role
              </label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3.5 py-2 text-xs text-[#002720] dark:text-white outline-none focus:border-[#002720] transition-colors"
              >
                {TARGET_ROLES.map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                Experience Level
              </label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3.5 py-2 text-xs text-[#002720] dark:text-white outline-none focus:border-[#002720] transition-colors"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>{lvl}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Skills Management */}
        <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 sm:p-7 space-y-4 border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs">
          <h2 className="font-serif text-base font-bold text-[#002720] dark:text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#002720] dark:text-[#A7DFCE]" />
            Your Skills ({skills.length})
          </h2>
          <p className="text-xs text-[#48534E] dark:text-[#9BAAA3]">
            These skills are automatically used in the Job Matcher, Interview Practice, and Portfolio Builder.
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
              placeholder="Add skill (e.g. Next.js, Docker, SQL)"
              className="flex-1 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-1.5 text-xs text-[#002720] dark:text-white outline-none focus:border-[#002720] transition-colors"
            />
            <button
              type="button"
              onClick={handleAddSkill}
              className="px-3.5 py-1.5 rounded-xl bg-[#002720] text-white font-semibold text-xs hover:bg-[#173D35] flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#DBE6D8] text-[#002720] text-xs font-medium"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => handleRemoveSkill(skill)}
                  className="hover:text-[#BA1A1A] transition-colors ml-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Master Resume Text */}
        <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 sm:p-7 space-y-3 border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs">
          <h2 className="font-serif text-base font-bold text-[#002720] dark:text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#002720] dark:text-[#A7DFCE]" />
            Saved Resume Text
          </h2>
          <p className="text-xs text-[#48534E] dark:text-[#9BAAA3]">
            Keep your base resume text here so your skills and experience can be accessed across all tools.
          </p>
          <textarea
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            rows={5}
            placeholder="Paste your raw resume text here to use across tools..."
            className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] p-3.5 text-xs font-sans text-[#002720] dark:text-white outline-none focus:border-[#002720] resize-y transition-colors leading-relaxed"
          />
        </div>

        {/* Save Button */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#002720] dark:bg-[#20493F] text-white font-semibold text-xs hover:bg-[#173D35] transition-all disabled:opacity-50 shadow-xs cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save Profile Settings</span>
          </button>

          <button
            type="button"
            onClick={signOut}
            className="px-4 py-2 rounded-xl text-[#BA1A1A] hover:bg-[#FFDAD6]/40 text-xs font-semibold transition-colors cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </form>
    </div>
  );
}
