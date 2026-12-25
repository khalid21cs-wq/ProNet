// Typed API client. Only the AppRouter *type* is imported from the server, so no server code is
// bundled. Same origin everywhere: Vercel serves /api, and the Vite dev server proxies /api to the
// local Fastify server (npm run dev:api).
//
// Screens don't call this directly: each domain is wired through src/store/actions.ts when its
// story is built (DECISIONS #68).
import { createTRPCClient, httpBatchLink, TRPCClientError } from '@trpc/client';
import superjson from 'superjson';
import type { AppRouter } from '../../server/src/router.js';
import { isAppErrorCode, type AppErrorCode } from '../../shared/errors.js';

export const api = createTRPCClient<AppRouter>({
  links: [httpBatchLink({ url: '/api/trpc', transformer: superjson })],
});

/** The server's error code for a failed call, or 'internal' for anything else (network, bug). */
export function errorCode(e: unknown): AppErrorCode {
  if (e instanceof TRPCClientError) {
    const code = (e.data as { appCode?: unknown } | undefined)?.appCode;
    if (isAppErrorCode(code)) return code;
  }
  return 'internal';
}
