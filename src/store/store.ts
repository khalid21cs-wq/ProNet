// Tiny global store (useSyncExternalStore). Holds the mock "server" data + session.
// When the backend exists, replace reads with API calls (src/api) and keep only session/UI state here.
import { useSyncExternalStore } from 'react';
import * as seed from '@/data/mock';
import type { Me } from '@/api/live';
import type {
  AdminSettings, Application, Bloom, Chat, Comment, Company, Connection, Course, Docv, EventItem, Goal,
  Invitation, Job, Lang, Notif, OpportunityInvite, Persona, Post, Report, Session, TeamRole, User, ViewProfile, WhoYouAre,
} from '@/types';

export type ForceState = 'none' | 'loading' | 'empty' | 'error' | 'offline';

export interface SignupDraft {
  phone?: string; firstName?: string; lastName?: string; dob?: string; username?: string;
  whoYouAre?: WhoYouAre; goals?: Goal[]; smsSentAt?: number[]; codeTries?: number; codeLockedUntil?: number;
  flow?: 'signup' | 'reset'; resetContact?: string;
}

export interface Campaign {
  id: string; name: string; jobIds: string[]; universities: string[]; fields: string[]; gradYears: string[];
  feed: boolean; bloom: boolean; live: boolean; starts: string; ends: string; createdAt: string;
}

export interface AuditEntry { id: string; admin: string; action: string; target: string; reason: string; at: string }
export interface AnalyticsEvent { event: string; at: string; userId: string; userType: string; university?: string }

export interface State {
  version: number;
  lang: Lang;
  langChosen: boolean;
  authed: boolean;
  /** The real signed-in account (AUTH-01), when the backend is on (src/api/live.ts). */
  me?: Me;
  /** False until the server has said who is signed in (never persisted as true). */
  sessionChecked: boolean;
  persona: Persona;
  actingAs: 'personal' | 'company';
  viewProfile: ViewProfile;
  dev: { force: ForceState; panel: boolean };
  signup: SignupDraft;
  signin: { failures: number; lockedUntil?: number; lastUser?: string };
  prefs: {
    hideFromSearch: boolean; includePhoneOnPdf: boolean; readReceipts: boolean; thiqaNotify: boolean;
    jobAlerts: 'instant' | 'daily' | 'weekly';
    career: Record<string, boolean>; social: Record<string, boolean>; socialPausedUntil?: number;
  };
  users: User[]; companies: Company[]; jobs: Job[]; applications: Application[]; courses: Course[];
  events: EventItem[]; posts: Post[]; comments: Comment[]; blooms: Bloom[]; connections: Connection[];
  invitations: Invitation[]; chats: Chat[]; oppInvites: OpportunityInvite[]; notifs: Notif[];
  recruiterNotifs: Notif[]; docvs: Docv[]; sessions: Session[]; reports: Report[]; settings: AdminSettings;
  circles: { id: string; label?: string }[];
  following: string[]; blocked: string[]; blockedAt: Record<string, string>; dataRequestedAt?: string; hiddenAuthors: string[]; notInterested: string[];
  limits: { day: string; vouches: number; connects: number; blooms: number; posts: number; messages: number };
  ignoredUntil: Record<string, number>;
  recruiterFlow: { companyName?: string; cr?: string; certName?: string; workEmail?: string; emailVerified?: boolean; freeEmail?: boolean; submittedAt?: string };
  campaigns: Campaign[];
  teamInvites: { email: string; role: TeamRole; at: string }[];
  accessCodes: { code: string; role: TeamRole; expiresAt: string; used: boolean }[];
  audit: AuditEntry[];
  analytics: AnalyticsEvent[];
  admin: { authed: boolean; role: 'admin' | 'moderator'; name: string; notes: Record<string, string> };
  toast?: { id: number; key: string; vars?: Record<string, string | number>; tone?: 'ok' | 'error' };
}

const KEY = 'pronet.v1.state';
const VERSION = 9;

