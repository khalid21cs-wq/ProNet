// Analytics events (approved spec, "Analytics: what to track").
// Each event stores user ID, time, user type and university — never message or post text.
import { getState, update } from '@/store/store';
import { me } from './selectors';

export type EventName =
  | 'sign_up_started' | 'sign_up_completed' | 'university_verified' | 'profile_section_added' | 'post_created'
  | 'bloom_created' | 'like' | 'comment' | 'vouch_given' | 'connection_requested' | 'connection_accepted'
  | 'message_sent' | 'job_viewed' | 'job_applied' | 'status_changed' | 'hired' | 'company_requested'
  | 'company_approved' | 'report_created' | 'thiqa_notify_optin';

export function track(event: EventName) {
  const s = getState();
  const u = me(s);
  const entry = { event, at: new Date().toISOString(), userId: u.id, userType: u.whoYouAre, university: u.university };
  // In production: send to the analytics endpoint. Here we keep the last 500 for the admin dashboard demo.
  update((d) => { d.analytics = [entry, ...d.analytics].slice(0, 500); });
  if (import.meta.env.DEV) console.debug('[analytics]', entry);
}
