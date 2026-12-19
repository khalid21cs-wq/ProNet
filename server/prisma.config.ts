// Prisma CLI config (migrate, generate, studio). The CLI uses DIRECT_URL; the running app uses
// DATABASE_URL (see src/db.ts). Migrations never run in the Vercel build (DECISIONS #75).
import { defineConfig } from 'prisma/config';

try {
  process.loadEnvFile('.env'); // server/.env, local dev only
} catch (e) {
  if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  // `prisma generate` doesn't connect, so an empty value is fine there (CI, Vercel build).
  datasource: { url: process.env.DIRECT_URL ?? '' },
});
