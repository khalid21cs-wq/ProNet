// Helpers for database tests. Everything runs inside a transaction that is always rolled back,
// so tests never leave rows behind in the dev database.
import { inspect } from 'node:util';
import { expect } from 'vitest';
import type { Db } from '../src/db.js';

export type Tx = Parameters<Parameters<Db['$transaction']>[0]>[0];

class Rollback extends Error {}

/** Runs `fn` in a transaction and rolls it back. Errors from `fn` are re-thrown. */
export async function rollback(db: Db, fn: (tx: Tx) => Promise<void>): Promise<void> {
  try {
    await db.$transaction(async (tx) => {
      await fn(tx);
      throw new Rollback();
    }, { timeout: 30_000 });
  } catch (e) {
    if (!(e instanceof Rollback)) throw e;
  }
}

/** Everything an error says, including nested driver causes (constraint names live there). */
export function errorText(e: unknown): string {
  return inspect(e, { depth: 8 });
}

/** Expects `fn` to be rejected by the database rule called `name` (constraint or unique index). */
export async function expectRejected(db: Db, name: string, fn: (tx: Tx, f: Fixtures) => Promise<unknown>): Promise<void> {
  let error: unknown;
  try {
    await rollback(db, async (tx) => {
      await fn(tx, await fixtures(tx));
    });
  } catch (e) {
    error = e;
  }
  expect(error, `expected "${name}" to reject the write`).toBeDefined();
  expect(errorText(error)).toContain(name);
}

/** Expects `fn` to succeed (the rule allows it). */
export async function expectAllowed(db: Db, fn: (tx: Tx, f: Fixtures) => Promise<unknown>): Promise<void> {
  await rollback(db, async (tx) => {
    await fn(tx, await fixtures(tx));
  });
}

let seq = 0;

/** A valid user with a profile, unique within the test run. */
export async function makeUser(tx: Tx, overrides: Record<string, unknown> = {}) {
  seq += 1;
  const n = `${process.pid % 10000}${seq}`.padStart(7, '0').slice(-7);
  return tx.user.create({
    data: {
      phone: `+9687${n}`, username: `test_${n}`, firstName: 'Test', lastName: 'User', birthYear: 2000,
      ageVerifiedAt: new Date(), whoYouAre: 'job_seeker', goals: [], profile: { create: {} }, ...overrides,
    },
  });
}

export interface Fixtures {
  a: { id: string };
  b: { id: string };
  company: { id: string };
  job: { id: string };
}

/** Two users, an approved company and an open job. */
async function fixtures(tx: Tx): Promise<Fixtures> {
  const a = await makeUser(tx);
  const b = await makeUser(tx);
  const company = await tx.company.create({ data: { name: 'Test Co', initials: 'TC', status: 'approved', approvedAt: new Date() } });
  const now = new Date();
  const job = await tx.job.create({
    data: { companyId: company.id, createdById: a.id, title: 'Test job', type: 'internship', city: 'Muscat', hoursPerWeek: 20,
      startMonth: '2027-01', field: 'computing', status: 'open', postedAt: now, endsAt: new Date(now.getTime() + 30 * 86_400_000) },
  });
  return { a, b, company, job };
}
