// The frontend mock store (src/data/mock.ts) as database rows, with the same ids (via seedId).
// Differences from the mock, on purpose:
// - Companies get made-up ".test" email domains and websites; the mock uses real companies' domains.
// - Counters (followers, applicants) are computed from the rows, not copied from the mock.
// - Long posts are extended to the 3,000-character minimum with extra paragraphs.
// - Recruiters who post jobs are members of the company that posts them.
import * as mock from '../../../src/data/mock.js';
import type { Prisma } from '../../src/generated/prisma/client.js';
import { hoursAgo, type SeedData } from './builder.js';
import { companyId, jobId, postId, seedId, skillId, userId } from './ids.js';
import { extendLongBody } from './text.js';

type WhoYouAre = Prisma.UserCreateManyInput['whoYouAre'];

export const BIRTH_YEAR: Record<WhoYouAre, number> = {
  university_student: 2004, fresh_graduate: 2002, job_seeker: 2000, employee: 1991, retired: 1958,
};
export const GOALS: Record<WhoYouAre, Prisma.UserCreateManyInput['goals']> = {
  university_student: ['jobs', 'courses', 'connections'],
  fresh_graduate: ['jobs', 'connections'],
  job_seeker: ['jobs', 'courses'],
  employee: ['connections', 'share', 'happening'],
  retired: ['share', 'connections'],
};

/** Made-up domains; the mock's domains belong to real companies. */
const TEST_DOMAINS: Record<string, string> = {
  co_sila: 'silatelecom.test', co_bayan: 'bayanmobile.test', co_wadi: 'wadibank.test', co_qasr: 'qasrenergy.test',
  co_delta: 'deltapetroleum.test', co_raha: 'rahagas.test', co_falaj: 'falajenergy.test', co_northstar: 'northstar.test',
};

/** Extra skills so a "full profile" can have 30. power_bi has no Arabic name yet (needsTranslation edge case). */
const EXTRA_SKILLS: [string, string, string | null][] = [
  ['power_bi', 'Power BI', null], ['negotiation', 'Negotiation', 'التفاوض'], ['accounting', 'Accounting', 'المحاسبة'],
  ['customer_service', 'Customer service', 'خدمة العملاء'], ['translation', 'Translation', 'الترجمة'],
];

/** Who posts each mock job: a member of the company (filled in by synthetic.ts for companies without one). */
export const JOB_POSTER: Record<string, string> = {
  co_northstar: 'u_noor', co_bayan: 'u_may', co_wadi: 'u_muna',
  co_sila: 'u_gen_owner_sila', co_qasr: 'u_gen_owner_qasr', co_delta: 'u_gen_owner_delta',
  co_raha: 'u_gen_owner_raha', co_falaj: 'u_gen_owner_falaj',
};

