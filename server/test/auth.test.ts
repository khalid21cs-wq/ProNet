// AUTH-01: sign in with phone, email or username; session cookie; sign out; who am I.
// Uses real rows (the router writes sessions), removed again in afterAll.
import { TRPCClientError } from '@trpc/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { hashPassword, PASSWORD_RULE } from '../src/auth/password.js';
import { hashToken, SESSION_COOKIE } from '../src/auth/session.js';
import { getDb } from '../src/db.js';
import { appRouter } from '../src/router.js';
import { parseIdentifier } from '../src/routers/auth.js';
import { clientFor, CookieJar, dbDeps, hasDatabase } from './helpers.js';

const PASSWORD = 'Correct9horse';

async function failure(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    expect(e).toBeInstanceOf(TRPCClientError);
    return (e as TRPCClientError<never>).data as unknown as { appCode: string; httpStatus: number };
  }
  throw new Error('expected the call to fail');
}

describe('identifier parsing (AUTH-01)', () => {
  it('reads Omani mobiles in any common spelling', () => {
    for (const s of ['91234567', '+96891234567', '968 9123 4567', '0096891234567', ' 9123-4567 ']) {
      expect(parseIdentifier(s)).toEqual({ phone: '+96891234567' });
    }
  });
  it('reads emails (lower-cased) and usernames', () => {
    expect(parseIdentifier(' Khalsa@Example.TEST ')).toEqual({ email: 'khalsa@example.test' });
    expect(parseIdentifier('@khalsa.said')).toEqual({ username: 'khalsa.said' });
    expect(parseIdentifier('khalsa.said')).toEqual({ username: 'khalsa.said' });
    expect(parseIdentifier('12345678')).toEqual({ username: '12345678' });
  });
  it('the password rule needs 8+ characters, a number and an uppercase letter', () => {
    expect(PASSWORD_RULE.test(PASSWORD)).toBe(true);
    expect(PASSWORD_RULE.test('short9A')).toBe(false);
    expect(PASSWORD_RULE.test('nouppercase9')).toBe(false);
    expect(PASSWORD_RULE.test('NoNumberHere')).toBe(false);
  });
});

