// Sessions (AUTH-01): a random token in an httpOnly cookie; the database keeps only its SHA-256 hash,
// so a leaked database can't be used to sign in. 30 days, revocable (sign-out, AUTH-05).
import { createHash, randomBytes } from 'node:crypto';
import type { Db } from '../db.js';

export const SESSION_COOKIE = 'pn_session';
export const SESSION_DAYS = 30;
const DAY_MS = 86_400_000;
/** lastActiveAt is refreshed at most once per hour, so reads don't write on every request. */
const TOUCH_MS = 3_600_000;

export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export interface SessionMeta {
  device?: string | null;
  ip?: string | null;
}

export async function createSession(db: Db, userId: string, meta: SessionMeta = {}, now = new Date()) {
  const token = randomBytes(32).toString('base64url');
  const session = await db.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      device: meta.device?.slice(0, 200) || null,
      ip: meta.ip?.slice(0, 64) || null,
      createdAt: now,
      lastActiveAt: now,
      expiresAt: new Date(now.getTime() + SESSION_DAYS * DAY_MS),
    },
    select: { id: true, expiresAt: true },
  });
  return { token, ...session };
}

/** The active session for a cookie token: not revoked, not expired, and the account is active. */
export async function findSession(db: Db, token: string, now = new Date()) {
  const s = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { id: true, userId: true, expiresAt: true, revokedAt: true, lastActiveAt: true, user: { select: { accountStatus: true } } },
  });
  if (!s || s.revokedAt || s.expiresAt <= now || s.user.accountStatus !== 'active') return null;
  if (now.getTime() - s.lastActiveAt.getTime() > TOUCH_MS) {
    await db.session.update({ where: { id: s.id }, data: { lastActiveAt: now } });
  }
  return { sessionId: s.id, userId: s.userId };
}

export async function revokeSession(db: Db, sessionId: string, now = new Date()) {
  await db.session.updateMany({ where: { id: sessionId, revokedAt: null }, data: { revokedAt: now } });
}

/* ---------- cookies ---------- */

export function readCookie(headers: Headers, name: string): string | undefined {
  const raw = headers.get('cookie');
  if (!raw) return undefined;
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim() || undefined;
  }
  return undefined;
}

/** httpOnly + SameSite=Lax always; Secure in production (local dev runs on plain http). */
export function sessionCookie(token: string, opts: { secure: boolean; maxAgeSeconds: number }): string {
  return [
    `${SESSION_COOKIE}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${opts.maxAgeSeconds}`,
    ...(opts.secure ? ['Secure'] : []),
  ].join('; ');
}

export const clearSessionCookie = (secure: boolean) => sessionCookie('', { secure, maxAgeSeconds: 0 });