export function addMock(d: SeedData): void {
  // Skills
  for (const s of mock.skillsList) d.skills.push({ id: skillId(s.id), slug: s.id, name: s.name, nameAr: s.nameAr });
  for (const [slug, name, nameAr] of EXTRA_SKILLS) d.skills.push({ id: skillId(slug), slug, name, nameAr, needsTranslation: nameAr === null });

  // Users + profiles + skills
  const docvs = new Map(mock.docvs.map((x) => [x.userId, x]));
  for (const u of mock.users) {
    const docv = docvs.get(u.id);
    const createdAt = new Date(u.createdAt);
    d.addUser(u.id, {
      phone: d.nextPhone(), username: u.username, firstName: u.firstName, lastName: u.lastName, nameAlt: u.nameAlt ?? null,
      birthYear: u.isProfessor ? 1972 : BIRTH_YEAR[u.whoYouAre], ageVerifiedAt: createdAt, whoYouAre: u.whoYouAre,
      goals: GOALS[u.whoYouAre], createdAt,
    }, {
      headline: u.headline, signature: u.signature ?? null, specialisation: u.specialisation, workStatus: u.status,
      city: u.city, field: u.field, major: u.major ?? null, university: u.university ?? null, gradYear: u.gradYear ?? null,
      availabilityHours: u.availability.hoursPerWeek, availabilityDays: u.availability.days, availableFrom: u.availability.from,
      about: docv?.about ?? '', sectionOrder: docv?.order ?? [], bannerKind: docv?.bannerKind ?? 'image', hue: u.hue, createdAt,
    }, u.skills.map((s) => s.skillId));
  }

  // DOCV items
  for (const docv of mock.docvs) {
    for (const [section, items] of Object.entries(docv.sections)) {
      items.forEach(({ id, ...data }, position) => {
        const row = section === 'recommendations' ? { authorId: userId(String(data.title)), text: data.text } : data;
        d.docvItems.push({
          id: seedId('docvItem', `${docv.userId}:${section}:${id}`), userId: userId(docv.userId),
          section: section as Prisma.DocvItemCreateManyInput['section'], position, data: row as Prisma.InputJsonValue,
        });
      });
    }
  }

  // Companies + team members
  for (const c of mock.companies) {
    const status = c.status === 'approved' || c.status === 'pending' ? c.status : 'draft';
    d.companies.push({
      id: companyId(c.id), name: c.name, initials: c.initials, tagline: c.tagline, industry: c.industry, size: c.size,
      city: c.city, website: c.website ? TEST_DOMAINS[c.id] ?? null : null, about: c.about, crNumber: c.crNumber ?? null,
      workEmailDomain: TEST_DOMAINS[c.id] ?? null, status, approvedAt: status === 'approved' ? hoursAgo(24 * 60) : null,
      hue: c.hue, createdAt: hoursAgo(24 * 90),
    });
  }
  for (const u of mock.users) {
    if (!u.companyId || !u.teamRole) continue;
    d.members.push({
      id: seedId('member', u.id), companyId: companyId(u.companyId), userId: userId(u.id), role: u.teamRole,
      joinedVia: u.teamRole === 'owner' ? 'created_company' : u.teamRole === 'recruiter' ? 'access_code' : 'invite',
    });
  }

  // Jobs, skills, screening questions
  for (const j of mock.jobs) {
    const id = jobId(j.id);
    d.jobs.push({
      id, companyId: companyId(j.companyId), createdById: userId(JOB_POSTER[j.companyId]!), title: j.title, type: j.type,
      city: j.city, workMode: j.remote ? 'remote' : j.hybrid ? 'hybrid' : 'onsite',
      payMin: j.unpaid ? null : j.payMin ?? null, payMax: j.unpaid ? null : j.payMax ?? null, unpaid: j.unpaid ?? false,
      hoursPerWeek: j.hoursPerWeek, startMonth: j.startDate, durationMonths: j.durationMonths ?? null,
      description: j.description, requirements: j.requirements ?? null, field: j.field, autoMatch: j.autoMatch ?? false,
      status: j.status, postedAt: new Date(j.postedAt), endsAt: new Date(j.endsAt), createdAt: new Date(j.postedAt),
    });
    for (const s of j.skills) d.jobSkills.push({ jobId: id, skillId: skillId(s) });
    j.screening.forEach((q, position) => d.screening.push({ id: seedId('screening', `${j.id}:${q.id}`), jobId: id, position, text: q.text, required: q.required }));
  }

  // Applications with answers and status history
  const jobsById = new Map(mock.jobs.map((j) => [j.id, j]));
  for (const a of mock.applications) {
    const job = jobsById.get(a.jobId)!;
    const id = d.apply(a.id, {
      job: jobId(a.jobId), applicant: userId(a.userId), recruiter: userId(JOB_POSTER[job.companyId]!), status: a.status,
      createdAt: new Date(a.createdAt), lastStatusAt: new Date(a.updatedAt), withPitch: a.withPitch, includePhone: a.includePhone,
      interviewAt: a.interviewAt ? new Date(a.interviewAt) : null, seenByRecruiterAt: a.isNew ? null : new Date(a.updatedAt),
    });
    for (const [qid, answer] of Object.entries(a.answers)) {
      d.answers.push({ applicationId: id, questionId: seedId('screening', `${a.jobId}:${qid}`), answer });
    }
  }

  // Connections (the student's network) and pending invitations
  const notes: Record<string, string> = {
    professor: 'Thank you for teaching our course this semester.', mentor: 'Thank you for mentoring me on my portfolio.',
    classmate: 'We study in the same department at SQU.', colleague: 'We worked together at the hackathon.',
    client: 'Thanks for the freelance project last spring.', other: 'Glad we met at the career fair.',
  };
  for (const c of mock.connections) d.connect(mock.ME_STUDENT, c.userId, c.relationship, new Date(c.since), notes[c.relationship]!);
  for (const i of mock.invitations) d.request(i.fromId, i.toId, i.relationship, i.note, 'pending', new Date(i.createdAt));

  // Company follows by the student
  for (const co of ['co_bayan', 'co_northstar', 'co_wadi']) d.follow(mock.ME_STUDENT, { company: co }, hoursAgo(24 * 30));

  // Posts
  for (const p of mock.posts) {
    const isCompany = p.authorKind === 'company';
    d.posts.push({
      id: postId(p.id), authorUserId: isCompany ? null : userId(p.authorId), authorCompanyId: isCompany ? companyId(p.authorId) : null,
      postedById: userId(isCompany ? 'u_noor' : p.authorId), format: p.format, title: p.title ?? null,
      body: p.format === 'long' && p.body ? extendLongBody(p.body) : p.body ?? null, caption: p.caption ?? null,
      videoSeconds: p.videoSeconds ?? null, jobId: p.jobId ? jobId(p.jobId) : null, visibility: p.visibility,
      topic: p.topic ?? null, university: p.university ?? null, studentWork: p.studentWork ?? false,
      editedAt: p.editedAt ? new Date(p.editedAt) : null, createdAt: new Date(p.createdAt),
    });
    (p.nodes ?? []).forEach((n, position) => d.postNodes.push({ id: seedId('postNode', `${p.id}:${position}`), postId: postId(p.id), position, text: n.text }));
  }
}