describe.skipIf(!hasDatabase)('sign-in and sessions (AUTH-01)', () => {
  const db = getDb(process.env.DATABASE_URL!);
  const deps = dbDeps(db);
  const tag = `${process.pid % 100000}`.padStart(5, '0');
  const ids: string[] = [];
  let user: { id: string; username: string; email: string; phone: string };

  async function createUser(n: string, extra: Record<string, unknown> = {}) {
    const u = await db.user.create({
      data: {
        phone: `+9687${tag}${n}`, email: `auth${tag}${n}@example.test`, username: `auth_${tag}_${n}`,
        passwordHash: await hashPassword(PASSWORD), firstName: 'Auth', lastName: 'Test', birthYear: 2000,
        ageVerifiedAt: new Date(), whoYouAre: 'university_student', goals: [], profile: { create: {} }, ...extra,
      },
      select: { id: true, username: true, email: true, phone: true },
    });
    ids.push(u.id);
    return u as typeof user;
  }

  beforeAll(async () => {
    user = await createUser('01');
  });
  afterAll(async () => {
    await db.user.deleteMany({ where: { id: { in: ids } } });
  });

  it('signs in with username, email or phone and sets a safe session cookie', async () => {
    for (const identifier of [user.username.toUpperCase(), user.email, user.phone.slice(4)]) {
      const jar = new CookieJar();
      const me = await clientFor(appRouter, deps, jar).auth.signIn.mutate({ identifier, password: PASSWORD });
      expect(me).toMatchObject({ id: user.id, username: user.username, company: null });
      const set = jar.setCookies.at(-1)!;
      expect(set).toMatch(new RegExp(`^${SESSION_COOKIE}=[A-Za-z0-9_-]{43};`));
      expect(set).toContain('HttpOnly');
      expect(set).toContain('SameSite=Lax');
      expect(set).toContain(`Max-Age=${30 * 86_400}`);
      expect(set).not.toContain('Secure'); // NODE_ENV=test; production adds it (next test)
    }
  });

  it('adds Secure to the cookie in production', async () => {
    const jar = new CookieJar();
    await clientFor(appRouter, { ...deps, env: { ...deps.env, NODE_ENV: 'production' } }, jar).auth.signIn.mutate({ identifier: user.username, password: PASSWORD });
    expect(jar.setCookies.at(-1)).toContain('; Secure');
  });

  it('stores only a hash of the token, never the token', async () => {
    const jar = new CookieJar();
    await clientFor(appRouter, deps, jar).auth.signIn.mutate({ identifier: user.username, password: PASSWORD });
    const token = jar.cookies.get(SESSION_COOKIE)!;
    expect(await db.session.count({ where: { tokenHash: token } })).toBe(0);
    const s = await db.session.findUniqueOrThrow({ where: { tokenHash: hashToken(token) } });
    expect(s.userId).toBe(user.id);
    expect(s.expiresAt.getTime() - s.createdAt.getTime()).toBe(30 * 86_400_000);
  });

  it('gives one answer for an unknown account and a wrong password', async () => {
    const api = clientFor(appRouter, deps, new CookieJar());
    const wrong = await failure(api.auth.signIn.mutate({ identifier: user.username, password: 'Wrong9password' }));
    const unknown = await failure(api.auth.signIn.mutate({ identifier: `nobody_${tag}`, password: PASSWORD }));
    expect(wrong).toMatchObject({ appCode: 'auth.invalid', httpStatus: 401 });
    expect(unknown).toMatchObject({ appCode: 'auth.invalid', httpStatus: 401 });
  });

  it('refuses an account without a password', async () => {
    const u = await createUser('02', { passwordHash: null });
    const e = await failure(clientFor(appRouter, deps).auth.signIn.mutate({ identifier: u.username, password: PASSWORD }));
    expect(e.appCode).toBe('auth.invalid');
  });

  it('says a suspended account is unavailable, but only after the right password', async () => {
    const u = await createUser('03', { accountStatus: 'suspended' });
    const api = clientFor(appRouter, deps);
    expect((await failure(api.auth.signIn.mutate({ identifier: u.username, password: 'Wrong9password' }))).appCode).toBe('auth.invalid');
    expect(await failure(api.auth.signIn.mutate({ identifier: u.username, password: PASSWORD }))).toMatchObject({ appCode: 'auth.unavailable', httpStatus: 403 });
  });

  it('validates input with Zod', async () => {
    const e = await failure(clientFor(appRouter, deps).auth.signIn.mutate({ identifier: '   ', password: PASSWORD }));
    expect(e.appCode).toBe('validation');
  });

  it('me and authed procedures follow the session; sign-out ends it', async () => {
    const jar = new CookieJar();
    const api = clientFor(appRouter, deps, jar);
    expect(await api.auth.me.query()).toBeNull();
    await api.auth.signIn.mutate({ identifier: user.username, password: PASSWORD });
    expect(await api.auth.me.query()).toMatchObject({ id: user.id });
    expect(await api.system.whoami.query()).toEqual({ userId: user.id });

    const token = jar.cookies.get(SESSION_COOKIE)!;
    await api.auth.signOut.mutate();
    expect(jar.cookies.has(SESSION_COOKIE)).toBe(false);
    expect(jar.setCookies.at(-1)).toMatch(/Max-Age=0/);
    expect((await db.session.findUniqueOrThrow({ where: { tokenHash: hashToken(token) } })).revokedAt).not.toBeNull();

    // The old cookie no longer works, even if a copy was kept.
    const stolen = new CookieJar();
    stolen.cookies.set(SESSION_COOKIE, token);
    const old = clientFor(appRouter, deps, stolen);
    expect(await old.auth.me.query()).toBeNull();
    expect((await failure(old.system.whoami.query())).appCode).toBe('auth.required');
  });

  it('ignores expired sessions and sessions of accounts that are no longer active', async () => {
    const u = await createUser('04');
    const jar = new CookieJar();
    const api = clientFor(appRouter, deps, jar);
    await api.auth.signIn.mutate({ identifier: u.username, password: PASSWORD });
    const tokenHash = hashToken(jar.cookies.get(SESSION_COOKIE)!);

    await db.session.update({ where: { tokenHash }, data: { expiresAt: new Date(Date.now() - 1000), createdAt: new Date(Date.now() - 2000) } });
    expect(await api.auth.me.query()).toBeNull();

    await db.session.update({ where: { tokenHash }, data: { expiresAt: new Date(Date.now() + 86_400_000) } });
    expect(await api.auth.me.query()).toMatchObject({ id: u.id });
    await db.user.update({ where: { id: u.id }, data: { accountStatus: 'suspended' } });
    expect(await api.auth.me.query()).toBeNull();
  });

  it('signing in again replaces the session on that device', async () => {
    const jar = new CookieJar();
    const api = clientFor(appRouter, deps, jar);
    await api.auth.signIn.mutate({ identifier: user.username, password: PASSWORD });
    const first = hashToken(jar.cookies.get(SESSION_COOKIE)!);
    await api.auth.signIn.mutate({ identifier: user.username, password: PASSWORD });
    expect((await db.session.findUniqueOrThrow({ where: { tokenHash: first } })).revokedAt).not.toBeNull();
  });

  it('a garbage or oversized cookie is simply signed out', async () => {
    for (const value of ['nope', 'x'.repeat(500)]) {
      const jar = new CookieJar();
      jar.cookies.set(SESSION_COOKIE, value);
      expect(await clientFor(appRouter, deps, jar).auth.me.query()).toBeNull();
    }
  });

  it('the database rejects a malformed token hash', async () => {
    await expect(db.session.create({ data: { userId: user.id, tokenHash: 'plain-token', expiresAt: new Date(Date.now() + 1000) } })).rejects.toThrow(/Session_tokenHash_format_chk/);
  });
});
