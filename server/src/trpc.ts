// tRPC setup: procedures, the auth middleware and the error shape the frontend relies on.
// Every error reaches the client with `data.appCode` (shared/errors.ts) for en/ar copy.
// Unexpected errors are sent as `internal` with no message or stack.
import { initTRPC, TRPCError } from '@trpc/server';
import superjson from 'superjson';
import type { AppErrorCode } from '../../shared/errors.js';
import type { Context } from './context.js';

/** Attach as `cause` to choose the appCode the client receives. */
export class AppError extends Error {
  constructor(public readonly code: AppErrorCode) {
    super(code);
    this.name = 'AppError';
  }
}

export function appError(code: AppErrorCode, trpcCode: TRPCError['code']): TRPCError {
  return new TRPCError({ code: trpcCode, message: code, cause: new AppError(code) });
}

const DEFAULT_APP_CODE: Partial<Record<TRPCError['code'], AppErrorCode>> = {
  UNAUTHORIZED: 'auth.required',
  FORBIDDEN: 'auth.forbidden',
  BAD_REQUEST: 'validation',
  PARSE_ERROR: 'validation',
  NOT_FOUND: 'not_found',
  TOO_MANY_REQUESTS: 'rate_limited',
};

/** Field → messages, for validation errors only. */
function fieldIssues(cause: unknown): Record<string, string[]> | undefined {
  const issues = (cause as { issues?: { path?: PropertyKey[]; message: string }[] } | undefined)?.issues;
  if (!Array.isArray(issues)) return undefined;
  const out: Record<string, string[]> = {};
  for (const i of issues) {
    const key = (i.path ?? []).map(String).join('.') || '_';
    (out[key] ??= []).push(i.message);
  }
  return out;
}

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  // Never send stack traces to the client, not even in development: they carry internal messages.
  // Unexpected errors are logged on the server instead (logUnexpected).
  isDev: false,
  errorFormatter({ shape, error }) {
    const appCode: AppErrorCode = error.cause instanceof AppError ? error.cause.code : (DEFAULT_APP_CODE[error.code] ?? 'internal');
    return {
      ...shape,
      message: appCode === 'internal' ? 'internal' : shape.message,
      data: {
        ...shape.data,
        appCode,
        ...(appCode === 'validation' ? { fields: fieldIssues(error.cause) } : {}),
      },
    };
  },
});

export const router = t.router;
export const createCallerFactory = t.createCallerFactory;
export const publicProcedure = t.procedure;

/** Requires a signed-in user; narrows ctx.userId to string. */
export const authedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.userId) throw appError('auth.required', 'UNAUTHORIZED');
  return next({ ctx: { userId: ctx.userId } });
});

/** Logs unexpected errors on the server (the client only sees `internal`). FND-08 routes this to the errors adapter. */
export function logUnexpected({ error, path }: { error: TRPCError; path?: string }): void {
  if (error.code === 'INTERNAL_SERVER_ERROR') console.error(`[trpc] ${path ?? '?'}:`, error.cause ?? error);
}
