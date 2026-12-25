// The recruiter's workspace (demo slice): HIRE-06 applicants list.
// Only members of the job's company with the owner or recruiter role see candidates (marketing doesn't, #18).
// No match % is returned until JOBS-05 scores on the server (#114).
import { z } from 'zod';
import type { TeamRole } from '../generated/prisma/client.js';
import type { Db } from '../db.js';
import { appError, authedProcedure, router } from '../trpc.js';

const CANDIDATE_ROLES: TeamRole[] = ['owner', 'recruiter'];

/** My membership in a company, if my role may see candidates. */
async function candidateAccess(db: Pick<Db, 'companyMember'>, userId: string, companyId: string) {
  const m = await db.companyMember.findFirst({ where: { userId, companyId }, select: { role: true } });
  return m && CANDIDATE_ROLES.includes(m.role) ? m : null;
}

const uuid = z.uuid();

const applicantSelect = {
  id: true, username: true, firstName: true, lastName: true,
  profile: { select: { headline: true, city: true, university: true, gradYear: true, hue: true, about: true } },
} as const;

export const workspaceRouter = router({
  /** My company's jobs with the number of active applications (HIRE-06 entry point). */
  jobs: authedProcedure.query(async ({ ctx }) => {
    const m = await ctx.db.companyMember.findUnique({ where: { userId: ctx.userId }, select: { role: true, company: { select: { id: true, name: true, status: true } } } });
    if (!m) throw appError('auth.forbidden', 'FORBIDDEN');
    const jobs = await ctx.db.job.findMany({
      where: { companyId: m.company.id, hiddenAt: null },
      select: {
        id: true, title: true, type: true, status: true, payMin: true, payMax: true, unpaid: true, endsAt: true, postedAt: true,
        _count: { select: { applications: { where: { status: { not: 'withdrawn' } } } } },
      },
      orderBy: [{ status: 'asc' }, { postedAt: 'desc' }, { id: 'asc' }],
    });
    return {
      company: m.company,
      canSeeCandidates: CANDIDATE_ROLES.includes(m.role),
      jobs: jobs.map(({ _count, ...j }) => ({ ...j, applicants: _count.applications })),
    };
  }),

  /** HIRE-06: everyone who applied to one of my company's jobs (not withdrawn), newest first. */
  applicants: authedProcedure.input(z.object({ jobId: uuid })).query(async ({ ctx, input }) => {
    const job = await ctx.db.job.findUnique({ where: { id: input.jobId }, select: { id: true, title: true, companyId: true, status: true } });
    // Same answer for "no such job" and "not your company's job": nothing leaks about other companies.
    if (!job || !(await candidateAccess(ctx.db, ctx.userId, job.companyId))) throw appError('not_found', 'NOT_FOUND');
    const apps = await ctx.db.application.findMany({
      where: { jobId: job.id, status: { not: 'withdrawn' } },
      select: { id: true, status: true, createdAt: true, lastStatusAt: true, seenByRecruiterAt: true, applicant: { select: applicantSelect } },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
    return { job: { id: job.id, title: job.title, status: job.status }, applications: apps };
  }),
});
