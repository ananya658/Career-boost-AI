import { useEffect, useRef, useState } from 'react';
import {
  Upload,
  FileText,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Sparkles,
  Copy,
  Check,
  Target,
  Clock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  calculateResumeScore,
  parseJobDescriptionSkills,
  parseResume,
  recommendMissingSkills,
  type ParsedResume,
} from '../lib/resumeParser';
import {
  getUserProfile,
  mergeUniqueSkills,
  upsertUserProfile,
  getSavedResumes,
  saveResumeRecord,
  deleteResumeRecord,
  subscribeToUserChanges,
  logUserActivity,
  type ResumeRecord
} from '../lib/database';

const TARGET_ROLES = [
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'DevOps Engineer',
  'Data Analyst',
];

function buildAnalysisFromRecord(record: ResumeRecord) {
  const role = record.target_role || 'Full Stack Developer';
  const parsed = parseResume(record.content, role);
  return {
    score: record.ats_score,
    parsed: {
      ...parsed,
      strengths: record.strengths?.length ? record.strengths : parsed.strengths,
      suggestions: record.suggestions?.length ? record.suggestions : parsed.suggestions,
    },
    missingSkills: record.missing_skills || [],
    title: record.title,
    targetRole: role,
    aiNotice: 'Loaded from your saved resume history.',
  };
}

