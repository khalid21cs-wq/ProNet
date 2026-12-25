// Puts the demo back to its start (docs/DEMO_SCRIPT.md): removes khalsa.said's and shatha.balushi's
// applications to "Junior Front-end Developer" with their answers and status history, and recounts the
// job's applicants. Nothing else changes.
// Run: npm run demo:reset. Test phase only: refuses unless APP_MODE=test; shows the target and asks first.
import { getDb } from '../src/db.js';
import { loadDotEnvFile, loadEnv } from '../src/env.js';
import { demoApplications, resetDemo } from '../prisma/seed/demo-reset.js';
import { confirm, describeTarget, refuse } from './lib/target.js';

loadDotEnvFile('.env');
const env = loadEnv();
if (env.APP_MODE !== 'test') refuse('APP_MODE is not test. demo:reset only runs in the test phase.');

const db = getDb(env.DATABASE_URL);
try {
  const apps = await demoApplications(db);
  console.log(`Database: ${describeTarget(env.DATABASE_URL)}`);
  if (!apps.length) {
    console.log('Nothing to reset: no demo application exists. The demo is ready.');
  } else {
    for (const a of apps) console.log(`  will remove: ${a.applicant.username} → Junior Front-end Developer (${a.status}), with its answers and history`);
    if (!(await confirm(`Remove ${apps.length} demo application(s) and recount the job's applicants?`))) refuse('not confirmed.');
    const r = await resetDemo(db);
    console.log(`Done: removed ${r.removed}; the job now shows ${r.applicantCount} applicants.`);
  }
} finally {
  await db.$disconnect();
}
