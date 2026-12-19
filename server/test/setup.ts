// Loads server/.env so database tests can reach the local Docker database.
// Without a DATABASE_URL, tests marked as database tests are skipped (see helpers.ts).
import { loadDotEnvFile } from '../src/env.js';

loadDotEnvFile('.env');
