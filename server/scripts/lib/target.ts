// Shared by scripts that change data: show which database they will touch, and ask first.
import { createInterface } from 'node:readline/promises';

export function describeTarget(databaseUrl: string): string {
  const u = new URL(databaseUrl);
  const local = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(u.hostname);
  return `${u.hostname}:${u.port || 5432}${u.pathname} as ${decodeURIComponent(u.username)} (${local ? 'LOCAL Docker' : 'REMOTE'})`;
}

/** Asks on the terminal; true only if the answer is exactly "yes". */
export async function confirm(question: string): Promise<boolean> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(`${question} Type yes to continue: `)).trim() === 'yes';
  } finally {
    rl.close();
  }
}

export function refuse(why: string): never {
  console.error(`Refusing: ${why}`);
  process.exit(1);
}
