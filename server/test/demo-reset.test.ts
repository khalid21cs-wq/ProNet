// demo:reset removes only the demo students' applications to the demo job and recounts the job.
import { afterAll, describe, expect, it } from 'vitest';
import { createSession, SESSION_COOKIE } from '../src/auth/session.js';
import { getDb } from '../src/db.js';
import { appRouter } from '../src/router.js';
import { DEMO, DEMO_JOB_ID } from '../prisma/seed/demo.js';
import { demoApplications, resetDemo } from '../prisma/seed/demo-reset.js';
import { userId } from '../prisma/seed/ids.js';
import { seed } from '../prisma/seed/index.js';
import { clientFor, CookieJar, dbDeps, hasDatabase } from './helpers.js';

describe.skipIf(!hasDatabase)('demo:reset', () => {
  const db = getDb(process.env.DATABASE_URL!);
  afterAll(() => resetDemo(db));

  it('puts the demo job back as it was, and touches nothing else', async () => {
    await seed(db); // insert-missing: makes sure the demo rows exist
    await resetDemo(db);
    const before = await db.job.findUniqueOrThrow({ where: { id: DEMO_JOB_ID }, select: { applicantCount: true } });
    const othersBefore = await db.application.findMany({ where: { jobId: DEMO_JOB_ID }, select: { id: true, status: true }, orderBy: { id: 'asc' } });
    const totalBefore = await db.application.count();

    // The demo: Khalsa applies, Noor moves her to In review
    const jar = async (key: string) => { const s = await createSession(db, userId(key)); const j = new CookieJar(); j.cookies.set(SESSION_COOKIE, s.token); return j; };
    const khalsa = clientFor(appRouter, dbDeps(db), await jar(DEMO.student));
    const job = await khalsa.job.get.query({ id: DEMO_JOB_ID });
    const q1 = job.screening.find((q) => q.required)!;
    const app = await khalsa.job.applyFor.mutate({ jobId: DEMO_JOB_ID, answers: [{ questionId: q1.id, answer: 'Demo answer' }], withPitch: false, includePhone: false });
    const noor = clientFor(appRouter, dbDeps(db), await jar(DEMO.recruiter));
    await noor.workspace.moveApplication.mutate({ id: app.id, to: 'in_review' });
    expect((await demoApplications(db)).map((a) => a.status)).toEqual(['in_review']);

    const r = await resetDemo(db);
    expect(r.removed).toBe(1);
    expect(await db.application.findUnique({ where: { id: app.id } })).toBeNull();
    expect(await db.applicationStatusEvent.count({ where: { applicationId: app.id } })).toBe(0);
    expect(await db.applicationAnswer.count({ where: { applicationId: app.id } })).toBe(0);
    expect(await db.job.findUniqueOrThrow({ where: { id: DEMO_JOB_ID }, select: { applicantCount: true } })).toEqual(before);
    expect(await db.application.findMany({ where: { jobId: DEMO_JOB_ID }, select: { id: true, status: true }, orderBy: { id: 'asc' } })).toEqual(othersBefore);
    expect(await db.application.count()).toBe(totalBefore);

    // Khalsa can apply again
    expect((await khalsa.job.get.query({ id: DEMO_JOB_ID })).myApplication).toBeNull();
    expect(await resetDemo(db)).toEqual({ removed: 0, applicantCount: before.applicantCount });
  });
});
