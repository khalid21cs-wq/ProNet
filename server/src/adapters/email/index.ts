// Email adapter. Placeholder now (Outbox); a real email provider comes later.
import type { DriverName } from '../drivers.js';
import { writeOutbox, type OutboxDb } from '../outbox.js';

export interface EmailMessage {
  to: string;
  template: string;
  params?: Record<string, string | number>;
  subject: string;
  /** Plain-text body in the recipient's language */
  text: string;
}

export interface EmailAdapter {
  send(message: EmailMessage): Promise<void>;
}

export function createEmail(driver: DriverName<'EMAIL_DRIVER'>, db: OutboxDb): EmailAdapter {
  switch (driver) {
    case 'outbox':
      return {
        send: (m) =>
          writeOutbox(db, { channel: 'email', to: m.to, template: m.template, params: m.params ?? {}, subject: m.subject, text: m.text }),
      };
  }
}
