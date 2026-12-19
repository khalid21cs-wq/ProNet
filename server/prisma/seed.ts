// Test-data seed (DECISIONS #82). Re-runnable: every step must be safe to run twice.
// Run: npm run db:seed   (or npm run db:reset to rebuild the database and seed it)
//
// FND-03 adds the test-data framework and the first personas; each story adds the data
// its acceptance criteria need.
import { getDb, type Db } from '../src/db.js';
import { loadDotEnvFile, loadEnv } from '../src/env.js';

export interface SeedStep {
  name: string;
  /** Returns the number of rows created or updated. */
  run: (db: Db) => Promise<number>;
}

const steps: SeedStep[] = [];

loadDotEnvFile('.env');
const env = loadEnv();
if (env.APP_MODE === 'production') {
  console.error('Refusing to seed: APP_MODE=production. Test data never goes into production.');
  process.exit(1);
}

const db = getDb(env.DATABASE_URL);
try {
  if (!steps.length) console.log('Seed: no steps yet (FND-03 adds the test data).');
  for (const step of steps) {
    const n = await step.run(db);
    console.log(`Seed: ${step.name}: ${n}`);
  }
} finally {
  await db.$disconnect();
}