export function initialState(): State {
  return {
    version: VERSION, lang: 'en', langChosen: false, authed: false, sessionChecked: false, persona: 'student', actingAs: 'personal',
    viewProfile: 'student', dev: { force: 'none', panel: true }, signup: {}, signin: { failures: 0 },
    prefs: {
      hideFromSearch: false, includePhoneOnPdf: false, readReceipts: true, thiqaNotify: false, jobAlerts: 'daily',
      career: { docvViews: true, jobMatch: true, courseEvent: true, newApplicant: true },
      social: { connection: true, vouch: true, likes: true, comments: true, reposts: false, mentions: true, follower: true },
    },
    users: structuredClone(seed.users), companies: structuredClone(seed.companies), jobs: structuredClone(seed.jobs),
    applications: structuredClone(seed.applications), courses: structuredClone(seed.courses),
    events: structuredClone(seed.events), posts: structuredClone(seed.posts), comments: structuredClone(seed.comments),
    blooms: structuredClone(seed.blooms), connections: structuredClone(seed.connections),
    invitations: structuredClone(seed.invitations), chats: structuredClone(seed.chats),
    oppInvites: structuredClone(seed.oppInvites), notifs: structuredClone(seed.notifs),
    recruiterNotifs: structuredClone(seed.recruiterNotifs), docvs: structuredClone(seed.docvs),
    sessions: structuredClone(seed.sessions), reports: structuredClone(seed.reports),
    settings: structuredClone(seed.adminSettings),
    circles: [{ id: 'professor' }, { id: 'classmate' }, { id: 'colleague' }, { id: 'mentor' }, { id: 'client' }, { id: 'other' }],
    following: ['u_aisha', 'u_ahmed_b', 'u_mariam', 'u_ahmed_said', 'u_fatma', 'u_salim', 'u_hani', 'co_northstar', 'u_zaid'],
    blocked: ['u_blk1', 'u_blk2'], blockedAt: { u_blk1: seed.ago(17 * 24), u_blk2: seed.ago(23 * 24) }, hiddenAuthors: [], notInterested: [],
    limits: { day: today(), vouches: 0, connects: 0, blooms: 0, posts: 0, messages: 0 },
    ignoredUntil: { u_zaid: Date.now() + 20 * 864e5 },
    recruiterFlow: {}, campaigns: [], teamInvites: [{ email: 'salim@northstar.om', role: 'recruiter', at: seed.ago(48) }],
    accessCodes: [], audit: [], analytics: [],
    admin: { authed: false, role: 'admin', name: 'Alaa (ProNet)', notes: {} },
  };
}

export function today() { return new Date().toISOString().slice(0, 10); }

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as State;
      if (s.version === VERSION) return { ...s, toast: undefined, sessionChecked: false };
    }
  } catch { /* storage unavailable — fall back to seed */ }
  return initialState();
}

let state: State = load();
const listeners = new Set<() => void>();

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify({ ...state, toast: undefined })); } catch { /* ignore */ }
}

export function getState() { return state; }

/** Mutate a draft copy of the state, then publish it. */
export function update(mut: (d: State) => void) {
  const d = structuredClone(state);
  if (d.limits.day !== today()) d.limits = { day: today(), vouches: 0, connects: 0, blooms: 0, posts: 0, messages: 0 };
  mut(d);
  state = d;
  persist();
  listeners.forEach((l) => l());
}

export function resetDemo(keep: Partial<State> = {}) {
  state = { ...initialState(), ...keep };
  persist();
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); }

/** Subscribe to the store. The selector runs on every render, so selectors that use props/URL params stay correct. */
export function useStore<T>(sel: (s: State) => T): T {
  const s = useSyncExternalStore(subscribe, getState, getState);
  return sel(s);
}

let toastSeq = 1;
/** Show a toast. `key` is a language-file key (never raw text). */
export function toast(key: string, vars?: Record<string, string | number>, tone: 'ok' | 'error' = 'ok') {
  update((d) => { d.toast = { id: toastSeq++, key, vars, tone }; });
}
