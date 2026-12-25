// Collects seed rows per table, with helpers that keep related rows consistent
// (both sides of a connection, default circles, status history, counters).
import type { Prisma } from '../../src/generated/prisma/client.js';
import { companyId, seedId, skillId, userId } from './ids.js';

type Relationship = Prisma.ConnectionCreateManyInput['relationship'];
type AppStatus = NonNullable<Prisma.ApplicationCreateManyInput['status']>;

export const DEFAULT_CIRCLES: Relationship[] = ['professor', 'classmate', 'colleague', 'mentor', 'client', 'other'];

/** How the other person labels you. There is no "student"/"mentee" relationship, so those become "other". */
const REVERSE: Record<Relationship, Relationship> = {
  professor: 'other', mentor: 'other', classmate: 'classmate', colleague: 'colleague', client: 'client', other: 'other',
};

const FLOW: AppStatus[] = ['applied', 'in_review', 'shortlisted', 'interview', 'accepted', 'hired'];

const HOUR = 3_600_000;
export const hoursAgo = (h: number) => new Date(Date.now() - h * HOUR);
export const hoursAhead = (h: number) => new Date(Date.now() + h * HOUR);

export class SeedData {
  skills: Prisma.SkillCreateManyInput[] = [];
  users: Prisma.UserCreateManyInput[] = [];
  profiles: Prisma.ProfileCreateManyInput[] = [];
  userSkills: Prisma.UserSkillCreateManyInput[] = [];
  docvItems: Prisma.DocvItemCreateManyInput[] = [];
  circles: Prisma.CircleCreateManyInput[] = [];
  requests: Prisma.ConnectionRequestCreateManyInput[] = [];
  connections: Prisma.ConnectionCreateManyInput[] = [];
  follows: Prisma.FollowCreateManyInput[] = [];
  companies: Prisma.CompanyCreateManyInput[] = [];
  members: Prisma.CompanyMemberCreateManyInput[] = [];
  jobs: Prisma.JobCreateManyInput[] = [];
  jobSkills: Prisma.JobSkillCreateManyInput[] = [];
  screening: Prisma.ScreeningQuestionCreateManyInput[] = [];
  applications: Prisma.ApplicationCreateManyInput[] = [];
  answers: Prisma.ApplicationAnswerCreateManyInput[] = [];
  statusEvents: Prisma.ApplicationStatusEventCreateManyInput[] = [];
  posts: Prisma.PostCreateManyInput[] = [];
  postNodes: Prisma.PostNodeCreateManyInput[] = [];

  /** Database id → seed key ("u_khalsa"), for helpers that work with keys. */
  keyById = new Map<string, string>();
  private phoneSeq = 0;
  private followKeys = new Set<string>();
  private pairs = new Set<string>();

  /** Test phone numbers +968 9000 0001, +968 9000 0002 … (never used with a real SMS driver: seeding refuses APP_MODE=production). */
  nextPhone(): string {
    this.phoneSeq += 1;
    return `+96890000${String(this.phoneSeq).padStart(3, '0')}`;
  }

  /** A user, their profile, their six default circles and their skills. */
  addUser(key: string, user: Omit<Prisma.UserCreateManyInput, 'id'>, profile: Omit<Prisma.ProfileCreateManyInput, 'userId'>, skills: string[] = []): string {
    const id = userId(key);
    this.keyById.set(id, key);
    this.users.push({ id, ...user });
    this.profiles.push({ userId: id, ...profile });
    DEFAULT_CIRCLES.forEach((c, position) => this.circles.push({ id: seedId('circle', `${key}:${c}`), ownerId: id, defaultKey: c, position }));
    skills.forEach((slug, position) => this.userSkills.push({ id: seedId('userSkill', `${key}:${slug}`), userId: id, skillId: skillId(slug), position }));
    return id;
  }

