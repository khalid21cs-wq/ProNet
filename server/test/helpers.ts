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

/** A browser's cookies for one test "device": what the server set, sent back on the next call. */
export class CookieJar {
  readonly cookies = new Map<string, string>();
  /** Every Set-Cookie header received, newest last (to check the flags). */
  readonly setCookies: string[] = [];
  header(): string | undefined {
    return this.cookies.size ? [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ') : undefined;
  }
  store(res: Response) {
    for (const c of res.headers.getSetCookie()) {
      this.setCookies.push(c);
      const [pair = '', ...attrs] = c.split(';');
      const i = pair.indexOf('=');
      const name = pair.slice(0, i).trim(), value = pair.slice(i + 1).trim();
      if (!value || attrs.some((a) => /^\s*max-age=0\s*$/i.test(a))) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }
}

/**
 * A typed tRPC client that calls a router in-process over the real fetch adapter (same path as Vercel).
 * With a jar it keeps cookies between calls, like a browser.
 */
export function clientFor<R extends AnyRouter>(router: R, deps: Deps, jar?: CookieJar) {
  return createTRPCClient<R>({
    links: [
      httpBatchLink({
        url: 'http://test.local/api/trpc',
        transformer: superjson,
        fetch: async (url, init) => {
          const headers = new Headers((init as RequestInit | undefined)?.headers);
          const cookie = jar?.header();
          if (cookie) headers.set('cookie', cookie);
          const req = new Request(url, { ...(init as RequestInit), headers });
          const res = await fetchRequestHandler({
            endpoint: '/api/trpc',
            req,
            router,
            createContext: ({ resHeaders }) => createContext(deps, req.headers, (c) => resHeaders.append('set-cookie', c)),
          });
          jar?.store(res);
          return res;
        },
      }),
    ],
  } as never);
}

/** Deps on the real test database (for API tests that need rows). */
export function dbDeps(db: Db): Deps {
  const adapters: Adapters = { sms: { send: async () => {} }, email: { send: async () => {} } };
  return { env: testEnv, db, adapters };
}

export const hasDatabase = Boolean(process.env.DATABASE_URL);
