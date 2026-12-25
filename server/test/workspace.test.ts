// HIRE-06 applicants list: who may see candidates.
import { TRPCClientError } from '@trpc/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getDb } from '../src/db.js';
import { appRouter } from '../src/router.js';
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

describe.skipIf(!hasDatabase)('workspace (HIRE-06)', () => {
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
    }
    expect((await db.application.findUniqueOrThrow({ where: { id: appId } })).status).toBe('applied');
  });
});