export default function ResumeAnalyzer() {
  const { user, token } = useAuth();

  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'paste' | 'upload'>('paste');
  const [resumeText, setResumeText] = useState('');
  const [targetRole, setTargetRole] = useState('Full Stack Developer');
  const [jobDescription, setJobDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [copiedBulletIdx, setCopiedBulletIdx] = useState<number | null>(null);

  const [analyses, setAnalyses] = useState<ResumeRecord[]>([]);
  const [activeAnalysis, setActiveAnalysis] = useState<{
    score: number;
    parsed: ParsedResume;
    missingSkills: string[];
    title: string;
    targetRole?: string;
    isAiGenerated?: boolean;
    aiNotice?: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let isMounted = true;
    if (!user) return;

    const currentUserId = user.id;

    const loadHistory = async () => {
      try {
        const [profile, saved] = await Promise.all([
          getUserProfile(currentUserId),
          getSavedResumes(currentUserId),
        ]);

        if (isMounted) {
          if (profile?.resume_text) {
            setResumeText(profile.resume_text);
          }
          if (profile?.target_role) {
            setTargetRole(profile.target_role);
          }
          setAnalyses(saved);

          if (saved.length > 0) {
            setActiveAnalysis(buildAnalysisFromRecord(saved[0]));
          }
        }
      } catch (err) {
        console.error('Error loading resume history:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void loadHistory();

    const unsubscribe = subscribeToUserChanges('resumes', currentUserId, () => {
      void getSavedResumes(currentUserId).then((saved) => {
        if (isMounted) setAnalyses(saved);
      });
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [user]);

  const handleFileSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (selected.size > 5 * 1024 * 1024) {
      setError('File size exceeds the 5MB limit. Please upload a smaller file.');
      return;
    }

    const validExtensions = ['.pdf', '.docx', '.txt'];
    const hasValidExt = validExtensions.some((ext) => selected.name.toLowerCase().endsWith(ext));
    if (!hasValidExt) {
      setError('Unsupported file type. Please upload a PDF, DOCX, or TXT resume.');
      return;
    }

    setError(null);
    setFile(selected);
  };

  const handleAnalyze = async () => {
    if (!user) {
      setError('Please sign in to check and save your resume.');
      return;
    }

    let content = resumeText.trim();
    let title = `${targetRole} Resume`;

    if (activeTab === 'upload') {
      if (!file) {
        setError('Please select a resume file (PDF, DOCX, TXT) to upload.');
        return;
      }
      title = file.name.replace(/\.[^/.]+$/, '');
      const lowerName = file.name.toLowerCase();
      let parsedFromFile = '';

      if (lowerName.endsWith('.txt')) {
        parsedFromFile = await file.text();
      } else {
        if (!token) {
          setError('Please sign in to upload PDF or DOCX files, or paste your resume text directly.');
          return;
        }
        try {
          const formData = new FormData();
          formData.append('file', file);
          const parseRes = await fetch('/api/parse-resume', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: formData,
          });
          const data = await parseRes.json().catch(() => ({}));
          if (!parseRes.ok) {
            throw new Error(data.error || 'Could not extract text from uploaded file.');
          }
          parsedFromFile = data.text || '';
        } catch (uploadErr: unknown) {
          setError(
            uploadErr instanceof Error
              ? `${uploadErr.message} You can also paste your resume text in the text tab.`
              : 'Could not extract text from PDF/DOCX file. Please paste your resume text directly.'
          );
          return;
        }
      }

      content = parsedFromFile.trim();
      if (!content) {
        setError('No readable text could be extracted from this file. Please paste your resume text instead.');
        return;
      }
      setResumeText(content);
    }

    if (!content || content.length < 30) {
      setError('Please enter at least 30 characters of your resume so we can check your skills and experience.');
      return;
    }

    setAnalyzing(true);
    setError(null);

    try {
      const parsed = parseResume(content, targetRole);
      let missingSkillsFromJd: string[] = [];

      if (jobDescription.trim()) {
        const jdSkills = parseJobDescriptionSkills(jobDescription);
        missingSkillsFromJd = recommendMissingSkills(parsed.skills, jdSkills);
      }

      const ruleScore = calculateResumeScore(parsed, targetRole);

      let finalScore = ruleScore;
      let finalMissingSkills = missingSkillsFromJd;
      const finalStrengths = [...parsed.strengths];
      let finalSuggestions = [...parsed.suggestions];
      let finalBullets = [...parsed.improvedBullets];
      let usedAi = false;
      let aiNotice = 'Scored using our built-in resume rules (skills, metrics, action verbs, education).';

      try {
        const aiRes = await fetch('/api/ai-analyze-resume', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            resumeText: content,
            targetRole,
            jobDescription,
          }),
        });

        const aiData = await aiRes.json().catch(() => ({}));
        if (aiRes.ok && aiData?.isAiGenerated === true) {
          const aiScore = typeof aiData.score === 'number' ? aiData.score : aiData.atsScore;
          if (typeof aiScore === 'number') {
            finalScore = Math.round((ruleScore + aiScore) / 2);
            usedAi = true;
            aiNotice = `Reviewed with AI (${aiData.provider || 'AI model'}) + structured resume checks.`;
            if (Array.isArray(aiData.missingSkills) && aiData.missingSkills.length) {
              finalMissingSkills = mergeUniqueSkills(finalMissingSkills, aiData.missingSkills);
            }
            if (Array.isArray(aiData.strengths) && aiData.strengths.length) {
              for (const str of aiData.strengths) {
                if (!finalStrengths.includes(str)) finalStrengths.push(str);
              }
            }
            if (Array.isArray(aiData.suggestions) && aiData.suggestions.length) {
              finalSuggestions = [...aiData.suggestions, ...finalSuggestions].slice(0, 6);
            }
            if (Array.isArray(aiData.improvedBullets) && aiData.improvedBullets.length) {
              finalBullets = aiData.improvedBullets.map(String).slice(0, 5);
            }
          }
        } else if (aiData?.error) {
          aiNotice = `Rule-based review active (${aiData.error})`;
        }
      } catch {
        aiNotice = 'Rule-based review active (AI server unreachable).';
      }

      const record: Omit<ResumeRecord, 'user_id'> = {
        id: crypto.randomUUID(),
        title,
        content,
        target_role: targetRole,
        ats_score: finalScore,
        missing_skills: finalMissingSkills,
        strengths: finalStrengths,
        suggestions: finalSuggestions,
        created_at: new Date().toISOString(),
      };

      const saved = await saveResumeRecord(user.id, record);
      setAnalyses((prev) => [saved, ...prev.filter((p) => p.id !== saved.id)]);

      setActiveAnalysis({
        score: finalScore,
        parsed: {
          ...parsed,
          strengths: finalStrengths,
          suggestions: finalSuggestions,
          improvedBullets: finalBullets,
        },
        missingSkills: finalMissingSkills,
        title,
        targetRole,
        isAiGenerated: usedAi,
        aiNotice,
      });

      const profile = await getUserProfile(user.id);
      await upsertUserProfile({
        user_id: user.id,
        resume_text: content,
        target_role: targetRole,
        skills: mergeUniqueSkills(profile?.skills ?? [], parsed.skills),
      });

      await logUserActivity(user.id, 'resume_analyzed', `Checked resume for ${targetRole} (Score: ${finalScore}/100)`);

      setFile(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred while checking your resume.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    try {
      await deleteResumeRecord(user.id, id);
      setAnalyses((prev) => prev.filter((a) => a.id !== id));
      if (activeAnalysis?.title && analyses.length <= 1) {
        setActiveAnalysis(null);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not delete resume check.');
    }
  };

  const handleCopyBullet = (bullet: string, idx: number) => {
    void navigator.clipboard.writeText(bullet);
    setCopiedBulletIdx(idx);
    setTimeout(() => setCopiedBulletIdx(null), 2500);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-[#002720]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 max-w-6xl mx-auto text-[#191C19] dark:text-[#EDF0EC]">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="w-2 h-2 rounded-full bg-[#C96F50]" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#616B66] dark:text-[#9BAAA3]">
            Resume Checker
          </span>
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#002720] dark:text-[#E8F0EC] tracking-tight">
          Check &amp; Improve Your Resume
        </h1>
        <p className="text-xs sm:text-sm text-[#48534E] dark:text-[#9BAAA3] mt-1">
          Check your resume score out of 100, identify missing keywords, and get high-impact bullet point improvements.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Input Form */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 sm:p-7 border border-[#E5E3DC] dark:border-[#2D3934] space-y-5 shadow-xs">
            {/* Target Role Selector */}
            <div>
              <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-2">
                Target Job Title
              </label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3.5 py-2.5 text-xs text-[#002720] dark:text-white font-medium outline-none focus:border-[#002720] dark:focus:border-white transition-colors"
              >
                {TARGET_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            {/* Input Mode Tabs */}
            <div className="flex rounded-xl bg-[#F7F6F2] dark:bg-[#202925] p-1 border border-[#E5E3DC] dark:border-[#2D3934] text-xs font-medium">
              <button
                type="button"
                onClick={() => setActiveTab('paste')}
                className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'paste'
                    ? 'bg-white dark:bg-[#1A221F] text-[#002720] dark:text-white font-semibold shadow-xs'
                    : 'text-[#616B66] dark:text-[#9BAAA3] hover:text-[#002720]'
                }`}
              >
                Paste Resume Text
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'upload'
                    ? 'bg-white dark:bg-[#1A221F] text-[#002720] dark:text-white font-semibold shadow-xs'
                    : 'text-[#616B66] dark:text-[#9BAAA3] hover:text-[#002720]'
                }`}
              >
                Upload File (.pdf, .docx, .txt)
              </button>
            </div>

            {activeTab === 'paste' ? (
              <div>
                <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                  Resume Content
                </label>
                <textarea
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  rows={8}
                  placeholder="Paste your complete resume text here (Summary, Skills, Work Experience, Education)..."
                  className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] p-3.5 text-xs font-sans outline-none focus:border-[#002720] text-[#002720] dark:text-white resize-y transition-colors leading-relaxed"
                />
              </div>
            ) : (
              <div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelection}
                  accept=".pdf,.docx,.txt"
                  className="hidden"
                />
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-[#E5E3DC] dark:border-[#2D3934] hover:border-[#002720] rounded-xl p-8 text-center cursor-pointer transition-colors bg-[#F7F6F2] dark:bg-[#202925]"
                >
                  <Upload className="w-6 h-6 text-[#002720] dark:text-[#A7DFCE] mx-auto mb-2" />
                  <p className="text-xs font-semibold text-[#002720] dark:text-white">
                    {file ? file.name : 'Click to select PDF, DOCX, or TXT'}
                  </p>
                  <p className="text-[11px] text-[#616B66] mt-1">Max file size: 5 MB</p>
                </div>
              </div>
            )}

            {/* Optional Job Description */}
            <div>
              <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-[#002720] dark:text-[#A7DFCE]" />
                Target Job Description (Optional)
              </label>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                rows={3}
                placeholder="Paste a job description here to check missing keywords..."
                className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] p-3 text-xs outline-none focus:border-[#002720] text-[#002720] dark:text-white resize-none transition-colors leading-relaxed"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#FFDAD6]/50 text-[#BA1A1A] border border-[#FFDAD6] text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              disabled={analyzing}
              onClick={handleAnalyze}
              className="w-full py-3 rounded-xl bg-[#002720] dark:bg-[#20493F] text-white font-semibold text-xs hover:bg-[#173D35] disabled:opacity-50 flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer"
            >
              {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {analyzing ? 'Checking your resume...' : 'Check My Resume Score'}
            </button>
          </div>

          {/* Past Analyses */}
          {analyses.length > 0 && (
            <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-5 border border-[#E5E3DC] dark:border-[#2D3934] space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#616B66] dark:text-[#9BAAA3]">
                  Saved Resume Checks ({analyses.length})
                </h3>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {analyses.map((a) => (
                  <div
                    key={a.id}
                    onClick={() => setActiveAnalysis(buildAnalysisFromRecord(a))}
                    className="p-3 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] hover:bg-[#E5E3DC]/40 border border-[#E5E3DC]/60 cursor-pointer transition-colors flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-serif font-semibold text-[#002720] dark:text-white truncate block">{a.title}</span>
                      <span className="text-[10px] text-[#616B66] flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {new Date(a.created_at || '').toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold text-[#002720] bg-[#DBE6D8] px-2 py-0.5 rounded-full text-xs">
                        {a.ats_score}/100
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDelete(a.id);
                        }}
                        className="p-1 hover:text-[#BA1A1A] text-[#616B66] transition-colors cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Results View */}
        <div className="lg:col-span-7 space-y-6">
          {activeAnalysis ? (
            <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 sm:p-7 border border-[#E5E3DC] dark:border-[#2D3934] space-y-6 shadow-xs">
              {/* Score Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E3DC]/80 dark:border-[#2D3934] pb-5">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#C96F50] block">
                    Resume Review Report
                  </span>
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#002720] dark:text-white mt-0.5">
                    {activeAnalysis.title}
                  </h2>
                  <p className="text-xs text-[#48534E] dark:text-[#9BAAA3]">
                    Checked for {activeAnalysis.targetRole || targetRole}
                  </p>
                  {activeAnalysis.aiNotice && (
                    <span className="inline-block mt-1.5 text-[11px] px-2 py-0.5 rounded-md bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC] dark:border-[#2D3934] text-[#48534E] dark:text-[#9BAAA3]">
                      {activeAnalysis.aiNotice}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-[#002720] text-white flex flex-col items-center justify-center font-bold shadow-xs">
                    <span className="text-2xl leading-none">{activeAnalysis.score}</span>
                    <span className="text-[9px] font-normal opacity-80">/ 100</span>
                  </div>
                </div>
              </div>

              {/* Score Explanation */}
              <div className="p-3.5 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC]/70 text-xs text-[#48534E] dark:text-[#9BAAA3] leading-relaxed">
                <strong className="text-[#002720] dark:text-white">Why this score?</strong>{' '}
                Your score combines skills found ({activeAnalysis.parsed.skills.length}), strong action verbs ({activeAnalysis.parsed.experience.length}), measurable numbers/results ({activeAnalysis.parsed.metricsFound.length}), and education details ({activeAnalysis.parsed.education.length > 0 ? 'present' : 'missing'}).
              </div>

              {/* Section Summary Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3.5 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC]/60">
                  <span className="text-[10px] text-[#616B66] font-bold uppercase block">Skills Found</span>
                  <span className="text-xl font-bold text-[#002720] dark:text-white">{activeAnalysis.parsed.skills.length}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC]/60">
                  <span className="text-[10px] text-[#616B66] font-bold uppercase block">Action Verbs</span>
                  <span className="text-xl font-bold text-[#002720] dark:text-white">{activeAnalysis.parsed.experience.length}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC]/60">
                  <span className="text-[10px] text-[#616B66] font-bold uppercase block">Metrics Found</span>
                  <span className="text-xl font-bold text-[#002720] dark:text-white">{activeAnalysis.parsed.metricsFound.length}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC]/60">
                  <span className="text-[10px] text-[#616B66] font-bold uppercase block">Education</span>
                  <span className="text-sm font-bold text-[#002720] dark:text-white leading-loose">
                    {activeAnalysis.parsed.education.length ? 'Included' : 'Missing'}
                  </span>
                </div>
              </div>

              {/* Identified Skills */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-[#002720] dark:text-white">Identified Skills ({activeAnalysis.parsed.skills.length}):</h3>
                <div className="flex flex-wrap gap-1.5">
                  {activeAnalysis.parsed.skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-2.5 py-1 rounded-md bg-[#DBE6D8] text-[#002720] text-xs font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Missing Skills from Job Description */}
              {activeAnalysis.missingSkills.length > 0 && (
                <div className="space-y-2 p-4 rounded-xl bg-[#FFF3EE] dark:bg-[#281D1A] border border-[#F3D7CD] dark:border-[#3D2520]">
                  <span className="text-xs font-bold text-[#C96F50] uppercase tracking-wider block">
                    Recommended Keywords Missing from Resume:
                  </span>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeAnalysis.missingSkills.map((s) => (
                      <span
                        key={s}
                        className="px-2.5 py-1 rounded-md bg-white dark:bg-[#202925] text-[#C96F50] border border-[#F3D7CD] text-xs font-semibold"
                      >
                        + {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Strengths & Tips for Improvement */}
              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC]/70 space-y-2">
                  <span className="text-xs font-bold text-[#002720] dark:text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#173D35]" /> What's Working Well
                  </span>
                  <ul className="space-y-1.5 text-[#48534E] dark:text-[#9BAAA3] pl-4 list-disc">
                    {activeAnalysis.parsed.strengths.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC]/70 space-y-2">
                  <span className="text-xs font-bold text-[#002720] dark:text-white flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#C96F50]" /> Tips for Improvement
                  </span>
                  <ul className="space-y-1.5 text-[#48534E] dark:text-[#9BAAA3] pl-4 list-disc">
                    {activeAnalysis.parsed.suggestions.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* High-Impact Bullet Points */}
              {activeAnalysis.parsed.improvedBullets.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-sm font-bold text-[#002720] dark:text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#C96F50]" />
                      Improved Bullet Points (Click to Copy)
                    </h3>
                  </div>

                  <div className="space-y-2.5">
                    {activeAnalysis.parsed.improvedBullets.map((bullet, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC] dark:border-[#2D3934] flex items-start justify-between gap-3 text-xs leading-relaxed"
                      >
                        <p className="text-[#191C19] dark:text-[#E8F0EC] font-sans">{bullet}</p>
                        <button
                          type="button"
                          onClick={() => handleCopyBullet(bullet, idx)}
                          className="shrink-0 p-1.5 rounded-lg border border-[#E5E3DC] bg-white dark:bg-[#1A221F] text-[#48534E] hover:text-[#002720] transition-colors cursor-pointer"
                          title="Copy bullet"
                        >
                          {copiedBulletIdx === idx ? <Check className="w-3.5 h-3.5 text-[#173D35]" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-12 text-center text-[#616B66] space-y-4 border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-[#DBE6D8] text-[#002720] flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-sm mx-auto">
                <h3 className="font-serif text-base font-bold text-[#002720] dark:text-white">No Resume Checked Yet</h3>
                <p className="text-xs leading-relaxed text-[#48534E] dark:text-[#9BAAA3]">
                  Paste your resume text or upload your file on the left to get your score and recommended improvements.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
