// HIRE-06 applicants list, HIRE-07 candidate review + status moves: who may see and change what.
import { TRPCClientError } from '@trpc/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getDb } from '../src/db.js';
import { appRouter } from '../src/router.js';
import { canMove, FLOW } from '../src/routers/workspace.js';
import type { AppStatus } from '../src/generated/prisma/client.js';
import { clientFor, CookieJar, dbDeps, hasDatabase } from './helpers.js';
import { jobFixtures } from './job-fixtures.js';

async function failure(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    expect(e).toBeInstanceOf(TRPCClientError);
    return (e as TRPCClientError<never>).data as unknown as { appCode: string; httpStatus: number };
  }
  throw new Error('expected the call to fail');
}

describe('status rules (HIRE-07)', () => {
  const ALL: AppStatus[] = [...FLOW, 'not_selected', 'withdrawn'];
  it('moves forward only, up to Accepted; Hired only from Accepted', () => {
    expect(canMove('applied', 'in_review')).toBe(true);
    expect(canMove('applied', 'interview')).toBe(true);
    expect(canMove('applied', 'accepted')).toBe(true);
    expect(canMove('applied', 'hired')).toBe(false);
    expect(canMove('accepted', 'hired')).toBe(true);
    expect(canMove('interview', 'shortlisted')).toBe(false);
    expect(canMove('in_review', 'in_review')).toBe(false);
  });
  it('Not selected only before Accepted; final statuses never move', () => {
    for (const s of ['applied', 'in_review', 'shortlisted', 'interview'] as AppStatus[]) expect(canMove(s, 'not_selected')).toBe(true);
    expect(canMove('accepted', 'not_selected')).toBe(false);
    for (const from of ['hired', 'not_selected', 'withdrawn'] as AppStatus[]) {
      for (const to of ALL) expect(canMove(from, to), `${from} → ${to}`).toBe(false);
    }
  });
});

