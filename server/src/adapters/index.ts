// Builds every adapter from env. Services receive adapters through the request context,
// never by importing a driver directly, so switching to a real service is a config change.
import type { Db } from '../db.js';
import type { Env } from '../env.js';
import { createEmail, type EmailAdapter } from './email/index.js';
import { createSms, type SmsAdapter } from './sms/index.js';

export interface Adapters {
  sms: SmsAdapter;
  email: EmailAdapter;
}

export function createAdapters(env: Pick<Env, 'SMS_DRIVER' | 'EMAIL_DRIVER'>, db: Db): Adapters {
  return {
    sms: createSms(env.SMS_DRIVER, db),
    email: createEmail(env.EMAIL_DRIVER, db),
  };
}
