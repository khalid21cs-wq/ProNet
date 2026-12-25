// Web-standard (Request → Response) handlers. Used by the Vercel functions in /api and by tests.
import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { createContext, type Deps } from '../context.js';
import { health } from '../rest/health.js';
import { appRouter } from '../router.js';
import { logUnexpected } from '../trpc.js';

export function createFetchHandlers(getDeps: () => Deps) {
  return {
    trpc: (req: Request): Promise<Response> =>
      fetchRequestHandler({
        endpoint: '/api/trpc',
        req,
        router: appRouter,
        createContext: ({ resHeaders }) => createContext(getDeps(), req.headers, (c) => resHeaders.append('set-cookie', c)),
        onError: logUnexpected,
      }),
    health: async (): Promise<Response> => {
      const r = await health(getDeps());
      return Response.json(r.body, { status: r.status, headers: { 'cache-control': 'no-store' } });
    },
  };
}
