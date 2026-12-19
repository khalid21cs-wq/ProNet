import { pingDb } from '../db.js';
import { authedProcedure, publicProcedure, router } from '../trpc.js';

export const systemRouter = router({
  /** Is the API up, and can it reach the database? */
  health: publicProcedure.query(async ({ ctx }) => {
    const db = await pingDb(ctx.db);
    return { ok: db, db, appMode: ctx.env.APP_MODE };
  }),
  /** The signed-in user's id. Answers `auth.required` until sessions exist (AUTH-01). */
  whoami: authedProcedure.query(({ ctx }) => ({ userId: ctx.userId })),
});
