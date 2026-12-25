// Sets the password of the demo accounts (khalsa.said, shatha.balushi, noor.kindi).
// Run: npm run demo:passwords   with DEMO_PASSWORD set in the terminal (never in a file in git).
// Test phase only: refuses when APP_MODE isn't test. Shows the target database and asks first.
import { hashPassword, PASSWORD_RULE } from '../src/auth/password.js';
import { getDb } from '../src/db.js';
import { loadDotEnvFile, loadEnv } from '../src/env.js';
import { DEMO_ACCOUNT_IDS } from '../prisma/seed/demo.js';
import { confirm, describeTarget, refuse } from './lib/target.js';

loadDotEnvFile('.env');
const env = loadEnv();
if (env.APP_MODE !== 'test') refuse('APP_MODE is not test. Demo passwords exist only in the test phase.');

const password = process.env.DEMO_PASSWORD ?? '';
if (!PASSWORD_RULE.test(password)) refuse('DEMO_PASSWORD must be set, with 8+ characters, a number and an uppercase letter.');

const db = getDb(env.DATABASE_URL);
try {
  const users = await db.user.findMany({ where: { id: { in: DEMO_ACCOUNT_IDS } }, select: { id: true, username: true } });
  console.log(`Database: ${describeTarget(env.DATABASE_URL)}`);
  console.log(`Accounts: ${users.map((u) => u.username).join(', ') || '(none: run the seed first)'}`);
  if (users.length !== DEMO_ACCOUNT_IDS.length) refuse(`found ${users.length} of ${DEMO_ACCOUNT_IDS.length} demo accounts. Run npm run db:seed first.`);
  if (!(await confirm(`Set the demo password for these ${users.length} accounts?`))) refuse('not confirmed.');

  const passwordHash = await hashPassword(password);
  const r = await db.user.updateMany({ where: { id: { in: DEMO_ACCOUNT_IDS } }, data: { passwordHash, passwordChangedAt: new Date() } });
  console.log(`Done: ${r.count} accounts can sign in with DEMO_PASSWORD.`);
} finally {
  await db.$disconnect();
}
