// SMS adapter. Placeholder now (Outbox); an Omantel / Ooredoo driver comes later.
import type { DriverName } from '../drivers.js';
import { writeOutbox, type OutboxDb } from '../outbox.js';

export interface SmsMessage {
  /** E.164, e.g. +96891234567 */
  to: string;
  /** Template key, e.g. "otp.signup" */
  template: string;
  params?: Record<string, string | number>;
  /** Final text in the recipient's language */
  text: string;
}

export interface SmsAdapter {
  send(message: SmsMessage): Promise<void>;
}

export function createSms(driver: DriverName<'SMS_DRIVER'>, db: OutboxDb): SmsAdapter {
  switch (driver) {
    case 'outbox':
      return { send: (m) => writeOutbox(db, { channel: 'sms', to: m.to, template: m.template, params: m.params ?? {}, text: m.text }) };
  }
}
