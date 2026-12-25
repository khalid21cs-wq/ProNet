// FND-03, correction (a): RLS with no policies must not block our server, and must block everyone else.
// - A role that OWNS a table, or has BYPASSRLS (the "prisma" role on Supabase), can read and write.
// - A role with neither (like Supabase's anon / authenticated) sees no rows and can't insert,
//   even with full table privileges.
// Locally the app connects as a superuser, so the test uses throwaway roles inside a transaction
// that is rolled back (roles included). Needs the Docker database.
import { afterAll, describe, expect, it } from 'vitest';
import { getDb } from '../src/db.js';
import { errorText, rollback, type Tx } from './db-helpers.js';
import { hasDatabase } from './helpers.js';

async function tables(tx: Tx): Promise<string[]> {
  const rows = await tx.$queryRaw<{ relname: string }[]>`
    select relname from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') order by 1`;
  return rows.map((r) => r.relname);
}

async function setupRoles(tx: Tx): Promise<void> {
  await tx.$executeRawUnsafe('CREATE ROLE pronet_probe_plain NOLOGIN');
  await tx.$executeRawUnsafe('CREATE ROLE pronet_probe_bypass NOLOGIN BYPASSRLS');
  await tx.$executeRawUnsafe('CREATE ROLE pronet_probe_owner NOLOGIN');
  for (const r of ['pronet_probe_plain', 'pronet_probe_bypass', 'pronet_probe_owner']) {
    await tx.$executeRawUnsafe(`GRANT USAGE ON SCHEMA public TO ${r}`);
    await tx.$executeRawUnsafe(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${r}`);
  }
  // A row that definitely exists, inserted as the current (superuser) role.
  await tx.$executeRawUnsafe(`INSERT INTO "Skill" (slug, name) VALUES ('rls-probe', 'RLS probe')`);
}

const count = async (tx: Tx, table: string) =>
  Number((await tx.$queryRawUnsafe<{ n: bigint }[]>(`select count(*) as n from "${table}"`))[0]!.n);

describe.skipIf(!hasDatabase)('Row Level Security (FND-03, correction a)', () => {
  const db = getDb(process.env.DATABASE_URL!);
  afterAll(() => db.$disconnect());

  it('a BYPASSRLS role (like "prisma" on Supabase) can read and write every table', () =>
    rollback(db, async (tx) => {
      await setupRoles(tx);
      await tx.$executeRawUnsafe('SET LOCAL ROLE pronet_probe_bypass');
      expect(await count(tx, 'Skill')).toBeGreaterThan(0);
      await tx.$executeRawUnsafe(`INSERT INTO "Skill" (slug, name) VALUES ('rls-probe-2', 'Written by BYPASSRLS')`);
      await tx.$executeRawUnsafe(`UPDATE "Skill" SET name = 'Updated' WHERE slug = 'rls-probe-2'`);
      expect(await count(tx, 'Skill')).toBeGreaterThan(1);
    }));

  it('the table owner can read and write without BYPASSRLS', () =>
    rollback(db, async (tx) => {
      await setupRoles(tx);
      await tx.$executeRawUnsafe('ALTER TABLE "Skill" OWNER TO pronet_probe_owner');
      await tx.$executeRawUnsafe('SET LOCAL ROLE pronet_probe_owner');
      expect(await count(tx, 'Skill')).toBeGreaterThan(0);
      await tx.$executeRawUnsafe(`INSERT INTO "Skill" (slug, name) VALUES ('rls-probe-3', 'Written by owner')`);
    }));

  it('a role without BYPASSRLS that is not the owner sees no rows in any table', () =>
    rollback(db, async (tx) => {
      await setupRoles(tx);
      const all = await tables(tx);
      await tx.$executeRawUnsafe('SET LOCAL ROLE pronet_probe_plain');
      for (const t of all) expect(await count(tx, t), t).toBe(0);
    }));

  it('a role without BYPASSRLS that is not the owner can\'t insert', async () => {
    let error: unknown;
    try {
      await rollback(db, async (tx) => {
        await setupRoles(tx);
        await tx.$executeRawUnsafe('SET LOCAL ROLE pronet_probe_plain');
        await tx.$executeRawUnsafe(`INSERT INTO "Skill" (slug, name) VALUES ('rls-probe-4', 'Should fail')`);
      });
    } catch (e) {
      error = e;
    }
    expect(errorText(error)).toContain('row-level security');
  });
});
