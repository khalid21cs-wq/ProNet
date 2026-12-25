// JOBS-01 list + tracker: authorisation and visibility.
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

describe.skipIf(!hasDatabase)('jobs for candidates (JOBS-01)', () => {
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

  it('the tracker lists my applications with their history, and applied jobs leave my list', async () => {
    const other = await f.user();
    const app = await db.application.create({
      data: { jobId: open.id, applicantId: other.id, events: { create: [{ toStatus: 'applied', actorId: other.id }] } },
    });
    const c = await api(other.id);
    const mine = await c.job.myApplications.query();
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ id: app.id, status: 'applied', job: { id: open.id } });
    expect(mine[0]!.events.map((e) => e.toStatus)).toEqual(['applied']);
    expect((await c.job.list.query()).map((j) => j.id)).not.toContain(open.id);
    // Someone else's applications never show up
    expect(await (await api(student.id)).job.myApplications.query()).toEqual([]);
  });
});
