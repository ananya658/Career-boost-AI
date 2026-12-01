import { dedupeSkills, findMissingSkills, normalizeSkill } from './skills';

export interface Job {
  id: string;
  title: string;
  company: string;
  required_skills: string[];
  preferred_skills?: string[];
  description: string;
  location?: string;
  type?: string;
  salary_range?: string;
  experience_level?: string;
  url?: string;
}

export interface MatchResult {
  job: Job;
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  matchExplanation: string;
  recommendations: string[];
}

export function explainMatchFit(
  score: number,
  matchedSkills: string[],
  missingSkills: string[],
  jobTitle: string
): { matchExplanation: string; recommendations: string[] } {
  let matchExplanation = '';
  const recommendations: string[] = [];

  if (score >= 80) {
    matchExplanation = `Great match (${score}%). You already have most of the skills required for ${jobTitle}, including ${matchedSkills.slice(0, 3).join(', ')}.`;
    if (missingSkills.length > 0) {
      recommendations.push(
        `Mention any familiarity or willingness to learn ${missingSkills.slice(0, 2).join(' and ')} when you apply.`
      );
    }
    recommendations.push('Add measurable numbers to your past work (such as speedups or user growth) to stand out.');
  } else if (score >= 55) {
    matchExplanation = `Good match (${score}%). You meet key requirements (${matchedSkills.slice(0, 3).join(', ')}), and learning ${missingSkills.slice(0, 2).join(', ')} will make your profile even stronger.`;
    recommendations.push(
      `Build a small sample project using ${missingSkills[0] || 'the missing tools'} and add it to your portfolio.`
    );
    recommendations.push('Update your resume summary to highlight skills listed in the job description.');
  } else {
    matchExplanation = `Learning opportunity (${score}%). You bring ${matchedSkills.length ? matchedSkills.join(', ') : 'helpful background'}, and this role mainly asks for ${missingSkills.slice(0, 3).join(', ')}.`;
    recommendations.push(
      `Focus on learning ${missingSkills.slice(0, 2).join(' and ')} using the Career Roadmap first.`
    );
    recommendations.push('Also look at junior or entry-level versions of this role to build experience.');
  }

  return { matchExplanation, recommendations };
}

export function calculateMatch(
  userSkills: string[],
  jobSkills: string[],
  jobTitle = 'Target Role'
): {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  matchExplanation: string;
  recommendations: string[];
} {
  const uniqueUserSkills = dedupeSkills(userSkills);
  const userSkillSet = new Set(uniqueUserSkills.map((skill) => normalizeSkill(skill)));

  const matchedSkills = dedupeSkills(jobSkills).filter((skill) => userSkillSet.has(normalizeSkill(skill)));
  const missingSkills = findMissingSkills(uniqueUserSkills, jobSkills);

  const score = jobSkills.length > 0 ? Math.round((matchedSkills.length / jobSkills.length) * 100) : 0;
  const { matchExplanation, recommendations } = explainMatchFit(score, matchedSkills, missingSkills, jobTitle);

  return {
    score,
    matchedSkills,
    missingSkills,
    matchExplanation,
    recommendations,
  };
}

export function matchJobs(
  userSkills: string[],
  jobs: Job[],
  limit = 12
): MatchResult[] {
  const normalizedSkills = dedupeSkills(userSkills);

  const ranked: MatchResult[] = jobs
    .map((job) => {
      const { score, matchedSkills, missingSkills, matchExplanation, recommendations } = calculateMatch(
        normalizedSkills,
        job.required_skills,
        job.title
      );
      return {
        job,
        score,
        matchedSkills,
        missingSkills,
        matchExplanation,
        recommendations,
      };
    })
    .sort((a, b) => b.score - a.score || b.matchedSkills.length - a.matchedSkills.length);

  return ranked.slice(0, limit);
}
