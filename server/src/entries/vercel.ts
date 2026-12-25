// Vercel entry. Env is validated on the first request of each function instance; if it is invalid,
// the request fails with 500 and the problems are logged (variable names only), so a misconfigured
// deployment never serves traffic.
import { createDeps, type Deps } from '../context.js';
import { loadEnv } from '../env.js';
import { createFetchHandlers } from './fetch.js';

let deps: Deps | undefined;

export const handlers = createFetchHandlers(() => (deps ??= createDeps(loadEnv())));
