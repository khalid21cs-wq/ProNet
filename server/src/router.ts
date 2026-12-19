// The whole API. One router per domain is added here by the stories (BACKEND_PLAN section 8).
// The frontend imports only the AppRouter *type*, so no server code reaches the browser bundle.
import { systemRouter } from './routers/system.js';
import { router } from './trpc.js';

export const appRouter = router({
  system: systemRouter,
});

export type AppRouter = typeof appRouter;