  follow(followerKey: string, target: { user: string } | { company: string }, at: Date): void {
    const k = `${followerKey}>${'user' in target ? `u:${target.user}` : `c:${target.company}`}`;
    if (this.followKeys.has(k)) return;
    this.followKeys.add(k);
    this.follows.push({
      id: seedId('follow', k),
      followerId: userId(followerKey),
      followeeUserId: 'user' in target ? userId(target.user) : null,
      followeeCompanyId: 'company' in target ? companyId(target.company) : null,
      createdAt: at,
    });
  }

  isConnected(a: string, b: string): boolean {
    return this.pairs.has([a, b].sort().join('|'));
  }

  /** An accepted request plus both directed connection rows and follows both ways (as Accept does). */
  connect(fromKey: string, toKey: string, relationship: Relationship, since: Date, note: string): void {
    if (fromKey === toKey || this.isConnected(fromKey, toKey)) return;
    this.pairs.add([fromKey, toKey].sort().join('|'));
    const requestId = seedId('request', `${fromKey}>${toKey}:accepted`);
    const createdAt = new Date(since.getTime() - 24 * HOUR);
    this.requests.push({ id: requestId, fromId: userId(fromKey), toId: userId(toKey), relationship, note, status: 'accepted', respondedAt: since, createdAt });
    const back = REVERSE[relationship];
    this.connections.push(
      { ownerId: userId(fromKey), otherId: userId(toKey), relationship, circleId: seedId('circle', `${fromKey}:${relationship}`), since, requestId },
      { ownerId: userId(toKey), otherId: userId(fromKey), relationship: back, circleId: seedId('circle', `${toKey}:${back}`), since, requestId },
    );
    this.follow(fromKey, { user: toKey }, since);
    this.follow(toKey, { user: fromKey }, since);
  }

  /** A request that is still pending, or was ignored / withdrawn / blocked. */
  request(fromKey: string, toKey: string, relationship: Relationship, note: string, status: 'pending' | 'ignored' | 'withdrawn' | 'blocked', createdAt: Date): void {
    this.requests.push({
      id: seedId('request', `${fromKey}>${toKey}:${status}`),
      fromId: userId(fromKey), toId: userId(toKey), relationship, note, status, createdAt,
      respondedAt: status === 'pending' ? null : new Date(createdAt.getTime() + 6 * HOUR),
    });
  }

  /** An application with a status history that follows the real flow. */
  apply(key: string, a: { job: string; applicant: string; recruiter: string; status: AppStatus; createdAt: Date; lastStatusAt: Date }
    & Partial<Pick<Prisma.ApplicationCreateManyInput, 'withPitch' | 'includePhone' | 'interviewAt' | 'seenByRecruiterAt'>>): string {
    const id = seedId('application', key);
    const { job, applicant, recruiter, status, createdAt, lastStatusAt, ...rest } = a;
    this.applications.push({ id, jobId: job, applicantId: applicant, status, createdAt, lastStatusAt, ...rest });

    let path: AppStatus[];
    if (status === 'withdrawn') path = ['applied', 'withdrawn'];
    else if (status === 'not_selected') path = ['applied', 'in_review', 'not_selected'];
    else path = FLOW.slice(0, FLOW.indexOf(status) + 1);

    const span = lastStatusAt.getTime() - createdAt.getTime();
    path.forEach((to, i) => {
      const at = i === 0 ? createdAt : new Date(createdAt.getTime() + (span * i) / (path.length - 1));
      this.statusEvents.push({
        id: seedId('statusEvent', `${key}:${i}`), applicationId: id, fromStatus: i === 0 ? null : path[i - 1]!, toStatus: to,
        actorId: to === 'applied' || to === 'withdrawn' ? applicant : recruiter, createdAt: at,
      });
    });
    return id;
  }

  /** Stored counters must match the rows (#52). */
  finaliseCounters(): void {
    for (const c of this.companies) c.followerCount = this.follows.filter((f) => f.followeeCompanyId === c.id).length;
    for (const j of this.jobs) j.applicantCount = this.applications.filter((a) => a.jobId === j.id).length;
  }
}
