// What every request gets. Built the same way by the Vercel entry and the Fastify entry.
import { createAdapters, type Adapters } from './adapters/index.js';
import { getDb, type Db } from './db.js';
import type { Env } from './env.js';

/** Long-lived dependencies, created once per process. */
export interface Deps {
  env: Env;
  db: Db;
  adapters: Adapters;
}

export interface Context extends Deps {
  headers: Headers;
  /** The signed-in user, or null. */
  userId: string | null;
}

export function createDeps(env: Env): Deps {
  const db = getDb(env.DATABASE_URL);
  return { env, db, adapters: createAdapters(env, db) };
}

export async function createContext(deps: Deps, headers: Headers): Promise<Context> {
  return { ...deps, headers, userId: await resolveSession(deps, headers) };
}

/**
 * Auth stub. Sessions (httpOnly cookie → Session table) arrive with AUTH-01.
 * Until then no request is signed in, so every authed procedure answers `auth.required`.
 */
async function resolveSession(_deps: Deps, _headers: Headers): Promise<string | null> {
  return null;
}
