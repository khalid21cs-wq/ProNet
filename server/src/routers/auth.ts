// AUTH-01: sign in with phone, email or username + password; sign out; who am I.
// Lockout after failed attempts is AUTH-02 (not built yet).
import { z } from 'zod';
import { checkPassword } from '../auth/password.js';
import { clearSessionCookie, createSession, revokeSession, sessionCookie, SESSION_DAYS } from '../auth/session.js';
import type { Context } from '../context.js';
import type { Db } from '../db.js';
import { appError, publicProcedure, router } from '../trpc.js';

/** Phone (Omani mobile, any common spelling), email (has an @) or username. */
export function parseIdentifier(raw: string): { phone: string } | { email: string } | { username: string } {
  const s = raw.trim();
  if (s.includes('@') && !s.startsWith('@')) return { email: s.toLowerCase() };
  const m = s.replace(/[\s\-()]/g, '').match(/^(?:\+968|00968|968)?([79]\d{7})$/);
  if (m) return { phone: `+968${m[1]}` };
  return { username: s.replace(/^@/, '') };
}

/** What the frontend needs about the signed-in user. */
export async function meOf(db: Db, userId: string) {
  const u = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      id: true, username: true, firstName: true, lastName: true, lang: true,
      membership: { select: { role: true, company: { select: { id: true, name: true, status: true } } } },
    },
  });
  const { membership, ...user } = u;
  return {
    ...user,
    company: membership ? { id: membership.company.id, name: membership.company.name, status: membership.company.status, role: membership.role } : null,
  };
}

const secure = (ctx: Context) => ctx.env.NODE_ENV === 'production';

export const authRouter = router({
  signIn: publicProcedure
    .input(z.object({ identifier: z.string().trim().min(1).max(254), password: z.string().min(1).max(256) }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.db.user.findUnique({
        where: parseIdentifier(input.identifier) as { phone: string } | { email: string } | { username: string },
        select: { id: true, passwordHash: true, accountStatus: true },
      });
      // Same answer and timing whether the account doesn't exist or the password is wrong.
      if (!(await checkPassword(user?.passwordHash, input.password)) || !user) throw appError('auth.invalid', 'UNAUTHORIZED');
      // Only after the password is proven do we say the account can't be used.
      if (user.accountStatus !== 'active') throw appError('auth.unavailable', 'FORBIDDEN');

      if (ctx.sessionId) await revokeSession(ctx.db, ctx.sessionId);
      const ip = ctx.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;
      const s = await createSession(ctx.db, user.id, { device: ctx.headers.get('user-agent'), ip });
      ctx.setCookie(sessionCookie(s.token, { secure: secure(ctx), maxAgeSeconds: SESSION_DAYS * 86_400 }));
      return meOf(ctx.db, user.id);
    }),

  /** Ends this device's session. Safe to call when already signed out. */
  signOut: publicProcedure.mutation(async ({ ctx }) => {
    if (ctx.sessionId) await revokeSession(ctx.db, ctx.sessionId);
    ctx.setCookie(clearSessionCookie(secure(ctx)));
    return { ok: true as const };
  }),

  /** The signed-in user, or null (not an error: the app asks this on start). */
  me: publicProcedure.query(({ ctx }) => (ctx.userId ? meOf(ctx.db, ctx.userId) : null)),
});
