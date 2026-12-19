// Prisma client over node-postgres (Prisma 7 driver adapter).
// One client per process: Vercel reuses warm function instances, so the pool survives between requests.
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';

export type Db = PrismaClient;

let cached: { url: string; db: Db } | undefined;

export function getDb(databaseUrl: string): Db {
  if (cached?.url === databaseUrl) return cached.db;
  // Small pool: on Supabase the transaction pooler does the real pooling.
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl, max: 5 }) });
  cached = { url: databaseUrl, db };
  return db;
}

/** True if the database answers. Never throws. */
export async function pingDb(db: Pick<Db, '$queryRaw'>): Promise<boolean> {
  try {
    await db.$queryRaw`select 1`;
    return true;
  } catch {
    return false;
  }
}
