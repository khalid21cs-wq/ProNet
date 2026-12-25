// Drops every table, re-applies all migrations and seeds test data.
// Run: npm run db:reset
//
// Safety:
// - always allowed on a local database (localhost / 127.0.0.1);
// - a remote database (pronet-preview) only with ALLOW_REMOTE_DB_RESET set to the URL's user name
//   (on Supabase: postgres.<project-ref>), so a reset can't hit the wrong project by accident;
// - never when APP_MODE=production. pronet-test is never reset (DECISIONS #73).
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { loadDotEnvFile, loadEnv } from '../src/env.js';

loadDotEnvFile('.env');
const env = loadEnv();

function refuse(why: string): never {
  console.error(`Refusing to reset the database: ${why}`);
  process.exit(1);
}

if (env.APP_MODE === 'production') refuse('APP_MODE=production.');

if (!env.DIRECT_URL) refuse('DIRECT_URL is missing (see server/.env.example).');
const url = new URL(env.DIRECT_URL);
const local = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname);
if (!local) {
  const user = decodeURIComponent(url.username);
  if (process.env.ALLOW_REMOTE_DB_RESET !== user) {
    refuse(`DIRECT_URL points to a remote database (${url.hostname}). To reset it on purpose, set ALLOW_REMOTE_DB_RESET=${user} for this one command.`);
  }
  console.warn(`Resetting REMOTE database ${url.hostname} as ${user}.`);
}

// Runs Node itself with a script path: no shell, so no DEP0190 warning and no argument quoting issues.
const require = createRequire(import.meta.url);
const prismaCli = require.resolve('prisma/build/index.js');

function node(args: string[]): void {
  const r = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

node([prismaCli, 'migrate', 'reset', '--force']);
node(['--import', 'tsx', 'prisma/seed.ts']);
