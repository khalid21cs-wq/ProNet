// Shared writer for the placeholder SMS / email / push drivers (DECISIONS #78).
import type { Db } from '../db.js';

export type OutboxDb = Pick<Db, 'outboxMessage'>;

export interface OutboxEntry {
  channel: 'sms' | 'email' | 'push';
  to: string;
  template: string;
  params: Record<string, string | number>;
  text: string;
  subject?: string;
}

export async function writeOutbox(db: OutboxDb, entry: OutboxEntry): Promise<void> {
  await db.outboxMessage.create({ data: { ...entry, subject: entry.subject ?? null } });
}
