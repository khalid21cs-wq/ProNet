// Deterministic UUIDs for test data (DECISIONS #82).
// The same mock id always gives the same UUID, so re-running the seed never duplicates rows and
// "u_khalsa" in the frontend mock is always the same database user.
import { createHash } from 'node:crypto';

/** Fixed namespace for ProNet seed ids (never change it: every seeded id depends on it). */
const NAMESPACE = Buffer.from('6f1c2a7e8b3d4c5f9a0e1d2c3b4a5968', 'hex');

/** RFC 4122 version-5 style UUID from a kind ("user", "job", …) and a key (the mock id). */
export function seedId(kind: string, key: string): string {
  const hash = createHash('sha1').update(NAMESPACE).update(`${kind}:${key}`).digest();
  const b = hash.subarray(0, 16);
  b[6] = (b[6]! & 0x0f) | 0x50; // version 5
  b[8] = (b[8]! & 0x3f) | 0x80; // RFC 4122 variant
  const h = b.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export const userId = (key: string) => seedId('user', key);
export const companyId = (key: string) => seedId('company', key);
export const jobId = (key: string) => seedId('job', key);
export const skillId = (slug: string) => seedId('skill', slug);
export const postId = (key: string) => seedId('post', key);
