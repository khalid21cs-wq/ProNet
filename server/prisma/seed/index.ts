// Test-data seed (DECISIONS #82): the frontend mock store plus synthetic personas and edge cases.
//
// Re-runnable: every row has a fixed id (seedId) and is inserted with ON CONFLICT DO NOTHING, so a
// second run adds nothing and never overwrites what testers changed. To start from scratch locally,
// use `npm run db:reset`.
import type { Db } from '../../src/db.js';
import { SeedData } from './builder.js';
import { addMock } from './from-mock.js';
import { addSynthetic } from './synthetic.js';

export function buildSeed(): SeedData {
  const d = new SeedData();
  addMock(d);
  addSynthetic(d);
  d.finaliseCounters();
  return d;
}

export type SeedCounts = Record<string, number>;

/** Inserts the seed (missing rows only). Returns rows inserted per table. */
export async function seed(db: Db): Promise<SeedCounts> {
  const d = buildSeed();
  const o = { skipDuplicates: true } as const;
  return db.$transaction(async (tx) => {
    // Order follows the foreign keys.
    const counts: SeedCounts = {};
    counts.Skill = (await tx.skill.createMany({ data: d.skills, ...o })).count;
    counts.User = (await tx.user.createMany({ data: d.users, ...o })).count;
    counts.Profile = (await tx.profile.createMany({ data: d.profiles, ...o })).count;
    counts.UserSkill = (await tx.userSkill.createMany({ data: d.userSkills, ...o })).count;
    counts.DocvItem = (await tx.docvItem.createMany({ data: d.docvItems, ...o })).count;
    counts.Circle = (await tx.circle.createMany({ data: d.circles, ...o })).count;
    counts.Company = (await tx.company.createMany({ data: d.companies, ...o })).count;
    counts.CompanyMember = (await tx.companyMember.createMany({ data: d.members, ...o })).count;
    counts.Follow = (await tx.follow.createMany({ data: d.follows, ...o })).count;
    counts.ConnectionRequest = (await tx.connectionRequest.createMany({ data: d.requests, ...o })).count;
    counts.Connection = (await tx.connection.createMany({ data: d.connections, ...o })).count;
    counts.Job = (await tx.job.createMany({ data: d.jobs, ...o })).count;
    counts.JobSkill = (await tx.jobSkill.createMany({ data: d.jobSkills, ...o })).count;
    counts.ScreeningQuestion = (await tx.screeningQuestion.createMany({ data: d.screening, ...o })).count;
    counts.Application = (await tx.application.createMany({ data: d.applications, ...o })).count;
    counts.ApplicationAnswer = (await tx.applicationAnswer.createMany({ data: d.answers, ...o })).count;
    counts.ApplicationStatusEvent = (await tx.applicationStatusEvent.createMany({ data: d.statusEvents, ...o })).count;
    counts.Post = (await tx.post.createMany({ data: d.posts, ...o })).count;
    counts.PostNode = (await tx.postNode.createMany({ data: d.postNodes, ...o })).count;
    return counts;
  }, { timeout: 60_000 });
}
