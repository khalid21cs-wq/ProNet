// Vercel function for GET /api/health.
import { handlers } from '../server/src/entries/vercel.js';

export const GET = handlers.health;
