import { createTRPCClient, httpBatchLink } from '@trpc/client';
import superjson from 'superjson';
import type { AnyRouter } from '@trpc/server';
import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import type { Adapters } from '../src/adapters/index.js';
import { createContext, type Deps } from '../src/context.js';
import type { Db } from '../src/db.js';
import type { Env } from '../src/env.js';

export const validEnv: Record<string, string> = {
  APP_MODE: 'test',
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://u:p@127.0.0.1:55432/pronet',
  DIRECT_URL: 'postgresql://u:p@127.0.0.1:55432/pronet',
  SMS_DRIVER: 'outbox',
  EMAIL_DRIVER: 'outbox',
};

const testEnv: Env = {
  APP_MODE: 'test',
  NODE_ENV: 'test',
  DATABASE_URL: validEnv.DATABASE_URL!,
  DIRECT_URL: validEnv.DIRECT_URL!,
  PORT: 3001,
  SMS_DRIVER: 'outbox',
  EMAIL_DRIVER: 'outbox',
};

/** Deps without a real database: `$queryRaw` succeeds or fails as asked. */
export function fakeDeps(opts: { dbUp?: boolean } = {}): Deps {
  const db = {
    $queryRaw: async () => {
      if (opts.dbUp === false) throw new Error('connection refused');
      return [{ '?column?': 1 }];
    },
  } as unknown as Db;
  const adapters: Adapters = { sms: { send: async () => {} }, email: { send: async () => {} } };
  return { env: testEnv, db, adapters };
}

/** A typed tRPC client that calls a router in-process over the real fetch adapter (same path as Vercel). */
export function clientFor<R extends AnyRouter>(router: R, deps: Deps) {
  return createTRPCClient<R>({
    links: [
      httpBatchLink({
        url: 'http://test.local/api/trpc',
        transformer: superjson,
        fetch: (url, init) =>
          fetchRequestHandler({
            endpoint: '/api/trpc',
            req: new Request(url, init as RequestInit),
            router,
            createContext: () => createContext(deps, new Headers()),
          }),
      }),
    ],
  } as never);
}

export const hasDatabase = Boolean(process.env.DATABASE_URL);
