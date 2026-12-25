// Seeds test data (DECISIONS #82). Run: npm run db:seed   (npm run db:reset rebuilds and seeds)
// Re-runnable: only missing rows are inserted. Never runs when APP_MODE=production.
import { getDb } from '../src/db.js';
import { loadDotEnvFile, loadEnv } from '../src/env.js';
import { seed } from './seed/index.js';

loadDotEnvFile('.env');
const env = loadEnv();
if (env.APP_MODE === 'production') {
  console.error('Refusing to seed: APP_MODE=production. Test data never goes into production.');
  process.exit(1);
}

const target = new URL(env.DATABASE_URL);
console.log(`Seeding ${target.hostname}:${target.port || 5432}${target.pathname} as ${decodeURIComponent(target.username)}`);

const db = getDb(env.DATABASE_URL);
try {
  const counts = await seed(db);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  for (const [table, n] of Object.entries(counts)) console.log(`  ${table.padEnd(24)} ${n}`);
  console.log(total ? `Seed: ${total} rows inserted.` : 'Seed: nothing to insert (already seeded).');
} finally {
  await db.$disconnect();
}
