// The recruiter's workspace (demo slice): HIRE-06 applicants list, HIRE-07 candidate review + status moves.
// Only members of the job's company with the owner or recruiter role see candidates (marketing doesn't, #18).
// No match % is returned until JOBS-05 scores on the server (#114).
import { z } from 'zod';
import type { AppStatus, TeamRole } from '../generated/prisma/client.js';
import type { Db } from '../db.js';
import { appError, authedProcedure, router } from '../trpc.js';

const CANDIDATE_ROLES: TeamRole[] = ['owner', 'recruiter'];

/** The main path; "not selected" (recruiter) and "withdrawn" (candidate) leave it. */
export const FLOW: AppStatus[] = ['applied', 'in_review', 'shortlisted', 'interview', 'accepted', 'hired'];

/**
 * HIRE-07 status rules (same as the prototype, fixes bugs 9–10):
 * - forward only, to any later step up to Accepted;
 * - Hired only from Accepted;
 * - Not selected from any step before Accepted;
 * - Hired, Not selected and Withdrawn are final.
 */
export function canMove(from: AppStatus, to: AppStatus): boolean {
  const i = FLOW.indexOf(from);
  if (i < 0 || from === 'hired') return false;
  if (to === 'not_selected') return i < FLOW.indexOf('accepted');
  if (to === 'hired') return from === 'accepted';
  const j = FLOW.indexOf(to);
  return j > i && j <= FLOW.indexOf('accepted');
}

/** My membership in a company, if my role may see candidates. */
async function candidateAccess(db: Pick<Db, 'companyMember'>, userId: string, companyId: string) {
  const m = await db.companyMember.findFirst({ where: { userId, companyId }, select: { role: true } });
  return m && CANDIDATE_ROLES.includes(m.role) ? m : null;
}

const uuid = z.uuid();
const MOVE_TARGETS = ['in_review', 'shortlisted', 'interview', 'accepted', 'hired', 'not_selected'] as const;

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

  /** HIRE-07: one application in full. Opening it marks it as seen (the "New" tag goes). */
  application: authedProcedure.input(z.object({ id: uuid })).query(async ({ ctx, input }) => {
    const a = await ctx.db.application.findUnique({
      where: { id: input.id },
      select: {
        id: true, status: true, withPitch: true, includePhone: true, createdAt: true, lastStatusAt: true, seenByRecruiterAt: true,
        job: { select: { id: true, title: true, companyId: true, screening: { select: { id: true, text: true, required: true }, orderBy: { position: 'asc' } } } },
        answers: { select: { questionId: true, answer: true } },
        events: { select: { fromStatus: true, toStatus: true, createdAt: true }, orderBy: { createdAt: 'asc' } },
        applicant: { select: { ...applicantSelect, phone: true, skills: { select: { skill: { select: { slug: true, name: true, nameAr: true } } }, orderBy: { position: 'asc' }, take: 12 } } },
      },
    });
    if (!a || a.status === 'withdrawn' || !(await candidateAccess(ctx.db, ctx.userId, a.job.companyId))) throw appError('not_found', 'NOT_FOUND');
    if (!a.seenByRecruiterAt) await ctx.db.application.update({ where: { id: a.id }, data: { seenByRecruiterAt: new Date() } });
    const { job: { companyId: _c, ...job }, applicant: { phone, skills, ...applicant }, ...rest } = a;
    return {
      ...rest,
      job,
      // The phone number only if the candidate chose to include it when applying.
      applicant: { ...applicant, phone: a.includePhone ? phone : null, skills: skills.map((s) => s.skill) },
    };
  }),

  /** HIRE-07: move an application along the status rules; each move is recorded in its history. */
  moveApplication: authedProcedure
    .input(z.object({ id: uuid, to: z.enum(MOVE_TARGETS) }))
    .mutation(async ({ ctx, input }) => {
      const now = new Date();
      return ctx.db.$transaction(async (tx) => {
        const a = await tx.application.findUnique({ where: { id: input.id }, select: { id: true, status: true, job: { select: { companyId: true } } } });
        if (!a || a.status === 'withdrawn' || !(await candidateAccess(tx, ctx.userId, a.job.companyId))) throw appError('not_found', 'NOT_FOUND');
        if (!canMove(a.status, input.to)) throw appError('application.badMove', 'BAD_REQUEST');
        // Only if nobody changed it meanwhile (another recruiter, or the candidate withdrawing).
        const r = await tx.application.updateMany({
          where: { id: a.id, status: a.status },
          data: { status: input.to, lastStatusAt: now, seenByRecruiterAt: now },
        });
        if (r.count !== 1) throw appError('application.changed', 'CONFLICT');
        await tx.applicationStatusEvent.create({ data: { applicationId: a.id, fromStatus: a.status, toStatus: input.to, actorId: ctx.userId, createdAt: now } });
        return { id: a.id, status: input.to, lastStatusAt: now };
      });
    }),
});
