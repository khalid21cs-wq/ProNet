// Error codes shared by the server and the frontend.
// The server sends one of these as `error.data.appCode`; the frontend turns it into en/ar copy.
// Stories add their own codes here (e.g. 'otp.locked', 'username.taken').

export const APP_ERROR_CODES = [
  'auth.required', // no valid session
  'auth.forbidden', // signed in, but not allowed
  'auth.invalid', // sign-in: unknown account or wrong password (one answer for both)
  'auth.unavailable', // sign-in: right password, but the account is suspended, banned or being deleted
  'validation', // input failed the Zod schema
  'not_found',
  'job.closed', // apply: the job is closed, hidden or no longer exists
  'job.answerRequired', // apply: a required screening question has no answer
  'job.alreadyApplied', // apply: one application per job
  'application.badMove', // recruiter: that status change isn't allowed from the current status
  'application.changed', // recruiter: someone changed the application meanwhile; reload
  'rate_limited',
  'internal', // anything unexpected; details are never sent to the client
] as const;

export type AppErrorCode = (typeof APP_ERROR_CODES)[number];

export function isAppErrorCode(value: unknown): value is AppErrorCode {
  return typeof value === 'string' && (APP_ERROR_CODES as readonly string[]).includes(value);
}
