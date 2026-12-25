// Real rows for API tests of jobs and applications (JOBS-*, HIRE-*), removed again by cleanup().
// The router writes through its own connection, so these can't live in a rolled-back transaction.
import { createSession, SESSION_COOKIE } from '../src/auth/session.js';
import type { Db } from '../src/db.js';
import type { Prisma } from '../src/generated/prisma/client.js';
import { CookieJar } from './helpers.js';

const DAY = 86_400_000;

export function jobFixtures(db: Db, tag: string) {
  const users: string[] = [];
  const companies: string[] = [];
  let n = 0;

  async function user(extra: Partial<Prisma.UserCreateInput> = {}) {
    n += 1;
    const k = `${tag}${String(n).padStart(2, '0')}`.slice(-7).padStart(7, '0');
    const u = await db.user.create({
      data: {
        phone: `+9687${k}`, username: `jobs_${tag}_${n}`, firstName: 'Jobs', lastName: `Tester ${n}`, birthYear: 2001,
        ageVerifiedAt: new Date(), whoYouAre: 'university_student', goals: [], profile: { create: { headline: 'Student' } }, ...extra,
      },
      select: { id: true, username: true },
    });
    users.push(u.id);
    return u;
  }

  async function company(status: 'approved' | 'pending' = 'approved', owner?: { id: string }, role: 'owner' | 'recruiter' | 'marketing' = 'owner') {
    const c = await db.company.create({
      data: { name: `Jobs Test ${tag} ${companies.length + 1}`, initials: 'JT', status, approvedAt: status === 'approved' ? new Date() : null },
      select: { id: true },
    });
    companies.push(c.id);
    if (owner) await db.companyMember.create({ data: { companyId: c.id, userId: owner.id, role, joinedVia: 'created_company' } });
    return c;
  }

  async function job(companyId: string, createdById: string, extra: Partial<Prisma.JobUncheckedCreateInput> = {}) {
    const now = new Date();
    return db.job.create({
      data: {
        companyId, createdById, title: `Test job ${tag}`, type: 'internship', city: 'Muscat', hoursPerWeek: 20, startMonth: '2027-02',
        field: 'computing', status: 'open', postedAt: new Date(now.getTime() - DAY), endsAt: new Date(now.getTime() + 20 * DAY),
        screening: { create: [{ position: 0, text: 'Why us?', required: true }, { position: 1, text: 'A link?', required: false }] },
        ...extra,
      },
      select: { id: true, screening: { select: { id: true, required: true }, orderBy: { position: 'asc' } } },
    });
  }

  /** A cookie jar signed in as `userId` (a real session row). */
  async function signedIn(userId: string) {
    const s = await createSession(db, userId);
    const jar = new CookieJar();
    jar.cookies.set(SESSION_COOKIE, s.token);
    return jar;
  }

  async function cleanup() {
    // Jobs, applications, answers and events go with their company / user (cascade).
    await db.company.deleteMany({ where: { id: { in: companies } } });
    await db.user.deleteMany({ where: { id: { in: users } } });
  }

  return { user, company, job, signedIn, cleanup };
}
