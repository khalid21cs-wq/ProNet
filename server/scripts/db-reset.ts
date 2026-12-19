// Drops every table, re-applies all migrations and seeds test data.
// Run: npm run db:reset
//
// Safety:
// - always allowed on a local database (localhost / 127.0.0.1);
// - a remote database (pronet-preview) only with ALLOW_REMOTE_DB_RESET set to the URL's user name
//   (on Supabase: postgres.<project-ref>), so a reset can't hit the wrong project by accident;
// - never when APP_MODE=production. pronet-test is never reset (DECISIONS #73).
import { spawnSync } from 'node:child_process';
import { loadDotEnvFile, loadEnv } from '../src/env.js';

loadDotEnvFile('.env');
const env = loadEnv();

function refuse(why: string): never {
  console.error(`Refusing to reset the database: ${why}`);
  process.exit(1);
}

if (env.APP_MODE === 'production') refuse('APP_MODE=production.');

const url = new URL(env.DIRECT_URL);
const local = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname);
if (!local) {
  const user = decodeURIComponent(url.username);
  if (process.env.ALLOW_REMOTE_DB_RESET !== user) {
    refuse(`DIRECT_URL points to a remote database (${url.hostname}). To reset it on purpose, set ALLOW_REMOTE_DB_RESET=${user} for this one command.`);
  }
  console.warn(`Resetting REMOTE database ${url.hostname} as ${user}.`);
}

function run(cmd: string, args: string[]): void {
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

run('npx', ['prisma', 'migrate', 'reset', '--force']);
run('npx', ['tsx', 'prisma/seed.ts']);
