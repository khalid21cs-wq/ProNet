// What every request gets. Built the same way by the Vercel entry and the Fastify entry.
import { createAdapters, type Adapters } from './adapters/index.js';
import { findSession, readCookie, SESSION_COOKIE } from './auth/session.js';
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
  /** Adds a Set-Cookie header to the response. */
  setCookie: (cookie: string) => void;
  /** The signed-in user, or null. */
  userId: string | null;
  /** The current session (AUTH-01), or null. */
  sessionId: string | null;
}

export function createDeps(env: Env): Deps {
  const db = getDb(env.DATABASE_URL);
  return { env, db, adapters: createAdapters(env, db) };
}

export async function createContext(deps: Deps, headers: Headers, setCookie: (cookie: string) => void = () => {}): Promise<Context> {
  const session = await resolveSession(deps, headers);
  return { ...deps, headers, setCookie, userId: session?.userId ?? null, sessionId: session?.sessionId ?? null };
}

/** The session cookie → an active session (AUTH-01). No cookie means no database call. */
async function resolveSession(deps: Deps, headers: Headers) {
  const token = readCookie(headers, SESSION_COOKIE);
  if (!token || token.length > 128) return null;
  return findSession(deps.db, token);
}
