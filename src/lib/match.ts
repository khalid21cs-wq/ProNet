// Match score (0–100%) — simple, explainable formula, no AI (approved spec "Match score").
// Weights come from the admin panel (settings.weights) so they can change without an app release.
import type { State } from '@/store/store';
import type { Job, User } from '@/types';
import { profileStrength, userById } from './selectors';

export interface MatchLine {
  part: 'skills' | 'availability' | 'location' | 'field' | 'profile';
  points: number; max: number; ok: 'full' | 'half' | 'none';
  /** for skills: per-skill detail */
  skill?: { id: string; state: 'vouched' | 'unvouched' | 'missing'; vouches: number; courseId?: string; gain: number };
}
export interface MatchResult { score: number; lines: MatchLine[] }

function monthIndex(ym: string) { const [y, m] = ym.split('-').map(Number); return y * 12 + (m || 1) - 1; }

export function matchScore(s: State, job: Job, user?: User): MatchResult {
  const u = user ?? userById(s, 'u_khalsa')!;
  const w = s.settings.weights;
  const lines: MatchLine[] = [];

  // Required skills (60%): vouched counts fully, unvouched counts half.
  const per = job.skills.length ? w.skills / job.skills.length : 0;
  let skillPts = 0;
  for (const id of job.skills) {
    const mine = u.skills.find((k) => k.skillId === id);
    const state = !mine ? 'missing' : mine.vouchedBy.length > 0 ? 'vouched' : 'unvouched';
    const pts = state === 'vouched' ? per : state === 'unvouched' ? per / 2 : 0;
    skillPts += pts;
    const course = s.courses.find((c) => c.skillId === id);
    lines.push({ part: 'skills', points: pts, max: per, ok: state === 'vouched' ? 'full' : state === 'unvouched' ? 'half' : 'none',
      skill: { id, state, vouches: mine?.vouchedBy.length ?? 0, courseId: course?.id, gain: state === 'missing' ? per / 2 : state === 'unvouched' ? per / 2 : 0 } });
  }

  // Availability (15%): full if hours and start date fit; half if close.
  const hoursOk = u.availability.hoursPerWeek >= job.hoursPerWeek;
  const hoursClose = u.availability.hoursPerWeek >= job.hoursPerWeek * 0.75;
  const startOk = monthIndex(u.availability.from) <= monthIndex(job.startDate);
  const startClose = monthIndex(u.availability.from) - monthIndex(job.startDate) <= 1;
  const avail = hoursOk && startOk ? 'full' : (hoursClose || hoursOk) && (startOk || startClose) ? 'half' : 'none';
  lines.push({ part: 'availability', points: avail === 'full' ? w.availability : avail === 'half' ? w.availability / 2 : 0, max: w.availability, ok: avail });

  // Location (10%): full if same city or remote.
  const loc = job.remote || job.city === u.city ? 'full' : 'none';
  lines.push({ part: 'location', points: loc === 'full' ? w.location : 0, max: w.location, ok: loc });

  // Field / study (10%)
  const fld = u.field === job.field ? 'full' : 'none';
  lines.push({ part: 'field', points: fld === 'full' ? w.field : 0, max: w.field, ok: fld });

  // Profile strength (5%) = strength% × 5
  const ps = profileStrength(s, u.id).pct;
  const pp = (ps / 100) * w.profile;
  lines.push({ part: 'profile', points: pp, max: w.profile, ok: ps >= 99 ? 'full' : ps > 0 ? 'half' : 'none' });

  const total = skillPts + lines.filter((l) => l.part !== 'skills').reduce((a, l) => a + l.points, 0);
  return { score: Math.round(Math.min(100, total)), lines };
}

/** Score after completing a course for `skillId` (skill added, unvouched until someone vouches). */
export function scoreWithSkill(s: State, job: Job, skillId: string): number {
  const u = userById(s, 'u_khalsa')!;
  if (u.skills.some((k) => k.skillId === skillId)) return matchScore(s, job, u).score;
  const fake: User = { ...u, skills: [...u.skills, { skillId, vouchedBy: [] }] };
  return matchScore(s, job, fake).score;
}
