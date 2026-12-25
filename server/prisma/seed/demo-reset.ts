// What `npm run demo:reset` undoes: the demo students' applications to the demo job (with their answers
// and status history), then the job's applicant counter is recounted. Nothing else is touched.
import type { Db } from '../../src/db.js';
import { DEMO, DEMO_JOB_ID } from './demo.js';
import { userId } from './ids.js';

const DEMO_STUDENTS = [userId(DEMO.student), userId(DEMO.backup)];
const where = { jobId: DEMO_JOB_ID, applicantId: { in: DEMO_STUDENTS } };

/** The demo applications that a reset would remove (for the confirmation prompt). */
export function demoApplications(db: Db) {
  return db.application.findMany({ where, select: { id: true, status: true, applicant: { select: { username: true } } } });
}

export async function resetDemo(db: Db): Promise<{ removed: number; applicantCount: number }> {
  return db.$transaction(async (tx) => {
    // Answers and status events go with the application (ON DELETE CASCADE).
    const { count } = await tx.application.deleteMany({ where });
    const applicantCount = await tx.application.count({ where: { jobId: DEMO_JOB_ID } });
    await tx.job.update({ where: { id: DEMO_JOB_ID }, data: { applicantCount } });
    return { removed: count, applicantCount };
  });
}
