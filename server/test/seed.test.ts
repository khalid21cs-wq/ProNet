// FND-03: test data (DECISIONS #82). Runs the real seed against the dev database (insert-missing
// only, so it's safe), then checks it can run twice and covers the cases stories will need.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getDb } from '../src/db.js';
import { DEMO, DEMO_ACCOUNT_IDS, DEMO_JOB_ID } from '../prisma/seed/demo.js';
import { companyId, seedId, userId } from '../prisma/seed/ids.js';
import { buildSeed, seed } from '../prisma/seed/index.js';
import { hasDatabase } from './helpers.js';

describe('seed ids', () => {
  it('are stable UUIDs derived from the mock ids', () => {
    expect(seedId('user', 'u_khalsa')).toBe(seedId('user', 'u_khalsa'));
    expect(seedId('user', 'u_khalsa')).not.toBe(seedId('user', 'u_noor'));
    expect(seedId('user', 'u_khalsa')).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('never repeat within one seed', () => {
    const d = buildSeed();
    for (const [name, rows] of Object.entries(d)) {
      if (!Array.isArray(rows) || !rows.length || !('id' in rows[0])) continue;
      const ids = rows.map((r: { id: string }) => r.id);
      expect(new Set(ids).size, name).toBe(ids.length);
    }
  });
});

describe('demo data (26 Dec 2026)', () => {
  const d = buildSeed();
  it('has the three demo accounts, all active, without passwords in the seed', () => {
    for (const id of DEMO_ACCOUNT_IDS) {
      const u = d.users.find((x) => x.id === id);
      expect(u, id).toBeDefined();
      expect(u!.accountStatus ?? 'active').toBe('active');
      expect(u!.passwordHash ?? null).toBeNull();
    }
  });
  it('the demo job is open at Northstar, which the recruiter owns, with a required first question', () => {
    const job = d.jobs.find((j) => j.id === DEMO_JOB_ID)!;
    expect(job.status).toBe('open');
    expect(job.companyId).toBe(companyId('co_northstar'));
    expect(d.companies.find((c) => c.id === job.companyId)!.status).toBe('approved');
    expect(d.members.find((m) => m.userId === userId(DEMO.recruiter))).toMatchObject({ companyId: job.companyId, role: 'owner' });
    expect(d.screening.filter((q) => q.jobId === DEMO_JOB_ID).sort((a, b) => a.position - b.position)[0]!.required).toBe(true);
  });
  it('the student has not applied to the demo job, and the backup has applied to nothing', () => {
    expect(d.applications.some((a) => a.jobId === DEMO_JOB_ID && a.applicantId === userId(DEMO.student))).toBe(false);
    expect(d.applications.some((a) => a.applicantId === userId(DEMO.backup))).toBe(false);
  });
});

describe.skipIf(!hasDatabase)('seed (FND-03)', () => {
  const db = getDb(process.env.DATABASE_URL!);
  beforeAll(() => seed(db), 60_000);
  afterAll(() => db.$disconnect());

  const distinct = async (sql: string) => (await db.$queryRawUnsafe<{ v: string }[]>(sql)).map((r) => r.v).sort();

  it('is re-runnable: a second run inserts nothing', async () => {
    const again = await seed(db);
    expect(Object.values(again).every((n) => n === 0), JSON.stringify(again)).toBe(true);
  });

  it('keeps the mock store ids', async () => {
    const khalsa = await db.user.findUnique({ where: { id: seedId('user', 'u_khalsa') }, include: { profile: true } });
    expect(khalsa?.username).toBe('khalsa.said');
    expect(khalsa?.profile?.university).toBe('Sultan Qaboos University');
    expect((await db.job.findUnique({ where: { id: seedId('job', 'j_ns_fe') } }))?.title).toBe('Junior Front-end Developer');
  });

  it('has about 60 users across personas and name scripts', async () => {
    expect(await db.user.count()).toBeGreaterThanOrEqual(60);
    expect(await distinct(`select distinct "whoYouAre"::text as v from "User"`)).toEqual(
      ['employee', 'fresh_graduate', 'job_seeker', 'retired', 'university_student']);
    // Arabic-only (no Latin spelling), Latin-only, bilingual
    expect(await db.user.count({ where: { firstName: { startsWith: 'سارة' }, nameAlt: null } })).toBe(1);
    expect(await db.user.count({ where: { username: 'daniel.moreau', nameAlt: null } })).toBe(1);
    expect(await db.user.count({ where: { nameAlt: { not: null } } })).toBeGreaterThan(20);
  });

  it('covers every status', async () => {
    expect(await distinct(`select distinct status::text as v from "Company"`)).toEqual(['approved', 'draft', 'pending', 'rejected']);
    expect(await distinct(`select distinct status::text as v from "Job"`)).toEqual(['closed', 'draft', 'open']);
    expect(await distinct(`select distinct type::text as v from "Job"`)).toEqual(['freelance', 'full_time', 'gig', 'internship', 'part_time']);
    expect(await distinct(`select distinct status::text as v from "Application"`)).toEqual(
      ['accepted', 'applied', 'hired', 'in_review', 'interview', 'not_selected', 'shortlisted', 'withdrawn']);
    expect(await distinct(`select distinct status::text as v from "ConnectionRequest"`)).toEqual(['accepted', 'blocked', 'ignored', 'pending', 'withdrawn']);
    expect(await distinct(`select distinct format::text as v from "Post"`)).toEqual(['long', 'pronode', 'video']);
    expect(await distinct(`select distinct "accountStatus"::text as v from "User"`)).toEqual(['active', 'deleting', 'suspended']);
  });

  it('has the edge cases', async () => {
    const full = await db.user.findUnique({ where: { username: 'complete.profile' }, include: { skills: true, docvItems: true } });
    expect(full?.skills).toHaveLength(30);
    expect(full?.docvItems.filter((i) => i.section === 'spotlight')).toHaveLength(6);
    expect(new Set(full?.docvItems.map((i) => i.section)).size).toBe(11);
    const max = await db.user.findUnique({ where: { username: 'abcdefghij.klmnopqrst_uvwxyz12' }, include: { profile: true } });
    expect(max?.profile?.headline).toHaveLength(120);
    expect(max?.profile?.about).toHaveLength(2600);
    const empty = await db.user.findUnique({ where: { username: 'new.user' }, include: { skills: true, connections: true, docvItems: true } });
    expect([empty?.skills.length, empty?.connections.length, empty?.docvItems.length]).toEqual([0, 0, 0]);
    expect(await db.connection.count({ where: { ownerId: seedId('user', 'u_gen_hub') } })).toBe(40);
    expect(await db.connection.count({ where: { ownerId: seedId('user', 'u_gen_one') } })).toBe(1);
    expect(await db.user.count({ where: { phone: null } })).toBeGreaterThan(0);
    expect(await db.postNode.count({ where: { postId: seedId('post', 'gp_ten_nodes') } })).toBe(10);
  });

  it('is consistent: both sides of each connection, six circles each, counters match rows', async () => {
    const oneSided = await db.$queryRaw<{ n: bigint }[]>`
      select count(*) as n from "Connection" c
      where not exists (select 1 from "Connection" r where r."ownerId" = c."otherId" and r."otherId" = c."ownerId")`;
    expect(Number(oneSided[0]!.n)).toBe(0);
    const circles = await db.$queryRaw<{ n: bigint }[]>`
      select count(*) as n from "User" u where (select count(*) from "Circle" c where c."ownerId" = u.id and c."defaultKey" is not null) <> 6`;
    expect(Number(circles[0]!.n)).toBe(0);
    const badCompanyCounts = await db.$queryRaw<{ n: bigint }[]>`
      select count(*) as n from "Company" c where c."followerCount" <> (select count(*) from "Follow" f where f."followeeCompanyId" = c.id)`;
    expect(Number(badCompanyCounts[0]!.n)).toBe(0);
    const badJobCounts = await db.$queryRaw<{ n: bigint }[]>`
      select count(*) as n from "Job" j where j."applicantCount" <> (select count(*) from "Application" a where a."jobId" = j.id)`;
    expect(Number(badJobCounts[0]!.n)).toBe(0);
    const noHistory = await db.application.count({ where: { events: { none: {} } } });
    expect(noHistory).toBe(0);
  });

  it('uses only made-up company domains', async () => {
    const domains = (await db.company.findMany({ where: { workEmailDomain: { not: null } } })).map((c) => c.workEmailDomain!);
    expect(domains.length).toBeGreaterThan(0);
    for (const d of domains) expect(d).toMatch(/\.test$/);
  });
});
