import { describe, expect, it } from 'vitest';
import { EnvError, loadEnv } from '../src/env.js';
import { validEnv } from './helpers.js';

function problems(source: Record<string, string | undefined>): string[] {
  try {
    loadEnv(source);
  } catch (e) {
    if (e instanceof EnvError) return e.problems;
    throw e;
  }
  throw new Error('expected loadEnv to fail');
}

describe('env validation (FND-02)', () => {
  it('accepts a complete test config and fills defaults', () => {
    const env = loadEnv(validEnv);
    expect(env.APP_MODE).toBe('test');
    expect(env.PORT).toBe(3001);
  });

  it('names every missing variable', () => {
    const p = problems({ NODE_ENV: 'test' });
    for (const name of ['APP_MODE', 'DATABASE_URL', 'SMS_DRIVER', 'EMAIL_DRIVER']) {
      expect(p).toContain(`${name} is missing`);
    }
  });

  it('does not need DIRECT_URL at runtime (CLI only, left out of Vercel)', () => {
    const { DIRECT_URL: _unused, ...withoutDirect } = validEnv;
    expect(loadEnv(withoutDirect).DIRECT_URL).toBeUndefined();
    expect(loadEnv({ ...validEnv, DIRECT_URL: '' }).DIRECT_URL).toBeUndefined();
  });

  it('still validates DIRECT_URL when it is set', () => {
    expect(problems({ ...validEnv, DIRECT_URL: 'https://example.com' }).join()).toMatch(/^DIRECT_URL: /);
  });

  it('treats an empty value as missing', () => {
    expect(problems({ ...validEnv, DATABASE_URL: '' })).toContain('DATABASE_URL is missing');
  });

  it('rejects a non-Postgres URL without echoing its value', () => {
    const p = problems({ ...validEnv, DATABASE_URL: 'mysql://user:supersecret@db.example.com/x' });
    expect(p.join()).toMatch(/^DATABASE_URL: /);
    expect(p.join()).not.toContain('supersecret');
  });

  it('rejects unknown modes and drivers', () => {
    expect(problems({ ...validEnv, APP_MODE: 'staging' }).join()).toMatch(/APP_MODE/);
    expect(problems({ ...validEnv, SMS_DRIVER: 'twilio' }).join()).toMatch(/SMS_DRIVER/);
  });

  it('refuses to start in production while a placeholder driver is selected', () => {
    const p = problems({ ...validEnv, APP_MODE: 'production' });
    expect(p).toHaveLength(2);
    expect(p[0]).toMatch(/^SMS_DRIVER=outbox is a placeholder/);
    expect(p[1]).toMatch(/^EMAIL_DRIVER=outbox is a placeholder/);
  });
});
