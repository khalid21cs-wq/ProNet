// Runs the tests against a brand-new local database (like CI will): drops and recreates
// "pronet_test" in the local Docker Postgres, applies every migration, then runs Vitest.
// Your dev database ("pronet") is never touched.
// Run: npm run test:fresh
//
// Refuses to run unless DIRECT_URL points to localhost, so it can't drop a remote database.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import pg from 'pg';
import { loadDotEnvFile } from '../src/env.js';

loadDotEnvFile('.env');
const base = process.env.DIRECT_URL;
if (!base) {
  console.error('DIRECT_URL is missing (copy server/.env.example to server/.env).');
  process.exit(1);
}
const admin = new URL(base);
if (!['localhost', '127.0.0.1', '::1', '[::1]'].includes(admin.hostname)) {
  console.error(`Refusing: DIRECT_URL points to ${admin.hostname}, not the local Docker database.`);
  process.exit(1);
}

const TEST_DB = 'pronet_test';
const client = new pg.Client({ connectionString: base });
await client.connect();
await client.query(`DROP DATABASE IF EXISTS ${TEST_DB} WITH (FORCE)`);
await client.query(`CREATE DATABASE ${TEST_DB}`);
await client.end();

const testUrl = new URL(base);
testUrl.pathname = `/${TEST_DB}`;
const env = { ...process.env, DATABASE_URL: testUrl.toString(), DIRECT_URL: testUrl.toString() };
const require = createRequire(import.meta.url);

function node(args: string[]): number {
  return spawnSync(process.execPath, args, { stdio: 'inherit', env }).status ?? 1;
}

if (node([require.resolve('prisma/build/index.js'), 'migrate', 'deploy']) !== 0) process.exit(1);
const vitest = join(dirname(require.resolve('vitest/package.json')), 'vitest.mjs');
process.exit(node([vitest, 'run']));
