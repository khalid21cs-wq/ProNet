// Every number here comes from "ProNet v1 — Instructions for Developers".
// They are "sensible starting points" — change them here, not inside screens.
export const RULES = {
  minAge: 18,
  otp: { length: 6, validMinutes: 10, maxWrongTries: 5, resendSeconds: 60, maxSmsPerHour: 5 },
  signin: { maxFailures: 5, lockMinutes: 15, sessionDays: 30 },
  username: { min: 3, max: 30 },
  password: { min: 8 },
  headlineMax: 120,
  aboutMax: 2600,
  spotlightMax: 6,
  bannerVideo: { seconds: 15, mb: 20 },
  pitchVideo: { seconds: 45, mb: 50 },
  skillsMax: 30,
  vouch: { minAccountDays: 7, maxPerDay: 10 },
  pronode: { chars: 400, maxNodes: 10, maxImages: 4 },
  longPost: { min: 3000, max: 25000 },
  video: { seconds: 90, mb: 100 },
  editWindowHours: 24,
  commentMax: 1250,
  bloom: { hours: 24, maxPerDay: 8, streakDays: 5 },
  connect: { noteMin: 10, noteMax: 300, perDay: 30, maxPending: 100, ignoredCooldownDays: 30, maxCircles: 12 },
  message: { pdfMb: 20, voiceSeconds: 120 },
  slots: { min: 1, max: 5, reminderMinutes: 60 },
  job: { maxSkills: 10, maxScreening: 3, maxOpenDays: 60 },
  noResponseDays: 30,
  crCertMb: 10,
  accessCodeDays: 7,
  companyReviewHours: 48,
  newAccount: { hours: 24, postsPerDay: 10, messagesPerDay: 20 },
  autoHideReporters: 3,
  quietHours: { from: '23:00', to: '07:00' },
  deletionDays: 30,
  jobMatchPushMin: 70,
} as const;

export const FREE_EMAIL_DOMAINS = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'live.com', 'icloud.com'];

/** Omani mobile numbers: 8 digits starting with 7 or 9 (after +968). */
export function isOmaniMobile(raw: string) {
  const d = raw.replace(/\D/g, '');
  return /^[79]\d{7}$/.test(d);
}
export function formatOmaniMobile(raw: string) {
  const d = raw.replace(/\D/g, '').slice(0, 8);
  return d.length > 4 ? `${d.slice(0, 4)} ${d.slice(4)}` : d;
}
export function maskPhone(raw: string) {
  const d = raw.replace(/\D/g, '');
  return d.length >= 8 ? `+968 ${d[0]}••• ${d.slice(4)}` : `+968 ${d}`;
}

export function usernameProblem(name: string): 'length' | 'chars' | null {
  if (name.length < RULES.username.min || name.length > RULES.username.max) return 'length';
  if (!/^[A-Za-z0-9_.]+$/.test(name)) return 'chars';
  return null;
}

export function passwordChecks(pw: string, confirm?: string) {
  return {
    length: pw.length >= RULES.password.min,
    number: /\d/.test(pw),
    upper: /[A-Z]/.test(pw),
    ...(confirm !== undefined ? { match: pw.length > 0 && pw === confirm } : {}),
  };
}

export function ageFrom(dobIso: string) {
  const dob = new Date(dobIso);
  if (Number.isNaN(dob.getTime())) return -1;
  const n = new Date();
  let a = n.getFullYear() - dob.getFullYear();
  const m = n.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && n.getDate() < dob.getDate())) a--;
  return a;
}

export function isEmail(s: string) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim()); }
export function emailDomain(s: string) { return s.trim().toLowerCase().split('@')[1] ?? ''; }

export function hoursSince(iso: string) { return (Date.now() - new Date(iso).getTime()) / 36e5; }
export function daysSince(iso: string) { return hoursSince(iso) / 24; }

/** Banned words / links filter (admin-managed list). */
export function containsBanned(text: string, banned: string[]) {
  const low = text.toLowerCase();
  return banned.some((w) => w && low.includes(w.toLowerCase()));
}
