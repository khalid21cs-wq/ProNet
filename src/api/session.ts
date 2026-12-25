// AUTH-01 on the frontend: the server's session cookie decides who is signed in. The store keeps a
// copy (authed, me, persona) so the mock screens keep working around the wired ones.
import { setPersona } from '@/store/actions';
import { update } from '@/store/store';
import type { Persona } from '@/types';
import { api, type Me } from './live';

/** Which mock persona matches the real account, so the mock screens show the right side of the app. */
export function personaOf(me: Me): Persona {
  if (!me.company) return 'student';
  return me.company.status === 'approved' ? 'recruiter_verified' : 'recruiter_pending';
}

function adopt(me: Me | null) {
  if (me) setPersona(personaOf(me));
  update((d) => {
    d.me = me ?? undefined;
    d.authed = Boolean(me);
    d.sessionChecked = true;
    if (!me) d.actingAs = 'personal';
  });
}

/** On app start: ask the server who is signed in. If it can't be reached, the app starts signed out. */
export async function restoreSession(): Promise<void> {
  try {
    adopt(await api.auth.me.query());
  } catch {
    adopt(null);
  }
}

/** Throws the server's error (use errorCode(e) for the message). */
export async function signInLive(identifier: string, password: string): Promise<Me> {
  const me = await api.auth.signIn.mutate({ identifier, password });
  update((d) => { d.signin.lastUser = identifier.trim(); });
  adopt(me);
  return me;
}

export async function signOutLive(): Promise<void> {
  try {
    await api.auth.signOut.mutate();
  } finally {
    adopt(null);
  }
}

/** Where a freshly signed-in user lands. */
export const homeOf = (me: Me) => (me.company?.status === 'approved' ? '/workspace' : '/home');
