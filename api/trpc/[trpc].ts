// Vercel function for /api/trpc/* (all tRPC procedures). The code lives in server/.
import { handlers } from '../../server/src/entries/vercel.js';

export const GET = handlers.trpc;
export const POST = handlers.trpc;
