import { useEffect, useMemo, useState, useRef } from 'react';
import {
  CheckCircle2,
  Loader2,
  Target,
  Sparkles,
  ExternalLink,
  BookOpen,
  Plus,
  X,
  History,
  Trash2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { generateRoadmap, roadmaps, type RoadmapStep } from '../lib/roadmapData';
import {
  getUserProfile,
  getUserProgress,
  mergeUniqueSkills,
  upsertUserProgress,
  getSavedRoadmaps,
  saveRoadmapRecord,
  updateRoadmapRecord,
  deleteRoadmapRecord,
  subscribeToUserChanges,
  logUserActivity,
  awardXp,
  type RoadmapRecord
} from '../lib/database';

interface GeneratedRoadmap {
  id: string;
  goal: string;
  level: string;
  matchPercentage: number;
  missingSkills: string[];
  steps: RoadmapStep[];
  createdAt: string;
}

export default function RoadmapGenerator() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [targetRole, setTargetRole] = useState('Full Stack Developer');
  const [skillLevel, setSkillLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [careerGoal, setCareerGoal] = useState('Land a High-Growth Mid/Senior Engineering Offer');
  const [skillInput, setSkillInput] = useState('');
  const [userSkills, setUserSkills] = useState<string[]>([]);
  const [completedSkills, setCompletedSkills] = useState<string[]>([]);
  const [activeRoadmap, setActiveRoadmap] = useState<GeneratedRoadmap | null>(null);
  const [allSavedRoadmaps, setAllSavedRoadmaps] = useState<RoadmapRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'current' | 'all'>('current');

  const roleOptions = useMemo(() => Object.keys(roadmaps), []);
  const roleRef = useRef(targetRole);
  const levelRef = useRef(skillLevel);

  useEffect(() => {
    roleRef.current = targetRole;
    levelRef.current = skillLevel;
  }, [targetRole, skillLevel]);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      if (!user) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const [profile, progress, savedList] = await Promise.all([
          getUserProfile(user.id),
          getUserProgress(user.id),
          getSavedRoadmaps(user.id),
        ]);

        if (isMounted) {
          const loadedSkills = profile?.skills?.length
            ? profile.skills
            : ['React', 'TypeScript', 'JavaScript'];
          const completed = progress?.completed_skills ?? [];

          setUserSkills(loadedSkills);
          setCompletedSkills(completed);
          setAllSavedRoadmaps(savedList);

          if (savedList && savedList.length > 0) {
            const latest = savedList[0];
            setTargetRole(latest.goal || roleRef.current);
            setSkillLevel((latest.skill_level as 'beginner' | 'intermediate' | 'advanced') || 'intermediate');
            setActiveRoadmap({
              id: latest.id,
              goal: latest.goal,
              level: latest.skill_level || 'intermediate',
              matchPercentage: latest.match_percentage || 50,
              missingSkills: latest.missing_skills || [],
              steps: (latest.steps as RoadmapStep[]) || [],
              createdAt: latest.created_at || new Date().toISOString(),
            });
          } else {
            const initialRole = roleRef.current;
            const initialLevel = levelRef.current;
            const generated = generateRoadmap(initialRole, loadedSkills, completed);
            const initialId = crypto.randomUUID();
            const newRoadmap: GeneratedRoadmap = {
              id: initialId,
              goal: initialRole,
              level: initialLevel,
              matchPercentage: generated.matchPercentage,
              missingSkills: generated.missingSkills,
              steps: generated.steps,
              createdAt: new Date().toISOString(),
            };
            setActiveRoadmap(newRoadmap);

            void saveRoadmapRecord(user.id, {
              id: initialId,
              goal: initialRole,
              skill_level: initialLevel,
              current_skills: loadedSkills,
              match_percentage: generated.matchPercentage,
              missing_skills: generated.missingSkills,
              steps: generated.steps,
            }).then((saved) => {
              if (isMounted) setAllSavedRoadmaps([saved]);
            });
          }
        }
      } catch (loadError) {
        console.error('Roadmap load error:', loadError);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void loadData();

    const unsubscribeRoadmaps = subscribeToUserChanges('roadmaps', user?.id || '', () => {
      if (user) {
        void getSavedRoadmaps(user.id).then((saved) => {
          if (isMounted) setAllSavedRoadmaps(saved);
        });
      }
    });

    const unsubscribeProgress = subscribeToUserChanges('progress', user?.id || '', () => {
      if (user) {
        void getUserProgress(user.id).then((prog) => {
          if (isMounted && prog?.completed_skills) {
            setCompletedSkills(prog.completed_skills);
          }
        });
      }
    });

    return () => {
      isMounted = false;
      unsubscribeRoadmaps();
      unsubscribeProgress();
    };
  }, [user]);

  const addSkill = () => {
    const value = skillInput.trim();
    if (!value) return;
    setUserSkills((prev) => mergeUniqueSkills(prev, [value]));
    setSkillInput('');
  };

  const removeSkill = (skillToRemove: string) => {
    setUserSkills((prev) => prev.filter((s) => s.toLowerCase() !== skillToRemove.toLowerCase()));
  };

  const generate = async () => {
    if (!user) return;

    setGenerating(true);
    setError(null);

    try {
      const roadmap = generateRoadmap(targetRole, userSkills, completedSkills);
      const newId = crypto.randomUUID();
      const entry: GeneratedRoadmap = {
        id: newId,
        goal: targetRole,
        level: skillLevel,
        matchPercentage: roadmap.matchPercentage,
        missingSkills: roadmap.missingSkills,
        steps: roadmap.steps,
        createdAt: new Date().toISOString(),
      };

      setActiveRoadmap(entry);
      setActiveTab('current');

      const saved = await saveRoadmapRecord(user.id, {
        id: newId,
        goal: targetRole,
        skill_level: skillLevel,
        current_skills: userSkills,
        match_percentage: roadmap.matchPercentage,
        missing_skills: roadmap.missingSkills,
        steps: roadmap.steps,
      });

      setAllSavedRoadmaps((prev) => [saved, ...prev.filter((r) => r.id !== saved.id)]);
      await logUserActivity(user.id, 'roadmap_generated', `Generated new roadmap for ${targetRole}`);
    } catch {
      setError('Could not generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const toggleStep = async (stepId: string) => {
    if (!user || !activeRoadmap) return;

    let toggledSkill: string | undefined;

    const updatedSteps = activeRoadmap.steps.map((step) => {
      if (step.id === stepId) {
        const nextCompleted = !step.completed;
        if (nextCompleted && step.relatedSkill) {
          toggledSkill = step.relatedSkill;
        }
        return { ...step, completed: nextCompleted };
      }
      return step;
    });

    const updatedRoadmap = { ...activeRoadmap, steps: updatedSteps };
    setActiveRoadmap(updatedRoadmap);

    await updateRoadmapRecord(user.id, activeRoadmap.id, { steps: updatedSteps });

    if (toggledSkill) {
      const merged = mergeUniqueSkills(completedSkills, [toggledSkill]);
      setCompletedSkills(merged);
      await upsertUserProgress({ user_id: user.id, completed_skills: merged });
      await awardXp(user.id, 50);
      await logUserActivity(user.id, 'milestone_completed', `Completed roadmap milestone: ${toggledSkill}`);
    }
  };

  const handleDeleteRoadmap = async (id: string) => {
    if (!user) return;
    await deleteRoadmapRecord(user.id, id);
    const filtered = allSavedRoadmaps.filter((r) => r.id !== id);
    setAllSavedRoadmaps(filtered);
    if (activeRoadmap?.id === id) {
      if (filtered.length > 0) {
        const next = filtered[0];
        setActiveRoadmap({
          id: next.id,
          goal: next.goal,
          level: next.skill_level || 'intermediate',
          matchPercentage: next.match_percentage || 50,
          missingSkills: next.missing_skills || [],
          steps: (next.steps as RoadmapStep[]) || [],
          createdAt: next.created_at || new Date().toISOString(),
        });
      } else {
        setActiveRoadmap(null);
      }
    }
  };

  const handleSelectRoadmap = (record: RoadmapRecord) => {
    setActiveRoadmap({
      id: record.id,
      goal: record.goal,
      level: record.skill_level || 'intermediate',
      matchPercentage: record.match_percentage || 50,
      missingSkills: record.missing_skills || [],
      steps: (record.steps as RoadmapStep[]) || [],
      createdAt: record.created_at || new Date().toISOString(),
    });
    setTargetRole(record.goal);
    setActiveTab('current');
  };

  const completedCount = activeRoadmap?.steps.filter((s) => s.completed).length || 0;
  const totalCount = activeRoadmap?.steps.length || 1;
  const progressPercent = Math.round((completedCount / totalCount) * 100);

  const stepsByPhase = useMemo(() => {
    if (!activeRoadmap) return {};
    const grouped: Record<string, RoadmapStep[]> = {};
    for (const step of activeRoadmap.steps) {
      if (!grouped[step.phase]) grouped[step.phase] = [];
      grouped[step.phase].push(step);
    }
    return grouped;
  }, [activeRoadmap]);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 selection:bg-secondary-container selection:text-primary font-body-md">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-primary-container" />
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold">
              Progression Engineering
            </span>
          </div>
          <h1 className="font-headline-lg text-2xl sm:text-3xl font-serif text-primary tracking-tight">
            Career Roadmap
          </h1>
          <p className="font-body-sm text-xs sm:text-sm text-on-surface-variant mt-0.5">
            A clear sequential timeline of milestones to guide your progression to your next level.
          </p>
        </div>

        <div className="flex rounded-lg bg-surface-container p-1 border border-outline-variant/30 text-xs font-medium w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('current')}
            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
              activeTab === 'current'
                ? 'bg-surface-container-lowest text-primary font-semibold border border-outline-variant/40 shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Active Pathway
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'all'
                ? 'bg-surface-container-lowest text-primary font-semibold border border-outline-variant/40 shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Saved Roadmaps ({allSavedRoadmaps.length})
          </button>
        </div>
      </div>

      {activeTab === 'all' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-sm text-base font-serif text-primary">
              Your Persisted Roadmaps ({allSavedRoadmaps.length})
            </h2>
            <span className="text-xs text-on-surface-variant font-mono">Stored in PostgreSQL</span>
          </div>

          {allSavedRoadmaps.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-xl p-12 text-center space-y-3 border border-outline-variant/30 shadow-sm">
              <Target className="w-10 h-10 text-outline mx-auto" />
              <h3 className="font-headline-sm text-sm font-serif text-primary">No saved roadmaps</h3>
              <p className="font-body-sm text-xs text-on-surface-variant max-w-sm mx-auto">
                Generate your first career milestone plan to track your skill acquisition.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {allSavedRoadmaps.map((r) => {
                const steps = (r.steps as RoadmapStep[]) || [];
                const done = steps.filter((s) => s.completed).length;
                const percent = steps.length ? Math.round((done / steps.length) * 100) : 0;
                const isSelected = activeRoadmap?.id === r.id;

                return (
                  <div
                    key={r.id}
                    className={`bg-surface-container-lowest rounded-xl p-5 space-y-4 border transition-colors flex flex-col justify-between shadow-xs ${
                      isSelected
                        ? 'border-primary ring-1 ring-primary/30'
                        : 'border-outline-variant/30 hover:border-primary/40'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-headline-sm text-base font-serif text-primary">{r.goal}</h3>
                          <span className="text-xs text-on-surface-variant font-mono capitalize">{r.skill_level} Level</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-primary px-2.5 py-0.5 rounded-md bg-secondary-container border border-primary/20 tabular-nums">
                            {percent}% Complete
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteRoadmap(r.id)}
                            className="p-1 rounded-md text-on-surface-variant hover:text-error hover:bg-surface-container-low transition-colors cursor-pointer"
                            title="Delete roadmap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="w-full bg-outline-variant/30 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-primary-container h-full transition-all" style={{ width: `${percent}%` }} />
                      </div>

                      <p className="text-xs text-on-surface-variant font-mono">
                        {done} of {steps.length} milestones checked
                      </p>
                    </div>

                    <div className="pt-3 border-t border-outline-variant/20 flex items-center justify-between text-xs">
                      <span className="text-on-surface-variant font-mono text-[11px]">
                        Created {r.created_at ? new Date(r.created_at).toLocaleDateString() : 'Recent'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSelectRoadmap(r)}
                        className="text-primary font-semibold hover:underline cursor-pointer"
                      >
                        {isSelected ? 'Currently Active' : 'View & Track →'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Configuration Form (Stitch Pure White Work Surface) */}
          <div className="bg-surface-container-lowest rounded-xl p-6 sm:p-7 space-y-6 border border-outline-variant/30 shadow-sm">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-label-md text-xs font-semibold text-on-surface mb-1.5">
                  Target Role
                </label>
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary focus:bg-surface-container-lowest transition-colors"
                >
                  {roleOptions.map((role) => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-label-md text-xs font-semibold text-on-surface mb-1.5">
                  Current Seniority
                </label>
                <select
                  value={skillLevel}
                  onChange={(e) => setSkillLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
                  className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary focus:bg-surface-container-lowest transition-colors"
                >
                  <option value="beginner">Junior / Fundamentals</option>
                  <option value="intermediate">Mid-Level (Production)</option>
                  <option value="advanced">Senior / Staff Architect</option>
                </select>
              </div>

              <div>
                <label className="block font-label-md text-xs font-semibold text-on-surface mb-1.5">
                  Strategic Career Objective
                </label>
                <input
                  type="text"
                  value={careerGoal}
                  onChange={(e) => setCareerGoal(e.target.value)}
                  placeholder="e.g. Land $140k+ Senior Full Stack Offer"
                  className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-2 text-xs text-on-surface outline-none focus:border-primary focus:bg-surface-container-lowest transition-colors"
                />
              </div>
            </div>

            {/* Current Skills Tags */}
            <div className="space-y-2 pt-2 border-t border-outline-variant/20">
              <label className="font-label-md text-xs font-semibold text-on-surface block">
                Acquired Candidate Skills ({userSkills.length})
              </label>
              <div className="flex flex-wrap gap-1.5">
                {userSkills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-sans bg-secondary-container text-primary border border-primary/10 font-medium"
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

              <div className="flex gap-2 pt-1 max-w-sm">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="Add skill (e.g. Next.js, Redis)..."
                  className="flex-1 rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-1.5 text-xs text-on-surface outline-none focus:border-primary focus:bg-surface-container-lowest transition-colors"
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

            {error && (
              <div className="p-3 rounded-lg bg-error-container/40 text-on-error-container border border-error-container text-xs font-medium">
                {error}
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                disabled={generating}
                onClick={generate}
                className="px-6 py-2.5 rounded-lg bg-primary text-on-primary font-semibold text-xs hover:bg-primary-container transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating Roadmap & Persisting...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate & Save Structured Roadmap
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Active Roadmap Display */}
          {activeRoadmap && (
            <div className="space-y-6">
              {/* Progress Summary Header */}
              <div className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant/30 space-y-4 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="font-label-sm text-[11px] font-semibold text-secondary uppercase tracking-wider">
                      Active Pathway
                    </span>
                    <h2 className="font-headline-sm text-xl font-serif text-primary mt-0.5">{activeRoadmap.goal}</h2>
                    <p className="font-body-sm text-xs text-on-surface-variant capitalize">
                      {activeRoadmap.level} Seniority Track · {completedCount} of {totalCount} Milestones Completed
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-3xl font-bold font-mono text-primary tabular-nums">{progressPercent}%</span>
                      <span className="font-label-sm text-[10px] text-on-surface-variant block uppercase tracking-wider">
                        Track Completion
                      </span>
                    </div>
                  </div>
                </div>

                <div className="w-full bg-outline-variant/30 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-primary-container h-full transition-all duration-500 rounded-full"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Phases and Step List with Stitch Progression Timeline Ticks */}
              <div className="space-y-6">
                {Object.entries(stepsByPhase).map(([phaseName, phaseSteps], phaseIdx) => {
                  const phaseCompleted = phaseSteps.every((s) => s.completed);

                  return (
                    <div key={phaseName} className="bg-surface-container-lowest rounded-xl p-6 sm:p-7 border border-outline-variant/30 space-y-4 shadow-sm">
                      <div className="flex items-center justify-between pb-3 border-b border-outline-variant/20">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-mono font-bold ${
                              phaseCompleted
                                ? 'bg-secondary-container text-primary border border-primary/20'
                                : 'bg-surface-container-low text-primary border border-outline-variant/30'
                            }`}
                          >
                            {phaseIdx + 1}
                          </span>
                          <h3 className="font-headline-sm text-base font-serif text-primary">{phaseName}</h3>
                        </div>

                        {phaseCompleted && (
                          <span className="text-xs font-mono font-semibold text-primary flex items-center gap-1 bg-secondary-container px-2.5 py-0.5 rounded-md">
                            <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                            Phase Mastered
                          </span>
                        )}
                      </div>

                      <div className="grid gap-2.5">
                        {phaseSteps.map((step) => {
                          const isDone = step.completed;

                          return (
                            <div
                              key={step.id}
                              onClick={() => toggleStep(step.id)}
                              className={`p-4 rounded-lg border transition-all cursor-pointer flex items-start gap-3.5 ${
                                isDone
                                  ? 'bg-surface-container-low/60 border-outline-variant/30 text-on-surface-variant'
                                  : 'bg-surface-container-lowest border-outline-variant/40 hover:border-primary/50'
                              }`}
                            >
                              {/* Stitch Status Pip Node */}
                              <div className="mt-1 shrink-0 flex items-center justify-center">
                                {isDone ? (
                                  <div
                                    className="w-2.5 h-2.5 bg-primary rounded-none shadow-2xs"
                                    title="Milestone Completed"
                                  />
                                ) : (
                                  <div
                                    className="w-2.5 h-2.5 border border-outline rounded-none bg-surface-container-lowest hover:border-primary"
                                    title="Upcoming Milestone"
                                  />
                                )}
                              </div>

                              <div className="space-y-1 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <h4 className={`text-xs sm:text-sm font-semibold font-sans ${isDone ? 'line-through text-on-surface-variant' : 'text-on-surface'}`}>
                                    {step.title}
                                  </h4>
                                  {step.estimatedHours && (
                                    <span className="text-[11px] font-mono text-on-surface-variant shrink-0 tabular-nums">
                                      ~{step.estimatedHours}h
                                    </span>
                                  )}
                                </div>

                                <p className="font-body-sm text-xs text-on-surface-variant leading-relaxed">
                                  {step.description}
                                </p>

                                {step.resources && step.resources.length > 0 && (
                                  <div className="pt-2 flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                                    {step.resources.map((res, rIdx) => (
                                      <a
                                        key={rIdx}
                                        href={res.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 text-[11px] font-sans text-primary font-semibold hover:underline bg-surface-container-low px-2 py-0.5 rounded-md border border-outline-variant/30"
                                      >
                                        <BookOpen className="w-3 h-3" />
                                        {res.title || res.name}
                                        <ExternalLink className="w-2.5 h-2.5" />
                                      </a>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
