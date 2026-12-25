// Password hashing (AUTH-01): argon2id with the library defaults (m=19 MiB, t=2, p=1, OWASP minimum).
import { hash, verify } from '@node-rs/argon2';

/** Password rule (BACKEND_PLAN section 7): at least 8 characters, one number and one uppercase letter. */
export const PASSWORD_RULE = /^(?=.*\d)(?=.*\p{Lu}).{8,}$/u;

export function hashPassword(password: string): Promise<string> {
  return hash(password);
}

let dummy: Promise<string> | undefined;

/**
 * True if the password matches. With no hash (unknown user, or no password yet) it still runs one
 * verification against a throwaway hash, so the answer takes the same time and can't reveal which
 * accounts exist.
 */
export async function checkPassword(storedHash: string | null | undefined, password: string): Promise<boolean> {
  if (!storedHash) {
    await verify(await (dummy ??= hash('not-a-real-password-0')), password).catch(() => false);
    return false;
  }
  return verify(storedHash, password).catch(() => false);
}
