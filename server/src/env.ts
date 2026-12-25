// Environment config, validated with Zod at startup. The server refuses to start if anything is
// missing or wrong (DECISIONS #66). Error messages name the variables, never their values.
import { z } from 'zod';
import { DRIVERS, driverNames, isPlaceholder, type DriverVar } from './adapters/drivers.js';

const postgresUrl = z.url({ protocol: /^postgres(ql)?$/, error: 'must be a postgresql:// URL' });

export const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  /** test = test phase (placeholders allowed, Outbox visible); production = launch. */
  APP_MODE: z.enum(['test', 'production']),
  /** Runtime connection. Supabase: the transaction pooler (port 6543). */
  DATABASE_URL: postgresUrl,
  /** CLI only (migrations, seed, db:reset). Supabase: the session pooler (port 5432); GitHub runners and
   *  many networks have no IPv6. The running app never uses it, so Vercel doesn't get it. */
  DIRECT_URL: postgresUrl.optional(),
  /** Fastify entry only (local / ODP). Vercel ignores it. */
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  SMS_DRIVER: z.enum(driverNames('SMS_DRIVER')),
  EMAIL_DRIVER: z.enum(driverNames('EMAIL_DRIVER')),
});

export type Env = z.infer<typeof EnvSchema>;

export class EnvError extends Error {
  constructor(public readonly problems: string[]) {
    super(`Invalid server environment:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    this.name = 'EnvError';
  }
}

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  // An empty value counts as missing (and an optional variable left empty is simply unset).
  const cleaned = Object.fromEntries(Object.entries(source).filter(([, v]) => v !== undefined && v !== ''));
  const parsed = EnvSchema.safeParse(cleaned);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => {
      const name = i.path.join('.') || '(root)';
      return source[name] === undefined || source[name] === '' ? `${name} is missing` : `${name}: ${i.message}`;
    });
    throw new EnvError(problems);
  }
  const env = parsed.data;
  if (env.APP_MODE === 'production') {
    const placeholders = (Object.keys(DRIVERS) as DriverVar[]).filter((v) => isPlaceholder(v, env[v]));
    if (placeholders.length) {
      throw new EnvError(placeholders.map((v) => `${v}=${env[v]} is a placeholder driver; not allowed when APP_MODE=production`));
    }
  }
  return env;
}

/** Loads server/.env into process.env if the file exists (local dev). Deployed environments set real env vars. */
export function loadDotEnvFile(path: string): void {
  try {
    process.loadEnvFile(path);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
  }
}
