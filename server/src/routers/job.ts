// Jobs for candidates (demo slice).
// JOBS-01 list + my applications.
// Every procedure needs a session; what a user may see is decided here, never by the client.
import type { Prisma } from '../generated/prisma/client.js';
import { authedProcedure, router } from '../trpc.js';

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
});
