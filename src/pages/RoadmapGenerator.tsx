import { useEffect, useMemo, useState, useRef } from 'react';
import {
  CheckCircle2,
  Loader2,
  Target,
  Sparkles,
  ExternalLink,
  History,
  Trash2,
  Plus,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { generateRoadmap, roadmaps, type RoadmapStep } from '../lib/roadmapData';
import {
  getUserProfile,
  getUserProgress,
  mergeUniqueSkills,
  upsertUserProgress,
  upsertUserProfile,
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
  const { user, token } = useAuth();

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roadmapNotice, setRoadmapNotice] = useState<string | null>(null);

  const [targetRole, setTargetRole] = useState('Full Stack Developer');
  const [skillLevel, setSkillLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [careerGoal, setCareerGoal] = useState('Land a Mid/Senior Engineering Role');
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
          const loadedSkills = profile?.skills || [];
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
            setActiveRoadmap(null);
          }
        }
      } catch (loadError) {
        console.error('Roadmap load error:', loadError);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void loadData();

    const unsubscribe = subscribeToUserChanges('roadmaps', user?.id || '', () => {
      if (user) void getSavedRoadmaps(user.id).then((list) => isMounted && setAllSavedRoadmaps(list));
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [user]);

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    const merged = mergeUniqueSkills(userSkills, [trimmed]);
    setUserSkills(merged);
    setSkillInput('');
    if (user) {
      void upsertUserProfile({ user_id: user.id, skills: merged });
    }
  };

  const removeSkill = (skillToRemove: string) => {
    const filtered = userSkills.filter((s) => s.toLowerCase() !== skillToRemove.toLowerCase());
    setUserSkills(filtered);
    if (user) {
      void upsertUserProfile({ user_id: user.id, skills: filtered });
    }
  };

  const generate = async () => {
    if (!user) return;
    setGenerating(true);
    setError(null);

    try {
      const fallbackRoadmap = generateRoadmap(targetRole, userSkills, completedSkills, {
        skillLevel,
        careerGoal,
      });

      let matchPercentage = fallbackRoadmap.matchPercentage;
      let missingSkills = fallbackRoadmap.missingSkills;
      let steps = fallbackRoadmap.steps;
      let notice = 'Built from curated role milestones and official documentation.';

      try {
        const res = await fetch('/api/ai-generate-roadmap', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            targetRole,
            skillLevel,
            careerGoal,
            currentSkills: userSkills,
          }),
        });
        const aiData = await res.json().catch(() => ({}));
        if (res.ok && aiData?.isAiGenerated === true && Array.isArray(aiData.steps) && aiData.steps.length > 0) {
          matchPercentage = typeof aiData.matchPercentage === 'number' ? aiData.matchPercentage : matchPercentage;
          missingSkills = Array.isArray(aiData.missingSkills) ? aiData.missingSkills : missingSkills;
          steps = aiData.steps as RoadmapStep[];
          notice = `Generated dynamically with AI (${aiData.provider || 'AI model'}).`;
        } else if (aiData?.error) {
          notice = `Curated curriculum active (${aiData.error})`;
        }
      } catch {
        notice = 'Curated curriculum active (AI server unreachable).';
      }

      setRoadmapNotice(notice);

      const newId = crypto.randomUUID();
      const formattedGoal =
        careerGoal.trim() && careerGoal.trim() !== targetRole
          ? `${targetRole} — ${careerGoal.trim()}`
          : targetRole;

      const newRoadmap: GeneratedRoadmap = {
        id: newId,
        goal: formattedGoal,
        level: skillLevel,
        matchPercentage,
        missingSkills,
        steps,
        createdAt: new Date().toISOString(),
      };

      const saved = await saveRoadmapRecord(user.id, {
        id: newId,
        goal: formattedGoal,
        skill_level: skillLevel,
        current_skills: userSkills,
        match_percentage: matchPercentage,
        missing_skills: missingSkills,
        steps,
      });

      setActiveRoadmap(newRoadmap);
      setActiveTab('current');
      setAllSavedRoadmaps((prev) => [saved, ...prev.filter((r) => r.id !== saved.id)]);
      await logUserActivity(user.id, 'roadmap_generated', `Created career roadmap for ${formattedGoal}`);
    } catch (genErr: unknown) {
      setError(genErr instanceof Error ? genErr.message : 'Could not generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const toggleStep = async (stepId: string) => {
    if (!user || !activeRoadmap) return;
    setError(null);

    let toggledSkill: string | undefined;
    let nextCheckedState = false;

    const updatedSteps = activeRoadmap.steps.map((step) => {
      if (step.id === stepId) {
        nextCheckedState = !step.completed;
        if (step.relatedSkill) {
          toggledSkill = step.relatedSkill;
        }
        return { ...step, completed: nextCheckedState };
      }
      return step;
    });

    const previousRoadmap = activeRoadmap;
    const updatedRoadmap = { ...activeRoadmap, steps: updatedSteps };
    setActiveRoadmap(updatedRoadmap);

    try {
      await updateRoadmapRecord(user.id, activeRoadmap.id, { steps: updatedSteps });

      if (toggledSkill) {
        const nextCompletedSkills = nextCheckedState
          ? mergeUniqueSkills(completedSkills, [toggledSkill])
          : completedSkills.filter((s) => s.toLowerCase() !== toggledSkill!.toLowerCase());
        setCompletedSkills(nextCompletedSkills);
        await upsertUserProgress({ user_id: user.id, completed_skills: nextCompletedSkills });

        if (nextCheckedState) {
          await awardXp(user.id, 50);
          await logUserActivity(user.id, 'milestone_completed', `Completed roadmap step: ${toggledSkill}`);
        }
      }
    } catch (toggleErr: unknown) {
      setActiveRoadmap(previousRoadmap);
      setError(toggleErr instanceof Error ? toggleErr.message : 'Could not save your progress.');
    }
  };

  const handleDeleteRoadmap = async (id: string) => {
    if (!user) return;
    try {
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
    } catch (delErr: unknown) {
      setError(delErr instanceof Error ? delErr.message : 'Could not delete roadmap.');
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
    const matchedRole = roleOptions.find((r) => record.goal.startsWith(r)) || 'Full Stack Developer';
    setTargetRole(matchedRole);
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
        <Loader2 className="h-8 w-8 animate-spin text-[#002720]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 max-w-5xl mx-auto text-[#191C19] dark:text-[#EDF0EC]">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-[#C96F50]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#616B66] dark:text-[#9BAAA3]">
              Career Roadmap
            </span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#002720] dark:text-[#E8F0EC] tracking-tight">
            Plan What Skills to Learn Next
          </h1>
          <p className="text-xs sm:text-sm text-[#48534E] dark:text-[#9BAAA3] mt-1">
            A step-by-step learning path showing what topics to master first, with verified tutorials and documentation.
          </p>
        </div>

        <div className="flex rounded-xl bg-[#F7F6F2] dark:bg-[#202925] p-1 border border-[#E5E3DC] dark:border-[#2D3934] text-xs font-medium w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('current')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeTab === 'current'
                ? 'bg-white dark:bg-[#1A221F] text-[#002720] dark:text-white font-semibold shadow-xs'
                : 'text-[#616B66] dark:text-[#9BAAA3] hover:text-[#002720]'
            }`}
          >
            Active Roadmap
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'all'
                ? 'bg-white dark:bg-[#1A221F] text-[#002720] dark:text-white font-semibold shadow-xs'
                : 'text-[#616B66] dark:text-[#9BAAA3] hover:text-[#002720]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Saved Roadmaps ({allSavedRoadmaps.length})</span>
          </button>
        </div>
      </div>

      {activeTab === 'all' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-base font-bold text-[#002720] dark:text-white">
              Your Saved Roadmaps ({allSavedRoadmaps.length})
            </h2>
          </div>

          {allSavedRoadmaps.length === 0 ? (
            <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-12 text-center space-y-3 border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs">
              <Target className="w-10 h-10 text-[#616B66] mx-auto" />
              <h3 className="font-serif text-base font-bold text-[#002720] dark:text-white">No saved roadmaps</h3>
              <p className="text-xs text-[#48534E] dark:text-[#9BAAA3] max-w-sm mx-auto">
                Generate your first career milestone roadmap to track your skill progress.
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
                    className={`bg-white dark:bg-[#1A221F] rounded-2xl p-5 space-y-4 border transition-colors flex flex-col justify-between shadow-xs ${
                      isSelected
                        ? 'border-[#002720] dark:border-white ring-1 ring-[#002720]/20'
                        : 'border-[#E5E3DC] dark:border-[#2D3934] hover:border-[#002720]/40'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-serif text-base font-bold text-[#002720] dark:text-white">{r.goal}</h3>
                          <span className="text-xs text-[#616B66] capitalize">{r.skill_level} Level</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#002720] px-2.5 py-0.5 rounded-full bg-[#DBE6D8] border border-[#002720]/10 tabular-nums">
                            {percent}% Complete
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteRoadmap(r.id)}
                            className="p-1 rounded-md text-[#616B66] hover:text-[#BA1A1A] transition-colors cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="w-full bg-[#E5E3DC] dark:bg-[#2D3934] h-1.5 rounded-full overflow-hidden">
                        <div className="bg-[#002720] dark:bg-[#77CBB5] h-full transition-all" style={{ width: `${percent}%` }} />
                      </div>

                      <p className="text-xs text-[#616B66]">
                        {done} of {steps.length} milestones checked
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#E5E3DC]/70 dark:border-[#2D3934] flex items-center justify-between text-xs">
                      <span className="text-[#616B66] text-[11px]">
                        Created {r.created_at ? new Date(r.created_at).toLocaleDateString() : 'Recent'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSelectRoadmap(r)}
                        className="text-[#002720] dark:text-[#A7DFCE] font-semibold hover:underline cursor-pointer"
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
          {/* Configuration Form */}
          <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 sm:p-7 space-y-6 border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                  Target Role
                </label>
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-2 text-xs text-[#002720] dark:text-white outline-none focus:border-[#002720] transition-colors"
                >
                  {roleOptions.map((role) => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                  Experience Level
                </label>
                <select
                  value={skillLevel}
                  onChange={(e) => setSkillLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
                  className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-2 text-xs text-[#002720] dark:text-white outline-none focus:border-[#002720] transition-colors"
                >
                  <option value="beginner">Junior / Beginner</option>
                  <option value="intermediate">Mid-Level</option>
                  <option value="advanced">Senior Level</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#002720] dark:text-white mb-1.5">
                  Career Goal
                </label>
                <input
                  type="text"
                  value={careerGoal}
                  onChange={(e) => setCareerGoal(e.target.value)}
                  placeholder="e.g. Land a Senior Developer Offer"
                  className="w-full rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-2 text-xs text-[#002720] dark:text-white outline-none focus:border-[#002720] transition-colors"
                />
              </div>
            </div>

            {/* Current Skills Tags */}
            <div className="space-y-2 pt-2 border-t border-[#E5E3DC]/70 dark:border-[#2D3934]">
              <label className="text-xs font-semibold text-[#002720] dark:text-white block">
                Your Current Skills ({userSkills.length})
              </label>
              <div className="flex flex-wrap gap-1.5">
                {userSkills.map((skill) => (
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
                  className="flex-1 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934] bg-[#F7F6F2] dark:bg-[#202925] px-3 py-1.5 text-xs text-[#002720] dark:text-white outline-none focus:border-[#002720] transition-colors"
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

            {error && (
              <div className="p-3 rounded-xl bg-[#FFDAD6]/50 text-[#BA1A1A] border border-[#FFDAD6] text-xs font-medium">
                {error}
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                disabled={generating}
                onClick={generate}
                className="px-6 py-2.5 rounded-xl bg-[#002720] dark:bg-[#20493F] text-white font-semibold text-xs hover:bg-[#173D35] transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating your roadmap...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate Learning Roadmap
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Active Roadmap Display */}
          {activeRoadmap && (
            <div className="space-y-6">
              {/* Progress Summary Card */}
              <div className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-bold text-[#C96F50] uppercase tracking-wider block">
                      Target Role Roadmap
                    </span>
                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#002720] dark:text-white mt-0.5">
                      {activeRoadmap.goal}
                    </h2>
                    <p className="text-xs text-[#48534E] dark:text-[#9BAAA3]">
                      Milestones Completed: {completedCount} of {activeRoadmap.steps.length} ({progressPercent}%)
                    </p>
                    {roadmapNotice && (
                      <span className="inline-block mt-1.5 text-[11px] px-2 py-0.5 rounded-md bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC] dark:border-[#2D3934] text-[#48534E] dark:text-[#9BAAA3]">
                        {roadmapNotice}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-3.5 py-1.5 rounded-full bg-[#DBE6D8] text-[#002720] font-bold text-xs">
                      {progressPercent}% Complete
                    </span>
                  </div>
                </div>

                <div className="w-full bg-[#E5E3DC] dark:bg-[#2D3934] h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-[#002720] dark:bg-[#77CBB5] h-full transition-all duration-500 rounded-full"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Phases and Milestones */}
              <div className="space-y-6">
                {Object.entries(stepsByPhase).map(([phaseName, phaseSteps], phaseIdx) => (
                  <div
                    key={phaseName}
                    className="bg-white dark:bg-[#1A221F] rounded-2xl p-6 border border-[#E5E3DC] dark:border-[#2D3934] shadow-xs space-y-4"
                  >
                    <div className="flex items-center gap-2.5 pb-3 border-b border-[#E5E3DC]/70 dark:border-[#2D3934]">
                      <span className="w-6 h-6 rounded-full bg-[#002720] text-white flex items-center justify-center font-bold text-xs">
                        {phaseIdx + 1}
                      </span>
                      <h3 className="font-serif text-base font-bold text-[#002720] dark:text-white">
                        {phaseName}
                      </h3>
                    </div>

                    <div className="space-y-3">
                      {phaseSteps.map((step) => (
                        <div
                          key={step.id}
                          className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                            step.completed
                              ? 'bg-[#EBF5E9] dark:bg-[#1C2C25] border-[#D0E8CA] dark:border-[#2E493D]'
                              : 'bg-[#F7F6F2] dark:bg-[#202925] border-[#E5E3DC]/70'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              onClick={() => void toggleStep(step.id)}
                              className={`w-5 h-5 rounded-md mt-0.5 border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                                step.completed
                                  ? 'bg-[#002720] text-white border-[#002720]'
                                  : 'border-[#616B66] bg-white hover:border-[#002720]'
                              }`}
                            >
                              {step.completed && <CheckCircle2 className="w-4 h-4 text-white" />}
                            </button>
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`text-xs font-semibold ${
                                    step.completed
                                      ? 'line-through text-[#616B66] dark:text-[#8D9F95]'
                                      : 'text-[#002720] dark:text-white'
                                  }`}
                                >
                                  {step.title}
                                </span>
                                {step.priority === 'high' && !step.completed && (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#FFF3EE] text-[#C96F50] border border-[#F3D7CD]">
                                    Skill to learn
                                  </span>
                                )}
                                {step.alreadyKnown && !step.completed && (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#DBE6D8] text-[#002720]">
                                    In your skills
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#48534E] dark:text-[#9BAAA3] leading-relaxed">
                                {step.description}
                              </p>
                              {step.projectIdea && (
                                <p className="text-[11px] text-[#173D35] dark:text-[#88D3BF] font-medium">
                                  Practice project: {step.projectIdea}
                                </p>
                              )}
                            </div>
                          </div>

                          {step.resources && step.resources.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-center">
                              {step.resources.map((res, rIdx) => (
                                <a
                                  key={rIdx}
                                  href={res.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#002720] dark:text-[#A7DFCE] hover:underline bg-white dark:bg-[#1A221F] px-2.5 py-1 rounded-lg border border-[#E5E3DC]"
                                >
                                  <span>{res.name || res.title || 'Learning Guide'}</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
