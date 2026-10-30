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
  Trash2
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
  type JobMatchRecord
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
  const [manualSkillInput, setManualSkillInput] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState('All Roles');
  const [yearsExperience, setYearsExperience] = useState('1-3 Years');
  const [locationFilter, setLocationFilter] = useState('All Locations');

  // Custom Job Description Mode
  const [customJobTitle, setCustomJobTitle] = useState('Target Senior Engineer');
  const [customJobCompany, setCustomJobCompany] = useState('Prospective Company');
  const [customJobDescription, setCustomJobDescription] = useState('');
  const [customMatchResult, setCustomMatchResult] = useState<MatchResult | null>(null);

  // Results & Saved state
  const [jobsCatalog, setJobsCatalog] = useState(sampleJobs);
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
        const [profile, saved, pastMatches] = await Promise.all([
          getUserProfile(user.id),
          getSavedJobs(user.id),
          getSavedJobMatches(user.id),
        ]);

        if (isMounted) {
          if (profile?.skills?.length) {
            setSkills(profile.skills);
          } else {
            setSkills(['React', 'TypeScript', 'Node.js', 'SQL']);
          }

          if (profile?.resume_text) {
            setResumeText(profile.resume_text);
          }

          setSavedJobIds(saved);
          setSavedAnalyses(pastMatches);

          if (isSupabaseConfigured) {
            const { data: dbJobs } = await supabase.from('jobs').select('*');
            if (dbJobs && dbJobs.length > 0) {
              setJobsCatalog(dbJobs);
            }
          }

          const initialMatches = matchJobs(
            profile?.skills?.length ? profile.skills : ['React', 'TypeScript', 'Node.js'],
            sampleJobs,
            12
          );
          setResults(initialMatches);
        }
      } catch (err) {
        console.error('Job matcher initial load error:', err);
      } finally {
        if (isMounted) setLoadingProfile(false);
      }
    };

    void loadInitialData();

    const unsubscribeSavedJobs = subscribeToUserChanges('saved_jobs', user?.id || '', () => {
      if (user) void getSavedJobs(user.id).then((ids) => isMounted && setSavedJobIds(ids));
    });

    const unsubscribeMatches = subscribeToUserChanges('job_matches', user?.id || '', () => {
      if (user) void getSavedJobMatches(user.id).then((matches) => isMounted && setSavedAnalyses(matches));
    });

    return () => {
      isMounted = false;
      unsubscribeSavedJobs();
      unsubscribeMatches();
    };
  }, [user]);

  const visibleJobs = useMemo(() => {
    let list = jobsCatalog;
    if (selectedRole && selectedRole !== 'All Roles') {
      const roleLower = selectedRole.toLowerCase();
      list = list.filter((job) => job.title.toLowerCase().includes(roleLower));
    }
    if (locationFilter && locationFilter !== 'All Locations') {
      list = list.filter((job) =>
        job.location?.toLowerCase().includes(locationFilter.toLowerCase())
      );
    }
    return list;
  }, [jobsCatalog, selectedRole, locationFilter]);

  const addSkill = () => {
    const next = manualSkillInput.trim();
    if (!next) return;
    setSkills((prev) => mergeUniqueSkills(prev, [next]));
    setManualSkillInput('');
  };

  const removeSkill = (skillToRemove: string) => {
    setSkills((prev) => prev.filter((skill) => skill.toLowerCase() !== skillToRemove.toLowerCase()));
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingFile(true);
    setError(null);

    try {
      let extractedText = '';

      if (token && (file.type === 'application/pdf' || file.name.endsWith('.docx'))) {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/api/parse-resume', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        if (res.ok) {
          const payload = (await res.json()) as { text?: string };
          extractedText = payload.text || '';
        }
      }

      if (!extractedText) {
        extractedText = await file.text();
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
    } catch {
      setError('Unable to parse document. Please paste the resume text directly.');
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
          throw new Error('Please paste a job description to analyze fit.');
        }
        const customSkills = extractSkillsFromText(customJobDescription);
        const match = calculateMatch(
          mergedSkills,
          customSkills.length ? customSkills : ['Software Engineering'],
          customJobTitle
        );

        const matchResult: MatchResult = {
          job: {
            id: crypto.randomUUID(),
            title: customJobTitle,
            company: customJobCompany,
            required_skills: customSkills,
            description: customJobDescription,
            location: 'Specified in JD',
            type: 'Custom Listing',
          },
          ...match,
        };

        setCustomMatchResult(matchResult);

        const savedRecord = await saveJobMatch(user.id, {
          id: matchResult.job.id,
          job_title: customJobTitle,
          company: customJobCompany,
          match_percentage: match.score,
          matching_skills: match.matchedSkills,
          missing_skills: match.missingSkills,
          recommendations: [match.matchExplanation],
          job_description: customJobDescription,
        });

        setSavedAnalyses((prev) => [savedRecord, ...prev.filter((m) => m.id !== savedRecord.id)]);
        await logUserActivity(user.id, 'job_match', `Analyzed match for ${customJobTitle} (${match.score}%)`);
      } else {
        const matches = matchJobs(mergedSkills, visibleJobs, 15);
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
    const { saved } = await toggleSaveJob(user.id, jobId, score);
    setSavedJobIds((prev) => (saved ? [...prev, jobId] : prev.filter((id) => id !== jobId)));
    if (saved) {
      await logUserActivity(user.id, 'saved_job', `Bookmarked job ${jobId}`);
    }
  };

  const handleDeleteAnalysis = async (id: string) => {
    if (!user) return;
    await deleteJobMatch(user.id, id);
    setSavedAnalyses((prev) => prev.filter((a) => a.id !== id));
  };

  const handleRevisitAnalysis = (analysis: JobMatchRecord) => {
    setCustomJobTitle(analysis.job_title);
    setCustomJobCompany(analysis.company || 'Company');
    setCustomJobDescription(analysis.job_description || '');
    setCustomMatchResult({
      job: {
        id: analysis.id,
        title: analysis.job_title,
        company: analysis.company || 'Company',
        required_skills: [...analysis.matching_skills, ...analysis.missing_skills],
        description: analysis.job_description || '',
        location: 'Specified in JD',
        type: 'Custom Listing',
      },
      score: analysis.match_percentage,
      matchedSkills: analysis.matching_skills,
      missingSkills: analysis.missing_skills,
      matchExplanation: analysis.recommendations?.[0] || `Match score: ${analysis.match_percentage}%`,
      recommendations: analysis.recommendations || ['Target the identified missing skills to increase interview probability.'],
    });
    setActiveTab('custom');
  };

  const savedJobsList = useMemo(() => {
    return jobsCatalog.filter((j) => savedJobIds.includes(j.id));
  }, [jobsCatalog, savedJobIds]);

  if (loadingProfile) {
    return (
      <div className="flex justify-center items-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 selection:bg-secondary-container selection:text-primary font-body-md">
      {/* Header (Stitch Editorial Language) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-primary-container" />
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold">
              Market Intelligence
            </span>
          </div>
          <h1 className="font-headline-lg text-2xl sm:text-3xl font-serif text-primary tracking-tight">
            Job Matcher
          </h1>
          <p className="font-body-sm text-xs sm:text-sm text-on-surface-variant mt-0.5">
            Compare your qualification graph against real market requirements to uncover exact alignment and gaps.
          </p>
        </div>

        {/* Mode switcher segmented controls */}
        <div className="flex rounded-lg bg-surface-container p-1 border border-outline-variant/30 text-xs font-medium w-fit flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('curated')}
            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
              activeTab === 'curated'
                ? 'bg-surface-container-lowest text-primary font-semibold border border-outline-variant/40 shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Curated Database ({jobsCatalog.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('custom')}
            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
              activeTab === 'custom'
                ? 'bg-surface-container-lowest text-primary font-semibold border border-outline-variant/40 shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Custom Job Description
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
              activeTab === 'saved'
                ? 'bg-surface-container-lowest text-primary font-semibold border border-outline-variant/40 shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Saved Roles ({savedJobIds.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1 cursor-pointer ${
              activeTab === 'history'
                ? 'bg-surface-container-lowest text-primary font-semibold border border-outline-variant/40 shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Previous Analyses ({savedAnalyses.length})
          </button>
        </div>
      </div>

      {/* Input Configuration Panel (Stitch Pure White Work Surface) */}
      {activeTab !== 'history' && (
        <div className="bg-surface-container-lowest rounded-xl p-6 sm:p-7 space-y-6 border border-outline-variant/30 shadow-sm">
          {/* Resume Input & File Upload */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-label-md text-xs font-semibold text-on-surface flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                Resume Text or Document Upload
              </label>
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
                className="text-xs text-primary hover:underline font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {uploadingFile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                Upload PDF / DOCX
              </button>
            </div>
            <textarea
              rows={3}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste relevant experience, summary, or resume text to automatically extract your skills..."
              className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low p-3.5 text-xs outline-none focus:border-primary focus:bg-surface-container-lowest text-on-surface leading-relaxed transition-colors"
            />
          </div>

          {/* Active Skills Cloud */}
          <div className="space-y-2">
            <label className="font-label-md text-xs font-semibold text-on-surface block">
              Active Candidate Skills ({skills.length})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-sans bg-secondary-container text-primary font-medium border border-primary/10"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => removeSkill(skill)}
                    className="hover:text-error transition-colors cursor-pointer"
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
                placeholder="Add skill (e.g. Kubernetes, Redis)..."
                className="flex-1 rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-1.5 text-xs outline-none focus:border-primary focus:bg-surface-container-lowest text-on-surface transition-colors"
              />
              <button
                type="button"
                onClick={addSkill}
                className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary font-semibold text-xs hover:bg-primary-container flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>

          {/* TAB SPECIFIC: Custom Job Description Input */}
          {activeTab === 'custom' && (
            <div className="space-y-4 pt-4 border-t border-outline-variant/20">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-label-md text-xs font-semibold text-on-surface mb-1.5">
                    Target Job Title
                  </label>
                  <input
                    type="text"
                    value={customJobTitle}
                    onChange={(e) => setCustomJobTitle(e.target.value)}
                    placeholder="e.g. Staff Distributed Systems Engineer"
                    className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-2 text-xs outline-none focus:border-primary focus:bg-surface-container-lowest text-on-surface transition-colors"
                  />
                </div>
                <div>
                  <label className="block font-label-md text-xs font-semibold text-on-surface mb-1.5">
                    Company / Organization
                  </label>
                  <input
                    type="text"
                    value={customJobCompany}
                    onChange={(e) => setCustomJobCompany(e.target.value)}
                    placeholder="e.g. Stripe, Airbnb, Scale AI"
                    className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-2 text-xs outline-none focus:border-primary focus:bg-surface-container-lowest text-on-surface transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block font-label-md text-xs font-semibold text-on-surface mb-1.5">
                  Job Description Text
                </label>
                <textarea
                  rows={5}
                  value={customJobDescription}
                  onChange={(e) => setCustomJobDescription(e.target.value)}
                  placeholder="Paste the genuine job description text from LinkedIn, Indeed, or employer portal..."
                  className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low p-3 text-xs outline-none focus:border-primary focus:bg-surface-container-lowest text-on-surface leading-relaxed transition-colors"
                />
              </div>
            </div>
          )}

          {/* Filter options for curated mode */}
          {activeTab === 'curated' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-outline-variant/20">
              <div>
                <label className="block font-label-md text-xs font-semibold text-on-surface mb-1.5">
                  Role Focus
                </label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-2 text-xs outline-none focus:border-primary focus:bg-surface-container-lowest text-on-surface transition-colors"
                >
                  {ROLES.map((role) => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-label-md text-xs font-semibold text-on-surface mb-1.5">
                  Experience Tier
                </label>
                <select
                  value={yearsExperience}
                  onChange={(e) => setYearsExperience(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-2 text-xs outline-none focus:border-primary focus:bg-surface-container-lowest text-on-surface transition-colors"
                >
                  <option value="0-1 Years">Entry / Junior Level</option>
                  <option value="1-3 Years">Mid-Level (1-3 yrs)</option>
                  <option value="3-5 Years">Senior (3-5 yrs)</option>
                  <option value="5+ Years">Lead / Staff (5+ yrs)</option>
                </select>
              </div>

              <div>
                <label className="block font-label-md text-xs font-semibold text-on-surface mb-1.5">
                  Location Preference
                </label>
                <select
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-2 text-xs outline-none focus:border-primary focus:bg-surface-container-lowest text-on-surface transition-colors"
                >
                  <option value="All Locations">All Locations</option>
                  <option value="Remote">Remote Only</option>
                  <option value="San Francisco">San Francisco Bay Area</option>
                  <option value="New York">New York Metro</option>
                </select>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="p-3.5 rounded-lg bg-error-container/40 text-on-error-container border border-error-container text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-error" />
              <span>{error}</span>
            </div>
          )}

          {/* Execute Matching Button */}
          <div className="pt-2">
            <button
              type="button"
              disabled={matching}
              onClick={handleMatch}
              className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-primary text-on-primary font-semibold text-xs hover:bg-primary-container transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
            >
              {matching ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing Skill Alignment...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {activeTab === 'custom' ? 'Analyze & Save Custom Job Fit' : 'Calculate Compatibility Matches'}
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
            <h2 className="font-headline-sm text-base font-serif text-primary">
              Previous Job Match Analyses ({savedAnalyses.length})
            </h2>
            <span className="text-xs text-on-surface-variant font-mono">Persisted in PostgreSQL</span>
          </div>

          {savedAnalyses.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-xl p-12 text-center space-y-3 border border-outline-variant/30 shadow-sm">
              <History className="w-10 h-10 text-outline mx-auto" />
              <h3 className="font-headline-sm text-sm font-serif text-primary">No custom job analyses saved yet</h3>
              <p className="font-body-sm text-xs text-on-surface-variant max-w-sm mx-auto">
                Paste any job description in the "Custom Job Description" tab to calculate your compatibility score and save the report here.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('custom')}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary font-semibold text-xs mt-2 cursor-pointer"
              >
                Analyze a Job Description
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {savedAnalyses.map((item) => (
                <div
                  key={item.id}
                  className="bg-surface-container-lowest rounded-xl p-6 space-y-4 border border-outline-variant/30 hover:border-primary/40 transition-colors flex flex-col justify-between shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-headline-sm text-base font-serif text-primary">{item.job_title}</h3>
                        <p className="text-xs text-on-surface-variant mt-0.5">{item.company || 'Prospective Company'}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold border tabular-nums ${
                            item.match_percentage >= 80
                              ? 'bg-secondary-container text-primary border-primary/20'
                              : item.match_percentage >= 50
                              ? 'bg-surface-container text-on-surface border-outline-variant/40'
                              : 'bg-tertiary-fixed/30 text-on-tertiary-fixed-variant border-tertiary/20'
                          }`}
                        >
                          {item.match_percentage}% Match
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteAnalysis(item.id)}
                          className="p-1.5 rounded-md text-on-surface-variant hover:text-error hover:bg-surface-container-low transition-colors cursor-pointer"
                          title="Delete saved analysis"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div>
                        <span className="font-mono text-on-surface-variant">Matching: </span>
                        <span className="text-primary font-medium">
                          {item.matching_skills.length ? item.matching_skills.join(', ') : 'None'}
                        </span>
                      </div>
                      {item.missing_skills.length > 0 && (
                        <div>
                          <span className="font-mono text-on-surface-variant">Missing: </span>
                          <span className="text-tertiary-container font-medium">{item.missing_skills.join(', ')}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-outline-variant/20 flex items-center justify-between text-xs">
                    <span className="text-[11px] font-mono text-on-surface-variant">
                      {item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Recent'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRevisitAnalysis(item)}
                      className="text-primary font-semibold hover:underline cursor-pointer"
                    >
                      Revisit Analysis →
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
        <div className="bg-surface-container-lowest rounded-xl p-6 sm:p-7 border border-outline-variant/30 space-y-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant/20 pb-4">
            <div>
              <span className="font-label-sm text-[11px] font-semibold text-secondary uppercase tracking-wider">
                Custom Target Fit Report
              </span>
              <h2 className="font-headline-sm text-xl font-serif text-primary mt-0.5">
                {customMatchResult.job.title}
              </h2>
              <p className="font-body-sm text-xs text-on-surface-variant">{customMatchResult.job.company}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3.5 py-1.5 rounded-md bg-secondary-container border border-primary/20 text-primary font-mono font-bold text-sm tabular-nums">
                Score: {customMatchResult.score}%
              </span>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant/20 text-xs space-y-1">
            <span className="font-label-sm uppercase tracking-wider text-[11px] text-primary font-semibold block">
              Fit Diagnosis:
            </span>
            <p className="text-on-surface leading-relaxed font-body-sm">{customMatchResult.matchExplanation}</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-surface-container-lowest border border-outline-variant/30 space-y-2">
              <span className="font-label-sm text-xs font-semibold text-primary uppercase tracking-wider block">
                Aligned Skills ({customMatchResult.matchedSkills.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {customMatchResult.matchedSkills.length ? (
                  customMatchResult.matchedSkills.map((s) => (
                    <span key={s} className="px-2.5 py-0.5 rounded-md bg-secondary-container text-primary border border-primary/15 text-xs font-sans">
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-on-surface-variant italic">No required keywords found in your skills</span>
                )}
              </div>
            </div>

            <div className="p-4 rounded-lg bg-surface-container-lowest border border-outline-variant/30 space-y-2">
              <span className="font-label-sm text-xs font-semibold text-on-tertiary-container uppercase tracking-wider block">
                Key Missing Requirements ({customMatchResult.missingSkills.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {customMatchResult.missingSkills.length ? (
                  customMatchResult.missingSkills.map((s) => (
                    <span key={s} className="px-2.5 py-0.5 rounded-md bg-tertiary-fixed/30 text-on-tertiary-fixed-variant border border-tertiary/20 text-xs font-sans">
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-primary font-medium">100% requirement coverage</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Saved Bookmarks View */}
      {activeTab === 'saved' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-sm text-base font-serif text-primary">
              Bookmarked Job Listings ({savedJobsList.length})
            </h2>
            <span className="text-xs text-on-surface-variant font-mono">Persisted in PostgreSQL</span>
          </div>

          {savedJobsList.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-xl p-12 text-center space-y-3 border border-outline-variant/30 shadow-sm">
              <Bookmark className="w-10 h-10 text-outline mx-auto" />
              <h3 className="font-headline-sm text-sm font-serif text-primary">No bookmarked positions</h3>
              <p className="font-body-sm text-xs text-on-surface-variant max-w-sm mx-auto">
                Click the bookmark ribbon on any curated job card to save it to your shortlist.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {savedJobsList.map((job) => (
                <div
                  key={job.id}
                  className="bg-surface-container-lowest rounded-xl p-6 space-y-4 border border-outline-variant/30 hover:border-primary/40 transition-colors flex flex-col justify-between shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-headline-sm text-base font-serif text-primary">{job.title}</h3>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-on-surface-variant mt-1 font-mono">
                          <span className="flex items-center gap-1"><Building className="h-3.5 w-3.5" />{job.company}</span>
                          <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{job.location}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleSave(job.id, 0)}
                        className="p-1.5 rounded-md text-primary bg-secondary-container transition-colors cursor-pointer"
                        title="Remove bookmark"
                      >
                        <BookmarkCheck className="w-4 h-4 fill-primary" />
                      </button>
                    </div>

                    <p className="font-body-sm text-xs text-on-surface-variant leading-relaxed line-clamp-3">
                      {job.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(job.required_skills || []).map((s) => (
                        <span key={s} className="px-2 py-0.5 rounded-md bg-surface-container-low text-on-surface-variant border border-outline-variant/30 text-[11px] font-sans">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-outline-variant/20 flex items-center justify-between text-xs">
                    <span className="text-primary font-semibold font-mono">{job.salary_range}</span>
                    {job.url && (
                      <a
                        href={job.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-primary font-semibold hover:underline"
                      >
                        Apply / View Role <ExternalLink className="h-3 w-3" />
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
      {activeTab === 'curated' && results.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-sm text-base font-serif text-primary">
              Ranked Position Fits ({results.length})
            </h2>
            <span className="text-xs text-on-surface-variant font-mono">Sorted by compatibility index</span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {results.map((result) => {
              const isSaved = savedJobIds.includes(result.job.id);
              return (
                <div
                  key={result.job.id}
                  className="bg-surface-container-lowest rounded-xl p-6 space-y-4 border border-outline-variant/30 hover:border-primary/40 transition-colors flex flex-col justify-between shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-headline-sm text-base font-serif text-primary">{result.job.title}</h3>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-on-surface-variant mt-1 font-mono">
                          <span className="flex items-center gap-1"><Building className="h-3.5 w-3.5" />{result.job.company}</span>
                          <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{result.job.location || 'Remote'}</span>
                          {result.job.salary_range && (
                            <span className="flex items-center gap-1 text-primary font-semibold">
                              <DollarSign className="h-3.5 w-3.5" />{result.job.salary_range}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleSave(result.job.id, result.score)}
                          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                            isSaved
                              ? 'text-primary bg-secondary-container'
                              : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
                          }`}
                          title={isSaved ? 'Remove bookmark' : 'Save job match'}
                        >
                          {isSaved ? <BookmarkCheck className="w-4 h-4 fill-primary" /> : <Bookmark className="w-4 h-4" />}
                        </button>
                        <span
                          className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold border tabular-nums ${
                            result.score >= 80
                              ? 'bg-secondary-container text-primary border-primary/20'
                              : result.score >= 50
                              ? 'bg-surface-container-low text-primary border-outline-variant/40'
                              : 'bg-surface-container-low text-on-surface-variant border-outline-variant/30'
                          }`}
                        >
                          {result.score}%
                        </span>
                      </div>
                    </div>

                    <p className="font-body-sm text-xs text-on-surface-variant leading-relaxed">
                      {result.job.description}
                    </p>

                    {/* Transparent fit explanation */}
                    <div className="p-3 rounded-lg bg-surface-container-low border border-outline-variant/20 text-xs space-y-1">
                      <span className="font-label-sm text-[11px] uppercase tracking-wider text-primary font-semibold block">
                        Fit Assessment:
                      </span>
                      <p className="text-on-surface leading-relaxed font-body-sm">{result.matchExplanation}</p>
                    </div>

                    {/* Skills breakdown */}
                    <div className="space-y-2 pt-1">
                      <div>
                        <span className="font-label-sm text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                          Matched Skills ({result.matchedSkills.length})
                        </span>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {result.matchedSkills.length ? (
                            result.matchedSkills.map((skill) => (
                              <span
                                key={skill}
                                className="rounded-md bg-secondary-container border border-primary/15 px-2.5 py-0.5 text-[11px] font-sans text-primary font-medium"
                              >
                                {skill}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-on-surface-variant italic">None currently matched</span>
                          )}
                        </div>
                      </div>

                      {result.missingSkills.length > 0 && (
                        <div>
                          <span className="font-label-sm text-[11px] font-semibold uppercase tracking-wider text-on-tertiary-container">
                            Missing Requirements ({result.missingSkills.length})
                          </span>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {result.missingSkills.map((skill) => (
                              <span
                                key={skill}
                                className="rounded-md bg-tertiary-fixed/30 border border-tertiary/20 px-2.5 py-0.5 text-[11px] font-sans text-on-tertiary-fixed-variant font-medium"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-outline-variant/20 flex items-center justify-between mt-3">
                    <span className="text-[11px] font-mono text-on-surface-variant">
                      {result.job.type || 'Full-time'}
                    </span>
                    {result.job.url && (
                      <a
                        href={result.job.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary font-semibold hover:underline"
                      >
                        View Official Role <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
