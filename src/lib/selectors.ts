import type { State } from '@/store/store';
import type { Company, Docv, Job, User } from '@/types';
import { RULES, daysSince } from './rules';

export const meId = (s: State) => (s.persona === 'recruiter_pending' || s.persona === 'recruiter_verified' ? 'u_noor' : 'u_khalsa');
export const me = (s: State): User => s.users.find((u) => u.id === meId(s))!;
export const userById = (s: State, id: string) => s.users.find((u) => u.id === id);
export const userByName = (s: State, username: string) => s.users.find((u) => u.username === username);
export const companyById = (s: State, id: string) => s.companies.find((c) => c.id === id);
export const jobById = (s: State, id: string) => s.jobs.find((j) => j.id === id);
export const docvOf = (s: State, userId: string): Docv | undefined => s.docvs.find((d) => d.userId === userId);
export const fullName = (u?: Pick<User, 'firstName' | 'lastName'>) => (u ? `${u.firstName} ${u.lastName}` : '');

export const isRecruiterPersona = (s: State) => s.persona === 'recruiter_pending' || s.persona === 'recruiter_verified';
export const myCompany = (s: State): Company | undefined => (isRecruiterPersona(s) ? companyById(s, 'co_northstar') : undefined);
export const companyVerified = (s: State) => myCompany(s)?.status === 'approved';
/** Acting as company = recruiter of a verified company who switched identity. */
export const actingAsCompany = (s: State) => isRecruiterPersona(s) && s.actingAs === 'company';

export const isConnected = (s: State, userId: string) => userId !== meId(s) && s.connections.some((c) => c.userId === userId);
/** Prototype: one shared mock network; never list yourself. */
export const myConnections = (s: State) => s.connections.filter((c) => c.userId !== meId(s));
/** Chats belong to the signed-in persona (seeded chats belong to the student). */
export const myChats = (s: State) => s.chats.filter((c) => (c.ownerId ?? 'u_khalsa') === meId(s));
export const myInvitations = (s: State, dir: 'received' | 'sent') => s.invitations.filter((i) => i.direction === dir && (dir === 'received' ? i.toId : i.fromId) === meId(s));
export const connectionOf = (s: State, userId: string) => s.connections.find((c) => c.userId === userId);
export const isFollowing = (s: State, id: string) => s.following.includes(id);
export const isBlocked = (s: State, id: string) => s.blocked.includes(id);
export const pendingSentTo = (s: State, userId: string) => s.invitations.some((i) => i.direction === 'sent' && i.toId === userId && i.fromId === meId(s));
export const pendingFrom = (s: State, userId: string) => s.invitations.find((i) => i.direction === 'received' && i.fromId === userId && i.toId === meId(s));

/** Messaging rules (approved spec): connections; verified recruiters ↔ their applicants; accepted invitations. */
export function canMessage(s: State, userId: string): boolean {
  if (isBlocked(s, userId)) return false;
  if (isConnected(s, userId)) return true;
  if (myChats(s).some((c) => c.withId === userId)) return true; // recruiter already opened the chat / accepted invitation
  const other = userById(s, userId);
  const mine = me(s);
  // I am a verified recruiter and they applied to my company's jobs
  if (companyVerified(s) && mine.companyId) {
    const companyJobs = s.jobs.filter((j) => j.companyId === mine.companyId).map((j) => j.id);
    if (s.applications.some((a) => a.userId === userId && companyJobs.includes(a.jobId))) return true;
  }
  // They are a recruiter for a job I applied to and they have contacted me (chat exists) — handled above.
  void other;
  return false;
}

export function accountAgeDays(u: User) { return daysSince(u.createdAt); }

/** Vouch rule: connections only, voucher account ≥ 7 days, ≤ 10 per day. */
export function vouchBlocker(s: State, targetId: string): 'not_connected' | 'too_new' | 'daily_limit' | null {
  if (!isConnected(s, targetId)) return 'not_connected';
  if (accountAgeDays(me(s)) < RULES.vouch.minAccountDays) return 'too_new';
  if (s.limits.vouches >= RULES.vouch.maxPerDay) return 'daily_limit';
  return null;
}

/** Profile strength = filled parts out of 7 (header, About, photo, 1 experience or project, 3 skills, education, pitch). */
export function profileStrength(s: State, userId: string) {
  const u = userById(s, userId);
  const d = docvOf(s, userId);
  const parts = {
    header: !!(u?.headline && u.city && u.specialisation),
    about: !!d?.about,
    photo: !!d?.hasPhoto,
    experience: !!(d && (d.sections.experience.length || d.sections.projects.length)),
    skills: (u?.skills.length ?? 0) >= 3,
    education: !!d?.sections.education.length,
    pitch: !!d?.hasPitch,
  };
  const done = Object.values(parts).filter(Boolean).length;
  const pct = Math.round((done / 7) * 100);
  const next = (Object.keys(parts) as (keyof typeof parts)[]).find((k) => !parts[k]);
  return { pct, parts, next };
}

export const skillName = (s: State, id: string, lang: 'en' | 'ar') => {
  const sk = s.settings.skills.find((x) => x.id === id);
  return sk ? (lang === 'ar' ? sk.nameAr : sk.name) : id;
};

export const authorOf = (s: State, id: string, kind: 'user' | 'company') =>
  kind === 'company' ? companyById(s, id) : userById(s, id);

export function myApplication(s: State, jobId: string) {
  return s.applications.find((a) => a.jobId === jobId && a.userId === meId(s));
}

export function jobsOfCompany(s: State, companyId: string): Job[] { return s.jobs.filter((j) => j.companyId === companyId); }

export function unreadCounts(s: State) {
  const n = isRecruiterPersona(s) ? s.recruiterNotifs : s.notifs;
  return {
    notifs: n.filter((x) => x.unread).length,
    messages: myChats(s).reduce((a, c) => a + c.unread, 0) + (isRecruiterPersona(s) ? 0 : s.oppInvites.filter((i) => i.state === 'pending').length),
    invites: myInvitations(s, 'received').length,
  };
}

/** Verification badge level for a person (1 phone, 2 student, 3 company recruiter). */
export function badgeLevel(s: State, u?: User): 1 | 2 | 3 {
  if (!u) return 1;
  if (u.companyId && companyById(s, u.companyId)?.status === 'approved') return 3;
  if (u.verifiedStudent) return 2;
  return 1;
}
/** Graduate badge: university verification lasts until 1 year after stated graduation year. */
export function isGraduateBadge(u?: User) {
  return !!(u?.verifiedStudent && u.gradYear && new Date().getFullYear() > u.gradYear + 1);
}
