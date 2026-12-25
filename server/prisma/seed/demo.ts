// The management demo (26 Dec 2026): who signs in and which job they use (docs/DEMO_SCRIPT.md).
import { jobId, userId } from './ids.js';

export const DEMO = {
  /** The student who applies (Khalsa, khalsa.said). */
  student: 'u_khalsa',
  /** Backup student with no application, if the main one is used up (shatha.balushi). */
  backup: 'u_gen_backup',
  /** The recruiter who reviews (Noor, noor.kindi, owner of Northstar). */
  recruiter: 'u_noor',
  /** Junior Front-end Developer at Northstar: Khalsa hasn't applied; question 1 is required. */
  job: 'j_ns_fe',
} as const;

/** Accounts that get the demo password (scripts/demo-passwords.ts). */
export const DEMO_ACCOUNT_IDS = [DEMO.student, DEMO.backup, DEMO.recruiter].map(userId);
export const DEMO_JOB_ID = jobId(DEMO.job);
