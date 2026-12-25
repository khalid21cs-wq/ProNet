// JOBS-01 list + tracker, JOBS-02 detail, JOBS-03 apply: authorisation, visibility and the apply rules.
import { TRPCClientError } from '@trpc/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getDb } from '../src/db.js';
import { appRouter } from '../src/router.js';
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

const DAY = 86_400_000;

describe.skipIf(!hasDatabase)('jobs for candidates (JOBS-01, JOBS-02, JOBS-03)', () => {
  const db = getDb(process.env.DATABASE_URL!);
  const deps = dbDeps(db);
  const f = jobFixtures(db, `${process.pid % 100000}`.padStart(5, '0'));
  let student: { id: string }, owner: { id: string };
  let open: Awaited<ReturnType<typeof f.job>>;
  const hidden: Record<string, string> = {};
  const api = async (userId: string) => clientFor(appRouter, deps, await f.signedIn(userId));

  beforeAll(async () => {
    student = await f.user();
    owner = await f.user();
    const co = await f.company('approved', owner);
    const pending = await f.company('pending');
    open = await f.job(co.id, owner.id, { title: 'Open job' });
    const now = Date.now();
    hidden.draft = (await f.job(co.id, owner.id, { status: 'draft', postedAt: null, endsAt: null })).id;
    hidden.closed = (await f.job(co.id, owner.id, { status: 'closed' })).id;
    hidden.hiddenAt = (await f.job(co.id, owner.id, { hiddenAt: new Date() })).id;
    hidden.expired = (await f.job(co.id, owner.id, { postedAt: new Date(now - 30 * DAY), endsAt: new Date(now - DAY) })).id;
    hidden.pendingCompany = (await f.job(pending.id, owner.id)).id;
  });
  afterAll(() => f.cleanup());

  it('every procedure needs a session', async () => {
    const anon = clientFor(appRouter, deps, new CookieJar());
    expect((await failure(anon.job.list.query())).appCode).toBe('auth.required');
    expect((await failure(anon.job.myApplications.query())).appCode).toBe('auth.required');
    expect((await failure(anon.job.get.query({ id: open.id }))).appCode).toBe('auth.required');
    expect((await failure(anon.job.applyFor.mutate({ jobId: open.id, answers: [], withPitch: false, includePhone: false }))).appCode).toBe('auth.required');
  });

  it('list shows open jobs of approved companies only, with no match score', async () => {
    const list = await (await api(student.id)).job.list.query();
    const ids = list.map((j) => j.id);
    expect(ids).toContain(open.id);
    for (const [why, id] of Object.entries(hidden)) expect(ids, why).not.toContain(id);
    const card = list.find((j) => j.id === open.id)!;
    expect(card.company.status).toBe('approved');
    expect(card).not.toHaveProperty('matchScore');
  });

  it('get answers not_found for jobs a candidate may not see, and validates the id', async () => {
    const c = await api(student.id);
    for (const id of Object.values(hidden)) expect((await failure(c.job.get.query({ id }))).appCode).toBe('not_found');
    expect((await failure(c.job.get.query({ id: 'j_ns_fe' }))).appCode).toBe('validation');
  });

  it('company members can see their own drafts', async () => {
    const job = await (await api(owner.id)).job.get.query({ id: hidden.draft! });
    expect(job.status).toBe('draft');
  });

  it('get returns the details, screening questions and no application yet', async () => {
    const job = await (await api(student.id)).job.get.query({ id: open.id });
    expect(job.screening.map((q) => q.required)).toEqual([true, false]);
    expect(job.myApplication).toBeNull();
  });

  describe('apply', () => {
    const base = { withPitch: false, includePhone: true };

    it('needs an answer to every required question', async () => {
      const c = await api(student.id);
      const e = await failure(c.job.applyFor.mutate({ jobId: open.id, answers: [{ questionId: open.screening[1]!.id, answer: 'x' }], ...base }));
      expect(e.appCode).toBe('job.answerRequired');
      const blank = await failure(c.job.applyFor.mutate({ jobId: open.id, answers: [{ questionId: open.screening[0]!.id, answer: '   ' }], ...base }));
      expect(blank.appCode).toBe('job.answerRequired');
    });

    it('rejects answers to another job\'s questions, and over-long answers', async () => {
      const c = await api(student.id);
      const other = await failure(c.job.applyFor.mutate({ jobId: open.id, answers: [{ questionId: '00000000-0000-4000-8000-000000000000', answer: 'x' }], ...base }));
      expect(other.appCode).toBe('validation');
      const long = await failure(c.job.applyFor.mutate({ jobId: open.id, answers: [{ questionId: open.screening[0]!.id, answer: 'x'.repeat(1001) }], ...base }));
      expect(long.appCode).toBe('validation');
    });

    it('refuses jobs that are not open to candidates', async () => {
      const c = await api(student.id);
      for (const id of [hidden.closed!, hidden.expired!, hidden.pendingCompany!, hidden.draft!]) {
        expect((await failure(c.job.applyFor.mutate({ jobId: id, answers: [], ...base }))).appCode).toBe('job.closed');
      }
    });

    it('a recruiter cannot apply to their own company\'s job', async () => {
      const e = await failure((await api(owner.id)).job.applyFor.mutate({ jobId: open.id, answers: [{ questionId: open.screening[0]!.id, answer: 'Mine' }], ...base }));
      expect(e).toMatchObject({ appCode: 'auth.forbidden', httpStatus: 403 });
    });

    it('creates the application, its answers, the first status event and counts the applicant, once', async () => {
      const before = (await db.job.findUniqueOrThrow({ where: { id: open.id } })).applicantCount;
      const c = await api(student.id);
      const app = await c.job.applyFor.mutate({ jobId: open.id, answers: [{ questionId: open.screening[0]!.id, answer: '  Because I like it.  ' }], ...base });
      expect(app.status).toBe('applied');

      const row = await db.application.findUniqueOrThrow({ where: { id: app.id }, include: { answers: true, events: true } });
      expect(row).toMatchObject({ applicantId: student.id, includePhone: true, withPitch: false, matchScoreAtApply: null });
      expect(row.answers.map((a) => a.answer)).toEqual(['Because I like it.']);
      expect(row.events).toHaveLength(1);
      expect(row.events[0]).toMatchObject({ fromStatus: null, toStatus: 'applied', actorId: student.id });
      expect((await db.job.findUniqueOrThrow({ where: { id: open.id } })).applicantCount).toBe(before + 1);

      const again = await failure(c.job.applyFor.mutate({ jobId: open.id, answers: [{ questionId: open.screening[0]!.id, answer: 'Again' }], ...base }));
      expect(again).toMatchObject({ appCode: 'job.alreadyApplied', httpStatus: 409 });
      expect((await db.job.findUniqueOrThrow({ where: { id: open.id } })).applicantCount).toBe(before + 1);
    });

    it('after applying: the job leaves my list, shows my application, and the tracker has it', async () => {
      const c = await api(student.id);
      expect((await c.job.list.query()).map((j) => j.id)).not.toContain(open.id);
      expect((await c.job.get.query({ id: open.id })).myApplication).toMatchObject({ status: 'applied' });
      const mine = await c.job.myApplications.query();
      expect(mine).toHaveLength(1);
      expect(mine[0]).toMatchObject({ status: 'applied', job: { id: open.id } });
      expect(mine[0]!.events.map((e) => e.toStatus)).toEqual(['applied']);
    });

    it('I still see a job I applied to after it closes; others no longer do', async () => {
      await db.job.update({ where: { id: open.id }, data: { status: 'closed' } });
      try {
        expect((await (await api(student.id)).job.get.query({ id: open.id })).status).toBe('closed');
        const stranger = await f.user();
        expect((await failure((await api(stranger.id)).job.get.query({ id: open.id }))).appCode).toBe('not_found');
      } finally {
        await db.job.update({ where: { id: open.id }, data: { status: 'open' } });
      }
    });

    it('two taps at once make one application', async () => {
      const u = await f.user();
      const c = await api(u.id);
      const input = { jobId: open.id, answers: [{ questionId: open.screening[0]!.id, answer: 'Fast' }], ...base };
      const results = await Promise.allSettled([c.job.applyFor.mutate(input), c.job.applyFor.mutate(input)]);
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(await db.application.count({ where: { jobId: open.id, applicantId: u.id } })).toBe(1);
    });
  });
});
