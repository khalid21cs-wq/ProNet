// Starts the Fastify server (npm run dev:api). Refuses to start if the environment is invalid.
import { createDeps } from './context.js';
import { buildServer } from './entries/fastify.js';
import { EnvError, loadDotEnvFile, loadEnv, type Env } from './env.js';

loadDotEnvFile('.env');

let env: Env;
try {
  env = loadEnv();
} catch (e) {
  if (e instanceof EnvError) {
    console.error(e.message);
    console.error('Copy server/.env.example to server/.env and fill it in.');
    process.exit(1);
  }
  throw e;
}

const app = buildServer(createDeps(env));
await app.listen({ host: '127.0.0.1', port: env.PORT });
console.log(`ProNet API on http://127.0.0.1:${env.PORT} (APP_MODE=${env.APP_MODE})`);