describe.skipIf(!hasDatabase)('workspace (HIRE-06, HIRE-07)', () => {
  const db = getDb(process.env.DATABASE_URL!);
  const deps = dbDeps(db);
  const f = jobFixtures(db, `${(process.pid + 7) % 100000}`.padStart(5, '0'));
  let owner: { id: string }, recruiter: { id: string }, marketing: { id: string }, rival: { id: string };
  let candidate: { id: string }, withdrawnUser: { id: string }, phoneUser: { id: string };
  let job: Awaited<ReturnType<typeof f.job>>;
  let appId: string, withdrawnId: string, phoneAppId: string;
  const api = async (userId: string) => clientFor(appRouter, deps, await f.signedIn(userId));

  beforeAll(async () => {
    owner = await f.user(); recruiter = await f.user(); marketing = await f.user(); rival = await f.user();
    candidate = await f.user(); withdrawnUser = await f.user(); phoneUser = await f.user();
    const co = await f.company('approved', owner);
    await db.companyMember.create({ data: { companyId: co.id, userId: recruiter.id, role: 'recruiter', joinedVia: 'invite' } });
    await db.companyMember.create({ data: { companyId: co.id, userId: marketing.id, role: 'marketing', joinedVia: 'invite' } });
    await f.company('approved', rival);
    job = await f.job(co.id, owner.id);
    const mk = async (applicantId: string, status: AppStatus = 'applied', includePhone = false) => (await db.application.create({
      data: { jobId: job.id, applicantId, status, includePhone, events: { create: [{ toStatus: 'applied', actorId: applicantId }] },
        answers: { create: [{ questionId: job.screening[0]!.id, answer: 'Because.' }] } },
    })).id;
    appId = await mk(candidate.id);
    withdrawnId = await mk(withdrawnUser.id, 'withdrawn');
    phoneAppId = await mk(phoneUser.id, 'applied', true);
  });
  afterAll(() => f.cleanup());

  it('needs a session', async () => {
    const anon = clientFor(appRouter, deps, new CookieJar());
    expect((await failure(anon.workspace.jobs.query())).appCode).toBe('auth.required');
    expect((await failure(anon.workspace.applicants.query({ jobId: job.id }))).appCode).toBe('auth.required');
  });

  it('jobs: my company only; people without a company are refused', async () => {
    const mine = await (await api(owner.id)).workspace.jobs.query();
    expect(mine.jobs.map((j) => j.id)).toEqual([job.id]);
    expect(mine.jobs[0]!.applicants).toBe(2); // withdrawn not counted
    expect(mine.canSeeCandidates).toBe(true);
    expect((await (await api(marketing.id)).workspace.jobs.query()).canSeeCandidates).toBe(false);
    expect((await (await api(rival.id)).workspace.jobs.query()).jobs.map((j) => j.id)).not.toContain(job.id);
    expect((await failure((await api(candidate.id)).workspace.jobs.query())).appCode).toBe('auth.forbidden');
  });

  it('applicants: owner and recruiter see them, without withdrawn ones and without a match score', async () => {
    for (const who of [owner, recruiter]) {
      const r = await (await api(who.id)).workspace.applicants.query({ jobId: job.id });
      expect(r.applications.map((a) => a.id).sort()).toEqual([appId, phoneAppId].sort());
      expect(r.applications.map((a) => a.id)).not.toContain(withdrawnId);
      expect(JSON.stringify(r)).not.toMatch(/match/i);
    }
  });

  it('applicants and candidates are hidden from marketing, other companies and candidates (same not_found)', async () => {
    for (const who of [marketing, rival, candidate]) {
      const c = await api(who.id);
      expect((await failure(c.workspace.applicants.query({ jobId: job.id }))).appCode).toBe('not_found');
      expect((await failure(c.workspace.application.query({ id: appId }))).appCode).toBe('not_found');
      expect((await failure(c.workspace.moveApplication.mutate({ id: appId, to: 'in_review' }))).appCode).toBe('not_found');
    }
    expect((await db.application.findUniqueOrThrow({ where: { id: appId } })).status).toBe('applied');
  });

  it('application: answers, history, seen on open; the phone only if the candidate chose to share it', async () => {
    const c = await api(recruiter.id);
    const a = await c.workspace.application.query({ id: appId });
    expect(a.answers).toEqual([{ questionId: job.screening[0]!.id, answer: 'Because.' }]);
    expect(a.events.map((e) => e.toStatus)).toEqual(['applied']);
    expect(a.applicant.phone).toBeNull();
    expect((await db.application.findUniqueOrThrow({ where: { id: appId } })).seenByRecruiterAt).not.toBeNull();
    expect((await c.workspace.application.query({ id: phoneAppId })).applicant.phone).toMatch(/^\+968/);
    expect((await failure(c.workspace.application.query({ id: withdrawnId }))).appCode).toBe('not_found');
  });

  it('moves follow the rules and are recorded; the candidate sees the new status', async () => {
    const c = await api(recruiter.id);
    expect((await failure(c.workspace.moveApplication.mutate({ id: appId, to: 'hired' }))).appCode).toBe('application.badMove');
    expect(await c.workspace.moveApplication.mutate({ id: appId, to: 'in_review' })).toMatchObject({ status: 'in_review' });
    expect((await failure(c.workspace.moveApplication.mutate({ id: appId, to: 'in_review' }))).appCode).toBe('application.badMove');
    await c.workspace.moveApplication.mutate({ id: appId, to: 'interview' });

    const events = await db.applicationStatusEvent.findMany({ where: { applicationId: appId }, orderBy: { createdAt: 'asc' } });
    expect(events.map((e) => [e.fromStatus, e.toStatus])).toEqual([[null, 'applied'], ['applied', 'in_review'], ['in_review', 'interview']]);
    expect(events.slice(1).every((e) => e.actorId === recruiter.id)).toBe(true);

    const seen = await (await api(candidate.id)).job.myApplications.query();
    expect(seen[0]).toMatchObject({ status: 'interview' });
    expect(seen[0]!.events.map((e) => e.toStatus)).toEqual(['applied', 'in_review', 'interview']);
  });

  it('withdrawn applications can\'t be moved, and invalid targets are refused by Zod', async () => {
    const c = await api(owner.id);
    expect((await failure(c.workspace.moveApplication.mutate({ id: withdrawnId, to: 'in_review' }))).appCode).toBe('not_found');
    expect((await failure(c.workspace.moveApplication.mutate({ id: appId, to: 'withdrawn' as never }))).appCode).toBe('validation');
    expect((await failure(c.workspace.moveApplication.mutate({ id: appId, to: 'applied' as never }))).appCode).toBe('validation');
  });

  it('two recruiters moving at once: one wins, the other is told it changed', async () => {
    const [a, b] = [await api(owner.id), await api(recruiter.id)];
    const results = await Promise.allSettled([
      a.workspace.moveApplication.mutate({ id: phoneAppId, to: 'shortlisted' }),
      b.workspace.moveApplication.mutate({ id: phoneAppId, to: 'not_selected' }),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await db.applicationStatusEvent.count({ where: { applicationId: phoneAppId } })).toBe(2);
  });
});
