// GET /api/health, framework-agnostic: each entry turns the result into its own response.
import type { Deps } from '../context.js';
import { pingDb } from '../db.js';

export interface RestResult<T> {
  status: number;
  body: T;
}

export async function health(deps: Pick<Deps, 'db' | 'env'>): Promise<RestResult<{ ok: boolean; db: boolean; appMode: string }>> {
  const db = await pingDb(deps.db);
  return { status: db ? 200 : 503, body: { ok: db, db, appMode: deps.env.APP_MODE } };
}
