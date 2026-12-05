import { useEffect, useMemo, useState, useRef } from 'react';
import {
  Building,
  ExternalLink,
  Loader2,
  Plus,
  X,
  Bookmark,
  BookmarkCheck,
  FileText,
  Upload,
  Sparkles,
  MapPin,
  DollarSign,
  AlertCircle,
  History,
  Trash2,
  Search
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  matchJobs,
  calculateMatch,
  type MatchResult
} from '../lib/jobMatcher';
import { sampleJobs } from '../lib/jobsData';
import {
  getUserProfile,
  getSavedResumes,
  mergeUniqueSkills,
  upsertUserProfile,
  getSavedJobs,
  toggleSaveJob,
  getSavedJobMatches,
  saveJobMatch,
  deleteJobMatch,
  subscribeToUserChanges,
  logUserActivity,
  awardXp,
  type JobMatchRecord,
  type ResumeRecord
} from '../lib/database';
import { extractSkillsFromText } from '../lib/skills';
import supabase, { isSupabaseConfigured } from '../lib/supabase';

const ROLES = [
  'All Roles',
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'DevOps Engineer',
  'Data Analyst',
  'AI Product Engineer',
  'Mobile Developer'
];

export default function JobMatcher() {
  const { user, token } = useAuth();

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [matching, setMatching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'curated' | 'custom' | 'saved' | 'history'>('curated');

  // Profile & resume inputs
  const [resumeText, setResumeText] = useState('');
  const [savedResumes, setSavedResumes] = useState<ResumeRecord[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [manualSkillInput, setManualSkillInput] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'match' | 'title' | 'company'>('match');
  const [selectedRole, setSelectedRole] = useState('All Roles');
  const [yearsExperience, setYearsExperience] = useState('All Levels');
  const [locationFilter, setLocationFilter] = useState('All Locations');

  // Custom Job Description Mode
  const [customJobTitle, setCustomJobTitle] = useState('Software Engineer');
  const [customJobCompany, setCustomJobCompany] = useState('Target Company');
  const [customJobDescription, setCustomJobDescription] = useState('');
  const [customMatchResult, setCustomMatchResult] = useState<MatchResult | null>(null);
  const [customAiNotice, setCustomAiNotice] = useState<string | null>(null);

  // Results & Saved state
  const [jobsCatalog, setJobsCatalog] = useState(sampleJobs);
  const [usingDatabaseJobs, setUsingDatabaseJobs] = useState(false);
  const [results, setResults] = useState<MatchResult[]>([]);
  const [savedJobIds, setSavedJobIds] = useState<string[]>([]);
  const [savedAnalyses, setSavedAnalyses] = useState<JobMatchRecord[]>([]);
  const [uploadingFile, setUploadingFile] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let isMounted = true;

    const loadInitialData = async () => {
      if (!user) {
        if (isMounted) setLoadingProfile(false);
        return;
      }

      try {
        const [profile, saved, pastMatches, userResumes] = await Promise.all([
          getUserProfile(user.id),
          getSavedJobs(user.id),
          getSavedJobMatches(user.id),
          getSavedResumes(user.id),
        ]);

        if (isMounted) {
          const fallbackFromResume =
            profile?.resume_text || userResumes[0]?.content
              ? extractSkillsFromText(profile?.resume_text || userResumes[0]?.content || '')
              : [];
          const activeSkills = profile?.skills?.length ? profile.skills : fallbackFromResume;
          setSkills(activeSkills);
          setSavedResumes(userResumes);

          if (profile?.resume_text) {
            setResumeText(profile.resume_text);
          } else if (userResumes.length > 0) {
            setResumeText(userResumes[0].content);
            setSelectedResumeId(userResumes[0].id);
          }

          setSavedJobIds(saved);
          setSavedAnalyses(pastMatches);

          let catalogToUse = sampleJobs;
          if (isSupabaseConfigured) {
            const { data: dbJobs, error: jobsError } = await supabase.from('jobs').select('*');
            if (!jobsError && dbJobs && dbJobs.length > 0) {
              catalogToUse = dbJobs;
              setJobsCatalog(dbJobs);
              setUsingDatabaseJobs(true);
            }
          }

          const initialMatches = matchJobs(activeSkills, catalogToUse, 25);
          setResults(initialMatches);
        }
      } catch (err) {
        console.error('Job matcher load error:', err);
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Unable to load saved job data.');
        }
      } finally {
        if (isMounted) setLoadingProfile(false);
      }
    };

    void loadInitialData();

    const unsubscribeSavedJobs = subscribeToUserChanges('saved_jobs', user?.id || '', () => {
      if (user) void getSavedJobs(user.id).then((ids) => isMounted && setSavedJobIds(ids));
    });

    const unsubscribeMatches = subscribeToUserChanges('job_matches', user?.id || '', () => {
      if (user) void getSavedJobMatches(user.id).then((m) => isMounted && setSavedAnalyses(m));
    });

    return () => {
      isMounted = false;
      unsubscribeSavedJobs();
      unsubscribeMatches();
    };
  }, [user]);

  const visibleJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobsCatalog.filter((job) => {
      const roleMatch =
        selectedRole === 'All Roles' ||
        job.title.toLowerCase().includes(selectedRole.toLowerCase());
      const locMatch =
        locationFilter === 'All Locations' ||
        (locationFilter === 'Remote' && (job.location?.toLowerCase().includes('remote') || !job.location)) ||
        (locationFilter !== 'Remote' && job.location?.toLowerCase().includes(locationFilter.toLowerCase()));
      const expMatch =
        yearsExperience === 'All Levels' ||
        !job.experience_level ||
        job.experience_level.toLowerCase().includes(yearsExperience.toLowerCase());
      const queryMatch =
        !q ||
        job.title.toLowerCase().includes(q) ||
        job.company.toLowerCase().includes(q) ||
        job.description.toLowerCase().includes(q) ||
        (job.required_skills || []).some((s) => s.toLowerCase().includes(q));
      return roleMatch && locMatch && expMatch && queryMatch;
    });
  }, [jobsCatalog, selectedRole, locationFilter, yearsExperience, searchQuery]);

  const displayedResults = useMemo(() => {
    const filteredIds = new Set(visibleJobs.map((j) => j.id));
    const filtered = results.filter((r) => filteredIds.has(r.job.id));
    return [...filtered].sort((a, b) => {
      if (sortBy === 'title') return a.job.title.localeCompare(b.job.title);
      if (sortBy === 'company') return a.job.company.localeCompare(b.job.company);
      return b.score - a.score || b.matchedSkills.length - a.matchedSkills.length;
    });
  }, [results, visibleJobs, sortBy]);

  const addSkill = () => {
    const trimmed = manualSkillInput.trim();
    if (!trimmed) return;
    const merged = mergeUniqueSkills(skills, [trimmed]);
    setSkills(merged);
    setManualSkillInput('');
    if (user) {
      void upsertUserProfile({ user_id: user.id, skills: merged });
    }
  };

  const removeSkill = (skillToRemove: string) => {
    const filtered = skills.filter((s) => s.toLowerCase() !== skillToRemove.toLowerCase());
    setSkills(filtered);
    if (user) {
      void upsertUserProfile({ user_id: user.id, skills: filtered });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError('File size exceeds the 5MB limit.');
      return;
    }

    setUploadingFile(true);
    setError(null);

    try {
      let extractedText = '';
      const lowerName = file.name.toLowerCase();

      if (lowerName.endsWith('.txt')) {
        extractedText = await file.text();
      } else {
        if (!token) {
          throw new Error('Please sign in to upload PDF or DOCX files, or paste your resume text.');
        }
        const formData = new FormData();
        formData.append('resume', file);
        const res = await fetch('/api/parse-resume-file', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Unable to read uploaded document.');
        }
        extractedText = data.text || '';
      }

      if (!extractedText.trim()) {
        throw new Error('No text could be extracted from that file. Please paste your resume text.');
      }

      setResumeText(extractedText);
      const parsedSkills = extractSkillsFromText(extractedText);
      const merged = mergeUniqueSkills(skills, parsedSkills);
      setSkills(merged);

      if (user) {
        await upsertUserProfile({
          user_id: user.id,
          skills: merged,
          resume_text: extractedText,
        });
      }
    } catch (uploadErr: unknown) {
      setError(
        uploadErr instanceof Error
          ? uploadErr.message
          : 'Unable to parse document. Please paste the resume text directly.'
      );
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleMatch = async () => {
    if (!user) return;

    setMatching(true);
    setError(null);

    try {
      const parsedSkills = resumeText.trim() ? extractSkillsFromText(resumeText) : [];
      const mergedSkills = mergeUniqueSkills(skills, parsedSkills);

      if (mergedSkills.length === 0) {
        throw new Error('Please add at least one technical skill or provide resume text to run matching.');
      }

      if (activeTab === 'custom') {
        if (!customJobDescription.trim()) {
          throw new Error('Please paste a job description to check your match.');
        }

        const customSkills = extractSkillsFromText(customJobDescription);
        const fallbackMatch = calculateMatch(
          mergedSkills,
          customSkills.length ? customSkills : ['Software Engineering'],
          customJobTitle
        );

        let finalScore = fallbackMatch.score;
        let finalMatched = fallbackMatch.matchedSkills;
        let finalMissing = fallbackMatch.missingSkills;
        let finalExplanation = fallbackMatch.matchExplanation;
        let finalRecommendations = fallbackMatch.recommendations;
        let notice = 'Matched using skill extraction rules.';

        try {
          const aiRes = await fetch('/api/ai-match-job', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({
              jobTitle: customJobTitle,
              company: customJobCompany,
              jobDescription: customJobDescription,
              skills: mergedSkills,
              resumeText,
            }),
          });
          const aiData = await aiRes.json().catch(() => ({}));
          if (aiRes.ok && aiData?.isAiGenerated === true && typeof aiData.matchPercentage === 'number') {
            finalScore = aiData.matchPercentage;
            finalMatched = Array.isArray(aiData.matchingSkills) && aiData.matchingSkills.length ? aiData.matchingSkills : finalMatched;
            finalMissing = Array.isArray(aiData.missingSkills) ? aiData.missingSkills : finalMissing;
            finalExplanation = aiData.explanation || finalExplanation;
            finalRecommendations = Array.isArray(aiData.recommendations) && aiData.recommendations.length ? aiData.recommendations : finalRecommendations;
            notice = `Matched with AI (${aiData.provider || 'AI model'}).`;
          } else if (aiData?.error) {
            notice = `Skill-based matcher active (${aiData.error})`;
          }
        } catch {
          notice = 'Skill-based matcher active (AI server unreachable).';
        }

        setCustomAiNotice(notice);

        const matchResult: MatchResult = {
          job: {
            id: crypto.randomUUID(),
            title: customJobTitle,
            company: customJobCompany,
            required_skills: mergeUniqueSkills(finalMatched, finalMissing),
            description: customJobDescription,
            location: 'Specified in JD',
            type: 'Custom Listing',
          },
          score: finalScore,
          matchedSkills: finalMatched,
          missingSkills: finalMissing,
          matchExplanation: finalExplanation,
          recommendations: finalRecommendations,
        };

        setCustomMatchResult(matchResult);

        const savedRecord = await saveJobMatch(user.id, {
          id: matchResult.job.id,
          job_title: customJobTitle,
          company: customJobCompany,
          match_percentage: finalScore,
          matching_skills: finalMatched,
          missing_skills: finalMissing,
          recommendations: finalRecommendations.length ? finalRecommendations : [finalExplanation],
          job_description: customJobDescription,
        });

        setSavedAnalyses((prev) => [savedRecord, ...prev.filter((m) => m.id !== savedRecord.id)]);
        await logUserActivity(user.id, 'job_match', `Matched with ${customJobTitle} (${finalScore}% fit)`);
      } else {
        const matches = matchJobs(mergedSkills, jobsCatalog, 25);
        setResults(matches);
      }

      await upsertUserProfile({
        user_id: user.id,
        skills: mergedSkills,
        resume_text: resumeText.trim(),
      });

      await awardXp(user.id, 25);
    } catch (matchError) {
      setError(matchError instanceof Error ? matchError.message : 'Failed to match jobs.');
    } finally {
      setMatching(false);
    }
  };

  const handleToggleSave = async (jobId: string, score: number) => {
    if (!user) return;
    setError(null);
    try {
      const { saved } = await toggleSaveJob(user.id, jobId, score);
      setSavedJobIds((prev) => (saved ? [...prev, jobId] : prev.filter((id) => id !== jobId)));
      if (saved) {
        await logUserActivity(user.id, 'saved_job', `Saved job role`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not update saved job.');
    }
  };

  const handleDeleteAnalysis = async (id: string) => {
    if (!user) return;
    setError(null);
    try {
      await deleteJobMatch(user.id, id);
      setSavedAnalyses((prev) => prev.filter((a) => a.id !== id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not delete past job match.');
    }
  };

  const handleRevisitAnalysis = (analysis: JobMatchRecord) => {
    setCustomJobTitle(analysis.job_title);
    setCustomJobCompany(analysis.company || 'Target Company');
    setCustomJobDescription(analysis.job_description || '');
    setCustomMatchResult({
      job: {
        id: analysis.id,
        title: analysis.job_title,
        company: analysis.company || 'Target Company',
        required_skills: [...analysis.matching_skills, ...analysis.missing_skills],
        description: analysis.job_description || '',
        location: 'Specified in JD',
        type: 'Custom Listing',
      },
      score: analysis.match_percentage,
      matchedSkills: analysis.matching_skills,
      missingSkills: analysis.missing_skills,
      matchExplanation: analysis.recommendations?.[0] || `Match score: ${analysis.match_percentage}%`,
      recommendations: analysis.recommendations || ['Focus on the missing skills to improve your match score.'],
    });
    setActiveTab('custom');
  };

  const savedJobsList = useMemo(() => {
    return jobsCatalog.filter((j) => savedJobIds.includes(j.id));
  }, [jobsCatalog, savedJobIds]);

  if (loadingProfile) {
    return (
      <div className="flex justify-center items-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-[#002720]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 max-w-6xl mx-auto text-[#191C19] dark:text-[#EDF0EC]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-[#C96F50]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#616B66] dark:text-[#9BAAA3]">
              Job Matcher
            </span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#002720] dark:text-[#E8F0EC] tracking-tight">
            Find How Well Your Resume Matches a Job
          </h1>
          <p className="text-xs sm:text-sm text-[#48534E] dark:text-[#9BAAA3] mt-1">
            Compare your skills against real job postings to see your match percentage and discover what to learn next.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex rounded-xl bg-[#F7F6F2] dark:bg-[#202925] p-1 border border-[#E5E3DC] dark:border-[#2D3934] text-xs font-medium w-fit flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('curated')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeTab === 'curated'
                ? 'bg-white dark:bg-[#1A221F] text-[#002720] dark:text-white font-semibold shadow-xs'
                : 'text-[#616B66] dark:text-[#9BAAA3] hover:text-[#002720]'
            }`}
          >
            Browse Jobs ({jobsCatalog.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('custom')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeTab === 'custom'
                ? 'bg-white dark:bg-[#1A221F] text-[#002720] dark:text-white font-semibold shadow-xs'
                : 'text-[#616B66] dark:text-[#9BAAA3] hover:text-[#002720]'
            }`}
          >
            Check a Job Description
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeTab === 'saved'
                ? 'bg-white dark:bg-[#1A221F] text-[#002720] dark:text-white font-semibold shadow-xs'
                : 'text-[#616B66] dark:text-[#9BAAA3] hover:text-[#002720]'
            }`}
          >
            Saved Jobs ({savedJobIds.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
              activeTab === 'history'
                ? 'bg-white dark:bg-[#1A221F] text-[#002720] dark:text-white font-semibold shadow-xs'
                : 'text-[#616B66] dark:text-[#9BAAA3] hover:text-[#002720]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Past Matches ({savedAnalyses.length})</span>
          </button>
        </div>
      </div>

      {/* Input Configuration Panel */}
      {activeTab !== 'history' && (
        <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 sm:p-7 space-y-6 border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs">
          {/* Resume Input & Upload */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[#002720] dark:text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#002720] dark:text-[#A7DFCE]" />
                Your Resume Text or Saved Resume
              </label>
              <div className="flex items-center gap-3">
                {savedResumes.length > 0 && (
                  <select
                    value={selectedResumeId}
                    onChange={(e) => {
                      const chosenId = e.target.value;
                      setSelectedResumeId(chosenId);
                      const chosen = savedResumes.find((r) => r.id === chosenId);
                      if (chosen) {
                        setResumeText(chosen.content);
                        const parsed = extractSkillsFromText(chosen.content);
                        setSkills((prev) => mergeUniqueSkills(prev, parsed));
                      }
                    }}
                    className="rounded-lg border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-2.5 py-1 text-xs text-[#002720] dark:text-white outline-none"
                  >
                    <option value="">Load a saved resume...</option>
                    {savedResumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({r.ats_score}/100)
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept=".pdf,.docx,.txt"
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingFile}
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs text-[#002720] dark:text-[#A7DFCE] hover:underline font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {uploadingFile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  Upload PDF / DOCX
                </button>
              </div>
            </div>
            <textarea
              rows={3}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your resume or work experience text here to automatically extract your skills..."
              className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] p-3 text-xs outline-none focus:border-[#002720] text-[#002720] dark:text-white leading-relaxed transition-colors"
            />
          </div>

          {/* Active Skills Cloud */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#002720] dark:text-white block">
              Your Current Skills ({skills.length})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs bg-[#DBE6D8] text-[#002720] font-medium"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => removeSkill(skill)}
                    className="hover:text-[#BA1A1A] transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>

            {/* Add manual skill */}
            <div className="flex gap-2 pt-1 max-w-sm">
              <input
                type="text"
                value={manualSkillInput}
                onChange={(e) => setManualSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                placeholder="Add skill (e.g. Docker, Python)..."
                className="flex-1 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-1.5 text-xs outline-none focus:border-[#002720] text-[#002720] dark:text-white transition-colors"
              />
              <button
                type="button"
                onClick={addSkill}
                className="px-3.5 py-1.5 rounded-xl bg-[#002720] text-white font-semibold text-xs hover:bg-[#173D35] flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>

          {/* TAB SPECIFIC: Custom Job Description Input */}
          {activeTab === 'custom' && (
            <div className="space-y-4 pt-4 border-t border-[#E5E3DC]/80 dark:border-[#2D3934]">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                    Job Title
                  </label>
                  <input
                    type="text"
                    value={customJobTitle}
                    onChange={(e) => setCustomJobTitle(e.target.value)}
                    placeholder="e.g. Senior Frontend Developer"
                    className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-2 text-xs outline-none focus:border-[#002720] text-[#002720] dark:text-white transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                    Company Name
                  </label>
                  <input
                    type="text"
                    value={customJobCompany}
                    onChange={(e) => setCustomJobCompany(e.target.value)}
                    placeholder="e.g. Google, Stripe, Startup"
                    className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-2 text-xs outline-none focus:border-[#002720] text-[#002720] dark:text-white transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                  Job Description Text
                </label>
                <textarea
                  rows={5}
                  value={customJobDescription}
                  onChange={(e) => setCustomJobDescription(e.target.value)}
                  placeholder="Paste the genuine job description text from LinkedIn, Indeed, or company website..."
                  className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] p-3 text-xs outline-none focus:border-[#002720] text-[#002720] dark:text-white leading-relaxed transition-colors"
                />
              </div>
            </div>
          )}

          {/* Filter & Search options for curated mode */}
          {activeTab === 'curated' && (
            <div className="space-y-4 pt-4 border-t border-[#E5E3DC]/80 dark:border-[#2D3934]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                    Search Roles, Skills, or Companies
                  </label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#616B66] absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search React, Remote, Data..."
                      className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] pl-8 pr-3 py-2 text-xs outline-none focus:border-[#002720] text-[#002720] dark:text-white transition-colors"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                    Sort Results By
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'match' | 'title' | 'company')}
                    className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-2 text-xs outline-none focus:border-[#002720] text-[#002720] dark:text-white transition-colors"
                  >
                    <option value="match">Best Skill Match First</option>
                    <option value="title">Job Title (A-Z)</option>
                    <option value="company">Company Name (A-Z)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                    Filter by Role
                  </label>
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-2 text-xs outline-none focus:border-[#002720] text-[#002720] dark:text-white transition-colors"
                  >
                    {ROLES.map((role) => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                    Experience Level
                  </label>
                  <select
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-2 text-xs outline-none focus:border-[#002720] text-[#002720] dark:text-white transition-colors"
                  >
                    <option value="All Levels">All Experience Levels</option>
                    <option value="Entry">Entry / Junior Level</option>
                    <option value="Mid-Level">Mid-Level</option>
                    <option value="Senior">Senior Level</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                    Location
                  </label>
                  <select
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-2 text-xs outline-none focus:border-[#002720] text-[#002720] dark:text-white transition-colors"
                  >
                    <option value="All Locations">All Locations</option>
                    <option value="Remote">Remote Only</option>
                    <option value="San Francisco">San Francisco Bay Area</option>
                    <option value="New York">New York Metro</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-[#FFDAD6]/50 text-[#BA1A1A] border border-[#FFDAD6] text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-2">
            <button
              type="button"
              disabled={matching}
              onClick={handleMatch}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#002720] dark:bg-[#20493F] text-white font-semibold text-xs hover:bg-[#173D35] transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
            >
              {matching ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Checking skill matches...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {activeTab === 'custom' ? 'Check Match with this Job Description' : 'Calculate Job Matches'}
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: PREVIOUS ANALYSES */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-base font-bold text-[#002720] dark:text-white">
              Past Job Match Analyses ({savedAnalyses.length})
            </h2>
          </div>

          {savedAnalyses.length === 0 ? (
            <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-12 text-center space-y-3 border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs">
              <History className="w-10 h-10 text-[#616B66] mx-auto" />
              <h3 className="font-serif text-base font-bold text-[#002720] dark:text-white">No past job analyses saved yet</h3>
              <p className="text-xs text-[#48534E] dark:text-[#9BAAA3] max-w-sm mx-auto">
                Paste any job description in the "Check a Job Description" tab to calculate your match score and save the report here.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('custom')}
                className="px-4 py-2 rounded-xl bg-[#002720] text-white font-semibold text-xs mt-2 cursor-pointer"
              >
                Analyze a Job Description
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {savedAnalyses.map((item) => (
                <div
                  key={item.id}
                  className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 space-y-4 border border-[#E5E3DC] dark:border-[#2D3934] hover:border-[#002720]/40 transition-colors flex flex-col justify-between shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-serif text-base font-bold text-[#002720] dark:text-white">{item.job_title}</h3>
                        <p className="text-xs text-[#616B66] mt-0.5">{item.company || 'Company'}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold border tabular-nums ${
                            item.match_percentage >= 80
                              ? 'bg-[#DBE6D8] text-[#002720] border-[#002720]/20'
                              : item.match_percentage >= 50
                              ? 'bg-[#F7F6F2] text-[#002720] border-[#E5E3DC]'
                              : 'bg-[#FFF3EE] text-[#C96F50] border-[#F3D7CD]'
                          }`}
                        >
                          {item.match_percentage}% Match
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteAnalysis(item.id)}
                          className="p-1.5 rounded-lg text-[#616B66] hover:text-[#BA1A1A] transition-colors cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div>
                        <span className="text-[#616B66] font-medium">Matching: </span>
                        <span className="text-[#173D35] font-semibold">
                          {item.matching_skills.length ? item.matching_skills.join(', ') : 'None'}
                        </span>
                      </div>
                      {item.missing_skills.length > 0 && (
                        <div>
                          <span className="text-[#616B66] font-medium">Skills to Learn: </span>
                          <span className="text-[#C96F50] font-semibold">{item.missing_skills.join(', ')}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E5E3DC]/70 dark:border-[#2D3934] flex items-center justify-between text-xs">
                    <span className="text-[11px] text-[#616B66]">
                      {item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Recent'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRevisitAnalysis(item)}
                      className="text-[#002720] dark:text-[#A7DFCE] font-semibold hover:underline cursor-pointer"
                    >
                      Revisit Details →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Custom Match Result Display */}
      {activeTab === 'custom' && customMatchResult && (
        <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 sm:p-7 border border-[#E5E3DC] dark:border-[#2D3934] space-y-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E3DC]/80 dark:border-[#2D3934] pb-4">
            <div>
              <span className="text-[11px] font-bold text-[#C96F50] uppercase tracking-wider">
                Custom Match Report
              </span>
              <h2 className="font-serif text-xl font-bold text-[#002720] dark:text-white mt-0.5">
                {customMatchResult.job.title}
              </h2>
              <p className="text-xs text-[#616B66]">{customMatchResult.job.company}</p>
              {customAiNotice && (
                <span className="inline-block mt-1.5 text-[11px] px-2 py-0.5 rounded-md bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC] dark:border-[#2D3934] text-[#48534E] dark:text-[#9BAAA3]">
                  {customAiNotice}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3.5 py-1.5 rounded-full bg-[#DBE6D8] border border-[#002720]/20 text-[#002720] font-bold text-sm">
                {customMatchResult.score}% Match
              </span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC]/70 text-xs space-y-1">
            <span className="text-[11px] font-bold text-[#002720] dark:text-white uppercase block">
              Match Explanation:
            </span>
            <p className="text-[#48534E] dark:text-[#A1B2A9] leading-relaxed">{customMatchResult.matchExplanation}</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-white dark:bg-[#202925] border border-[#E5E3DC] dark:border-[#2D3934] space-y-2">
              <span className="text-xs font-bold text-[#173D35] dark:text-[#A7DFCE] uppercase tracking-wider block">
                Matching Skills ({customMatchResult.matchedSkills.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {customMatchResult.matchedSkills.length ? (
                  customMatchResult.matchedSkills.map((s) => (
                    <span key={s} className="px-2.5 py-1 rounded-md bg-[#DBE6D8] text-[#002720] text-xs font-medium">
                      ✓ {s}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#616B66] italic">None currently matched</span>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-[#202925] border border-[#E5E3DC] dark:border-[#2D3934] space-y-2">
              <span className="text-xs font-bold text-[#C96F50] uppercase tracking-wider block">
                Skills to Learn ({customMatchResult.missingSkills.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {customMatchResult.missingSkills.length ? (
                  customMatchResult.missingSkills.map((s) => (
                    <span key={s} className="px-2.5 py-1 rounded-md bg-[#FFF3EE] text-[#C96F50] border border-[#F3D7CD] text-xs font-semibold">
                      + {s}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#173D35] font-semibold">100% of required skills covered!</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Saved Jobs */}
      {activeTab === 'saved' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-base font-bold text-[#002720] dark:text-white">
              Saved Jobs ({savedJobsList.length})
            </h2>
          </div>

          {savedJobsList.length === 0 ? (
            <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-12 text-center space-y-3 border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs">
              <Bookmark className="w-10 h-10 text-[#616B66] mx-auto" />
              <h3 className="font-serif text-base font-bold text-[#002720] dark:text-white">No saved jobs yet</h3>
              <p className="text-xs text-[#48534E] dark:text-[#9BAAA3] max-w-sm mx-auto">
                Click the bookmark icon on any job card in the "Browse Jobs" tab to save it to your shortlist.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {savedJobsList.map((job) => (
                <div
                  key={job.id}
                  className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 space-y-4 border border-[#E5E3DC] dark:border-[#2D3934] hover:border-[#002720]/40 transition-colors flex flex-col justify-between shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-serif text-base font-bold text-[#002720] dark:text-white">{job.title}</h3>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#616B66] mt-1">
                          <span className="flex items-center gap-1"><Building className="h-3.5 w-3.5" />{job.company}</span>
                          <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{job.location}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleSave(job.id, 0)}
                        className="p-1.5 rounded-lg text-[#002720] bg-[#DBE6D8] transition-colors cursor-pointer"
                        title="Remove bookmark"
                      >
                        <BookmarkCheck className="w-4 h-4 fill-[#002720]" />
                      </button>
                    </div>

                    <p className="text-xs text-[#48534E] dark:text-[#9BAAA3] leading-relaxed line-clamp-3">
                      {job.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(job.required_skills || []).map((s) => (
                        <span key={s} className="px-2 py-0.5 rounded-md bg-[#F7F6F2] dark:bg-[#202925] text-[#48534E] dark:text-[#A1B2A9] border border-[#E5E3DC] text-[11px]">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E5E3DC]/70 dark:border-[#2D3934] flex items-center justify-between text-xs">
                    <span className="text-[#002720] dark:text-[#A7DFCE] font-semibold">{job.salary_range}</span>
                    {job.url && (
                      <a
                        href={job.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#002720] dark:text-[#A7DFCE] font-semibold hover:underline"
                      >
                        Apply / View Job <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 1: Curated Database Job Results */}
      {activeTab === 'curated' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-base font-bold text-[#002720] dark:text-white">
                Matching Role Benchmarks ({displayedResults.length})
              </h2>
              <p className="text-[11px] text-[#616B66]">
                {usingDatabaseJobs
                  ? 'Loaded from your Supabase jobs catalog'
                  : 'Using built-in starter role benchmarks (seed Supabase jobs table to customize)'}
              </p>
            </div>
            <span className="text-xs text-[#616B66]">Sorted by {sortBy === 'match' ? 'match score' : sortBy}</span>
          </div>

          {displayedResults.length === 0 ? (
            <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-10 text-center space-y-2 border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs">
              <p className="text-xs text-[#48534E] dark:text-[#9BAAA3]">
                No roles match your current search or filter settings. Try clearing your filters or searching another skill.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {displayedResults.map((result) => {
              const isSaved = savedJobIds.includes(result.job.id);
              return (
                <div
                  key={result.job.id}
                  className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 space-y-4 border border-[#E5E3DC] dark:border-[#2D3934] hover:border-[#002720]/40 transition-colors flex flex-col justify-between shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-serif text-base font-bold text-[#002720] dark:text-white">{result.job.title}</h3>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#616B66] mt-1">
                          <span className="flex items-center gap-1"><Building className="h-3.5 w-3.5" />{result.job.company}</span>
                          <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{result.job.location || 'Remote'}</span>
                          {result.job.salary_range && (
                            <span className="flex items-center gap-1 text-[#002720] dark:text-[#A7DFCE] font-semibold">
                              <DollarSign className="h-3.5 w-3.5" />{result.job.salary_range}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleSave(result.job.id, result.score)}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            isSaved
                              ? 'text-[#002720] bg-[#DBE6D8]'
                              : 'text-[#616B66] hover:text-[#002720] hover:bg-[#F7F6F2]'
                          }`}
                          title={isSaved ? 'Remove bookmark' : 'Save job'}
                        >
                          {isSaved ? <BookmarkCheck className="w-4 h-4 fill-[#002720]" /> : <Bookmark className="w-4 h-4" />}
                        </button>
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold border tabular-nums ${
                            result.score >= 80
                              ? 'bg-[#DBE6D8] text-[#002720] border-[#002720]/20'
                              : result.score >= 50
                              ? 'bg-[#F7F6F2] text-[#002720] border-[#E5E3DC]'
                              : 'bg-[#F7F6F2] text-[#616B66] border-[#E5E3DC]'
                          }`}
                        >
                          {result.score}% Match
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-[#48534E] dark:text-[#9BAAA3] leading-relaxed">
                      {result.job.description}
                    </p>

                    <div className="p-3 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC]/70 text-xs space-y-1">
                      <span className="text-[11px] uppercase font-bold text-[#002720] dark:text-white block">
                        Match Assessment:
                      </span>
                      <p className="text-[#48534E] dark:text-[#9BAAA3] leading-relaxed">{result.matchExplanation}</p>
                    </div>

                    {/* Skills breakdown */}
                    <div className="space-y-2 pt-1">
                      <div>
                        <span className="text-[11px] font-bold text-[#173D35] dark:text-[#A7DFCE] block">
                          Matching Skills ({result.matchedSkills.length}):
                        </span>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {result.matchedSkills.length ? (
                            result.matchedSkills.map((skill) => (
                              <span
                                key={skill}
                                className="rounded-md bg-[#DBE6D8] px-2.5 py-0.5 text-[11px] text-[#002720] font-medium"
                              >
                                ✓ {skill}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-[#616B66] italic">None currently matched</span>
                          )}
                        </div>
                      </div>

                      {result.missingSkills.length > 0 && (
                        <div>
                          <span className="text-[11px] font-bold text-[#C96F50] block">
                            Skills to Learn ({result.missingSkills.length}):
                          </span>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {result.missingSkills.map((skill) => (
                              <span
                                key={skill}
                                className="rounded-md bg-[#FFF3EE] border border-[#F3D7CD] px-2.5 py-0.5 text-[11px] text-[#C96F50] font-semibold"
                              >
                                + {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#E5E3DC]/70 dark:border-[#2D3934] flex items-center justify-between mt-3">
                    <span className="text-[11px] text-[#616B66]">
                      {result.job.type || 'Full-time'}
                    </span>
                    {result.job.url && (
                      <a
                        href={result.job.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#002720] dark:text-[#A7DFCE] font-semibold hover:underline"
                      >
                        Apply for Job <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
