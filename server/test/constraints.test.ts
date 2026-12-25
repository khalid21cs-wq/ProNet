// FND-03: the database itself rejects bad data (BACKEND_PLAN section 5). Needs the Docker database.
import { afterAll, describe, it } from 'vitest';
import { getDb } from '../src/db.js';
import { expectAllowed, expectRejected, makeUser } from './db-helpers.js';
import { hasDatabase } from './helpers.js';

const chars = (n: number) => 'x'.repeat(n);
const DAY = 86_400_000;

describe.skipIf(!hasDatabase)('database rules (FND-03)', () => {
  const db = getDb(process.env.DATABASE_URL!);
  afterAll(() => db.$disconnect());

  describe('users and profiles', () => {
    it('phone must be an Omani mobile', () =>
      expectRejected(db, 'User_phone_format_chk', (tx) => makeUser(tx, { phone: '+96812345678' })));
    it('username is 3–30 of A–Z a–z 0–9 _ .', async () => {
      await expectRejected(db, 'User_username_format_chk', (tx) => makeUser(tx, { username: 'ab' }));
      await expectRejected(db, 'User_username_format_chk', (tx) => makeUser(tx, { username: 'has space' }));
      await expectRejected(db, 'User_username_format_chk', (tx) => makeUser(tx, { username: chars(31) }));
    });
    it('usernames are unique ignoring case', () =>
      expectRejected(db, 'username', async (tx) => {
        await makeUser(tx, { username: 'Case.Test' });
        await makeUser(tx, { username: 'case.test' });
      }));
    it('an account needs a phone or an email', () =>
      expectRejected(db, 'User_contact_chk', (tx) => makeUser(tx, { phone: null, email: null })));
    it('headline ≤ 120 and About ≤ 2,600 characters', async () => {
      await expectRejected(db, 'Profile_headline_len_chk', (tx, f) => tx.profile.update({ where: { userId: f.a.id }, data: { headline: chars(121) } }));
      await expectRejected(db, 'Profile_about_len_chk', (tx, f) => tx.profile.update({ where: { userId: f.a.id }, data: { about: chars(2601) } }));
      await expectAllowed(db, (tx, f) => tx.profile.update({ where: { userId: f.a.id }, data: { headline: chars(120), about: chars(2600) } }));
    });
    it('DOCV items only in list sections; max 30 skills', async () => {
      await expectRejected(db, 'DocvItem_list_section_chk', (tx, f) => tx.docvItem.create({ data: { userId: f.a.id, section: 'about', position: 0, data: {} } }));
      await expectRejected(db, 'UserSkill_position_chk', async (tx, f) => {
        const skill = await tx.skill.create({ data: { slug: 'test-skill-30', name: 'Test' } });
        await tx.userSkill.create({ data: { userId: f.a.id, skillId: skill.id, position: 30 } });
      });
    });
  });

  describe('network', () => {
    it('a follow has exactly one target, never yourself, once per target', async () => {
      await expectRejected(db, 'Follow_one_target_chk', (tx, f) => tx.follow.create({ data: { followerId: f.a.id } }));
      await expectRejected(db, 'Follow_one_target_chk', (tx, f) =>
        tx.follow.create({ data: { followerId: f.a.id, followeeUserId: f.b.id, followeeCompanyId: f.company.id } }));
      await expectRejected(db, 'Follow_not_self_chk', (tx, f) => tx.follow.create({ data: { followerId: f.a.id, followeeUserId: f.a.id } }));
      await expectRejected(db, 'Follow_user_key', async (tx, f) => {
        await tx.follow.create({ data: { followerId: f.a.id, followeeUserId: f.b.id } });
        await tx.follow.create({ data: { followerId: f.a.id, followeeUserId: f.b.id } });
      });
    });
    it('max 12 circles; a custom circle needs a label', async () => {
      await expectRejected(db, 'Circle_position_chk', (tx, f) => tx.circle.create({ data: { ownerId: f.a.id, label: 'Extra', position: 12 } }));
      await expectRejected(db, 'Circle_named_chk', (tx, f) => tx.circle.create({ data: { ownerId: f.a.id, position: 6 } }));
    });
    it('request note is 10–300 characters, never to yourself', async () => {
      const req = (note: string) => (tx: Parameters<Parameters<typeof expectAllowed>[1]>[0], f: { a: { id: string }; b: { id: string } }) =>
        tx.connectionRequest.create({ data: { fromId: f.a.id, toId: f.b.id, relationship: 'other', note } });
      await expectRejected(db, 'ConnectionRequest_note_len_chk', req(chars(9)));
      await expectRejected(db, 'ConnectionRequest_note_len_chk', req(chars(301)));
      await expectAllowed(db, req(chars(10)));
      await expectAllowed(db, req(chars(300)));
      await expectRejected(db, 'ConnectionRequest_not_self_chk', (tx, f) =>
        tx.connectionRequest.create({ data: { fromId: f.a.id, toId: f.a.id, relationship: 'other', note: chars(20) } }));
    });
    it('one pending request per pair; a new one is allowed once the old one was answered', async () => {
      const data = (status: 'pending' | 'ignored', f: { a: { id: string }; b: { id: string } }) => ({
        fromId: f.a.id, toId: f.b.id, relationship: 'other' as const, note: chars(20), status, respondedAt: status === 'pending' ? null : new Date(),
      });
      await expectRejected(db, 'ConnectionRequest_pending_pair_key', async (tx, f) => {
        await tx.connectionRequest.create({ data: data('pending', f) });
        await tx.connectionRequest.create({ data: data('pending', f) });
      });
      await expectAllowed(db, async (tx, f) => {
        await tx.connectionRequest.create({ data: data('ignored', f) });
        await tx.connectionRequest.create({ data: data('pending', f) });
      });
      await expectRejected(db, 'ConnectionRequest_responded_chk', (tx, f) =>
        tx.connectionRequest.create({ data: { ...data('pending', f), status: 'accepted', respondedAt: null } }));
    });
    it('no connection to yourself', () =>
      expectRejected(db, 'Connection_not_self_chk', async (tx, f) => {
        const circle = await tx.circle.create({ data: { ownerId: f.a.id, defaultKey: 'other', position: 0 } });
        await tx.connection.create({ data: { ownerId: f.a.id, otherId: f.a.id, relationship: 'other', circleId: circle.id, since: new Date() } });
      }));
  });

  describe('posts', () => {
    it('exactly one author', async () => {
      await expectRejected(db, 'Post_one_author_chk', (tx, f) => tx.post.create({ data: { postedById: f.a.id, format: 'pronode' } }));
      await expectRejected(db, 'Post_one_author_chk', (tx, f) =>
        tx.post.create({ data: { postedById: f.a.id, authorUserId: f.a.id, authorCompanyId: f.company.id, format: 'pronode' } }));
    });
    it('long posts are 3,000–25,000 characters; videos ≤ 90 s', async () => {
      const long = (body: string) => (tx: Parameters<Parameters<typeof expectAllowed>[1]>[0], f: { a: { id: string } }) =>
        tx.post.create({ data: { authorUserId: f.a.id, postedById: f.a.id, format: 'long', title: 'T', body } });
      await expectRejected(db, 'Post_long_chk', long(chars(2999)));
      await expectRejected(db, 'Post_long_chk', long(chars(25001)));
      await expectAllowed(db, long(chars(3000)));
      await expectRejected(db, 'Post_video_chk', (tx, f) =>
        tx.post.create({ data: { authorUserId: f.a.id, postedById: f.a.id, format: 'video', videoSeconds: 91 } }));
    });
    it('ProNode: max 10 nodes, 1–400 characters each', async () => {
      const node = (position: number, text: string) => async (tx: Parameters<Parameters<typeof expectAllowed>[1]>[0], f: { a: { id: string } }) => {
        const post = await tx.post.create({ data: { authorUserId: f.a.id, postedById: f.a.id, format: 'pronode' } });
        await tx.postNode.create({ data: { postId: post.id, position, text } });
      };
      await expectRejected(db, 'PostNode_position_chk', node(10, 'x'));
      await expectRejected(db, 'PostNode_text_len_chk', node(0, chars(401)));
      await expectRejected(db, 'PostNode_text_len_chk', node(0, ''));
      await expectAllowed(db, node(9, chars(400)));
    });
  });

  describe('companies and jobs', () => {
    it('one page per CR number, rejected pages do not count', async () => {
      await expectRejected(db, 'Company_crNumber_active_key', async (tx) => {
        await tx.company.create({ data: { name: 'A', initials: 'A', crNumber: '5550001', status: 'pending' } });
        await tx.company.create({ data: { name: 'B', initials: 'B', crNumber: '5550001', status: 'draft' } });
      });
      await expectAllowed(db, async (tx) => {
        await tx.company.create({ data: { name: 'A', initials: 'A', crNumber: '5550001', status: 'rejected', rejectionReason: 'Mismatch' } });
        await tx.company.create({ data: { name: 'B', initials: 'B', crNumber: '5550001', status: 'pending' } });
      });
      await expectRejected(db, 'Company_approved_chk', (tx) => tx.company.create({ data: { name: 'A', initials: 'A', status: 'approved' } }));
    });
    it('one owner per company, one company per user', async () => {
      await expectRejected(db, 'CompanyMember_one_owner_key', async (tx, f) => {
        await tx.companyMember.create({ data: { companyId: f.company.id, userId: f.a.id, role: 'owner', joinedVia: 'created_company' } });
        await tx.companyMember.create({ data: { companyId: f.company.id, userId: f.b.id, role: 'owner', joinedVia: 'invite' } });
      });
      await expectRejected(db, 'userId', async (tx, f) => {
        const other = await tx.company.create({ data: { name: 'Other', initials: 'O' } });
        await tx.companyMember.create({ data: { companyId: f.company.id, userId: f.a.id, role: 'recruiter', joinedVia: 'invite' } });
        await tx.companyMember.create({ data: { companyId: other.id, userId: f.a.id, role: 'recruiter', joinedVia: 'invite' } });
      });
    });
    it('pay: min ≤ max, unpaid means no pay', async () => {
      await expectRejected(db, 'Job_pay_order_chk', (tx, f) => tx.job.update({ where: { id: f.job.id }, data: { payMin: 500, payMax: 400 } }));
      await expectRejected(db, 'Job_unpaid_chk', (tx, f) => tx.job.update({ where: { id: f.job.id }, data: { unpaid: true, payMin: 100 } }));
    });
    it('a job is open for at most 60 days; drafts have no dates', async () => {
      const posted = new Date();
      await expectRejected(db, 'Job_dates_chk', (tx, f) =>
        tx.job.update({ where: { id: f.job.id }, data: { postedAt: posted, endsAt: new Date(posted.getTime() + 61 * DAY) } }));
      await expectAllowed(db, (tx, f) =>
        tx.job.update({ where: { id: f.job.id }, data: { postedAt: posted, endsAt: new Date(posted.getTime() + 60 * DAY) } }));
      await expectRejected(db, 'Job_dates_chk', (tx, f) => tx.job.update({ where: { id: f.job.id }, data: { endsAt: null } }));
      await expectAllowed(db, (tx, f) => tx.job.update({ where: { id: f.job.id }, data: { status: 'draft', postedAt: null, endsAt: null } }));
    });
    it('max 3 screening questions', () =>
      expectRejected(db, 'ScreeningQuestion_position_chk', (tx, f) => tx.screeningQuestion.create({ data: { jobId: f.job.id, position: 3, text: 'Q' } })));
    it('one application per person per job; match score 0–100', async () => {
      await expectRejected(db, 'jobId', async (tx, f) => {
        await tx.application.create({ data: { jobId: f.job.id, applicantId: f.b.id } });
        await tx.application.create({ data: { jobId: f.job.id, applicantId: f.b.id } });
      });
      await expectRejected(db, 'Application_matchScore_chk', (tx, f) =>
        tx.application.create({ data: { jobId: f.job.id, applicantId: f.b.id, matchScoreAtApply: 101 } }));
    });
  });
});
