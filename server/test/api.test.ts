import { TRPCClientError } from '@trpc/client';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { buildServer } from '../src/entries/fastify.js';
import { createFetchHandlers } from '../src/entries/fetch.js';
import { appRouter } from '../src/router.js';
import { publicProcedure, router } from '../src/trpc.js';
import { clientFor, fakeDeps } from './helpers.js';

async function failure(p: Promise<unknown>): Promise<{ message: string; data: Record<string, unknown> }> {
  try {
    await p;
  } catch (e) {
    expect(e).toBeInstanceOf(TRPCClientError);
    return e as { message: string; data: Record<string, unknown> };
  }
  throw new Error('expected the call to fail');
}

describe('tRPC router (FND-02)', () => {
  it('system.health reports the database and mode', async () => {
    const api = clientFor(appRouter, fakeDeps());
    expect(await api.system.health.query()).toEqual({ ok: true, db: true, appMode: 'test' });
  });

  it('system.health says ok: false when the database is down', async () => {
    const api = clientFor(appRouter, fakeDeps({ dbUp: false }));
    expect(await api.system.health.query()).toMatchObject({ ok: false, db: false });
  });

  it('auth middleware stub: authed procedures answer auth.required', async () => {
    const e = await failure(clientFor(appRouter, fakeDeps()).system.whoami.query());
    expect(e.data.httpStatus).toBe(401);
    expect(e.data.appCode).toBe('auth.required');
  });

  // A throwaway router, to test the error shape for bad input and for bugs.
  const testRouter = router({
    echo: publicProcedure.input(z.object({ text: z.string().min(2) })).mutation(({ input }) => input.text),
    boom: publicProcedure.query(() => {
      throw new Error('db password is hunter2');
    }),
  });

  it('bad input answers validation with the failing fields', async () => {
    const e = await failure(clientFor(testRouter, fakeDeps()).echo.mutate({ text: 'x' }));
    expect(e.data.httpStatus).toBe(400);
    expect(e.data.appCode).toBe('validation');
    expect(Object.keys(e.data.fields as object)).toEqual(['text']);
  });

  it('unexpected errors reach the client as "internal" with no details', async () => {
    const e = await failure(clientFor(testRouter, fakeDeps()).boom.query());
    expect(e.data.appCode).toBe('internal');
    expect(e.message).toBe('internal');
    expect(JSON.stringify(e.data)).not.toContain('hunter2');
    expect(e.data.stack).toBeUndefined();
  });
});

describe('entries (FND-02)', () => {
  it('fetch handler (Vercel) serves /api/health', async () => {
    const res = await createFetchHandlers(() => fakeDeps()).health();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, db: true, appMode: 'test' });
  });

  it('fetch handler answers 503 when the database is down', async () => {
    const res = await createFetchHandlers(() => fakeDeps({ dbUp: false })).health();
    expect(res.status).toBe(503);
  });

  it('Fastify serves the same /api/health and /api/trpc', async () => {
    const app = buildServer(fakeDeps());
    const health = await app.inject({ method: 'GET', url: '/api/health' });
    expect(health.statusCode).toBe(200);
    expect(health.json()).toEqual({ ok: true, db: true, appMode: 'test' });

    const trpc = await app.inject({ method: 'GET', url: '/api/trpc/system.health' });
    expect(trpc.statusCode).toBe(200);
    expect(trpc.json().result.data.json).toEqual({ ok: true, db: true, appMode: 'test' });

    const whoami = await app.inject({ method: 'GET', url: '/api/trpc/system.whoami' });
    expect(whoami.statusCode).toBe(401);
    expect(whoami.json().error.json.data.appCode).toBe('auth.required');
    await app.close();
  });
});
