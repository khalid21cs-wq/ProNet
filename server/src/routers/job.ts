// Jobs for candidates (demo slice).
// JOBS-01 list + my applications · JOBS-02 job detail.
// Every procedure needs a session; what a user may see is decided here, never by the client.
import { z } from 'zod';
import type { Prisma } from '../generated/prisma/client.js';
import { appError, authedProcedure, router } from '../trpc.js';

/** A job a candidate may see: open, not past its end, not hidden, from an approved company. */
export const visibleJob = (now: Date): Prisma.JobWhereInput => ({
  status: 'open',
  endsAt: { gt: now },
  hiddenAt: null,
  company: { status: 'approved' },
});

const jobCard = {
  id: true, title: true, type: true, city: true, workMode: true, payMin: true, payMax: true, unpaid: true,
  hoursPerWeek: true, startMonth: true, durationMonths: true, postedAt: true, endsAt: true, applicantCount: true, status: true,
  company: { select: { id: true, name: true, initials: true, hue: true, status: true } },
  skills: { select: { skill: { select: { slug: true, name: true, nameAr: true } } }, orderBy: { createdAt: 'asc' } },
} satisfies Prisma.JobSelect;

type CardRow = Prisma.JobGetPayload<{ select: typeof jobCard }>;
const toCard = ({ skills, ...j }: CardRow) => ({ ...j, skills: skills.map((s) => s.skill) });

const uuid = z.uuid();

export const jobRouter = router({
  /** JOBS-01: open jobs I haven't applied to, newest first. (Match scoring is JOBS-05, not built: no match % is shown.) */
  list: authedProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.job.findMany({
      where: { ...visibleJob(new Date()), applications: { none: { applicantId: ctx.userId } } },
      select: jobCard,
      orderBy: [{ postedAt: 'desc' }, { id: 'asc' }],
      take: 50,
    });
    return rows.map(toCard);
  }),

  /** JOBS-01 tracker tiles + JOBS-04: my applications, latest change first. */
  myApplications: authedProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.application.findMany({
      where: { applicantId: ctx.userId },
      select: {
        id: true, status: true, createdAt: true, lastStatusAt: true, interviewAt: true,
        job: { select: jobCard },
        events: { select: { toStatus: true, createdAt: true }, orderBy: { createdAt: 'asc' } },
      },
      orderBy: [{ lastStatusAt: 'desc' }, { id: 'asc' }],
    });
    return rows.map(({ job, ...a }) => ({ ...a, job: toCard(job) }));
  }),

  /** JOBS-02: one job. Visible if a candidate may see it, if I applied to it, or if it's my company's. */
  get: authedProcedure.input(z.object({ id: uuid })).query(async ({ ctx, input }) => {
    const job = await ctx.db.job.findFirst({
      where: {
        id: input.id,
        OR: [
          visibleJob(new Date()),
          { applications: { some: { applicantId: ctx.userId } } },
          { company: { members: { some: { userId: ctx.userId } } } },
        ],
      },
      select: {
        ...jobCard,
        description: true, requirements: true, field: true,
        company: { select: { id: true, name: true, initials: true, hue: true, status: true, industry: true, size: true, city: true, about: true } },
        createdBy: { select: { firstName: true, lastName: true } },
        screening: { select: { id: true, position: true, text: true, required: true }, orderBy: { position: 'asc' } },
        applications: { where: { applicantId: ctx.userId }, select: { id: true, status: true, lastStatusAt: true } },
      },
    });
    if (!job) throw appError('not_found', 'NOT_FOUND');
    const { applications, skills, ...rest } = job;
    return { ...rest, skills: skills.map((s) => s.skill), myApplication: applications[0] ?? null };
  }),
});
