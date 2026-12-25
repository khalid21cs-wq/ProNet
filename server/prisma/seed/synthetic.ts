// Synthetic test data on top of the mock store (DECISIONS #82): personas, edge cases, every status.
// Every key starts with "u_gen_" / "co_gen_" / "gj_" / "gp_" so it never collides with mock ids.
import type { Prisma } from '../../src/generated/prisma/client.js';
import { hoursAgo, type SeedData } from './builder.js';
import { BIRTH_YEAR, GOALS, JOB_POSTER } from './from-mock.js';
import { companyId, jobId, postId, seedId, userId } from './ids.js';
import { exactLength } from './text.js';

type UserIn = Omit<Prisma.UserCreateManyInput, 'id'>;
type ProfileIn = Omit<Prisma.ProfileCreateManyInput, 'userId'>;
type WhoYouAre = UserIn['whoYouAre'];
const DAY = 24;

function person(d: SeedData, key: string, who: WhoYouAre, u: Partial<UserIn> & Pick<UserIn, 'username' | 'firstName' | 'lastName'>,
  p: Partial<ProfileIn> = {}, skills: string[] = []): void {
  const createdAt = u.createdAt ? new Date(u.createdAt) : hoursAgo(DAY * 120);
  d.addUser(key, {
    phone: d.nextPhone(), birthYear: BIRTH_YEAR[who], ageVerifiedAt: createdAt, whoYouAre: who, goals: GOALS[who], ...u, createdAt,
  }, { city: 'Muscat', field: 'computing', availabilityHours: 20, availabilityDays: ['sun', 'mon', 'tue', 'wed', 'thu'], availableFrom: '2027-01', ...p, createdAt }, skills);
}

/** Owners/recruiters for companies the mock has no team for, plus companies in every status. */
function companies(d: SeedData): void {
  const owners: [string, string, string, string, string][] = [
    // key, company, first, last, Arabic name
    ['u_gen_owner_sila', 'co_sila', 'Badr', 'Al Hashmi', 'بدر الهاشمي'],
    ['u_gen_owner_qasr', 'co_qasr', 'Nasra', 'Al Farsi', 'ناصرة الفارسية'],
    ['u_gen_owner_delta', 'co_delta', 'Tariq', 'Al Saadi', 'طارق السعدي'],
    ['u_gen_owner_raha', 'co_raha', 'Asma', 'Al Ghailani', 'أسماء الغيلانية'],
    ['u_gen_owner_falaj', 'co_falaj', 'Majid', 'Al Riyami', 'ماجد الريامي'],
    ['u_gen_owner_wadi', 'co_wadi', 'Iman', 'Al Kharusi', 'إيمان الخروصية'],
    ['u_gen_owner_bayan', 'co_bayan', 'Saif', 'Al Nabhani', 'سيف النبهاني'],
    ['u_gen_owner_alnoor', 'co_alnoor', 'Hamad', 'Al Maskari', 'حمد المسكري'],
    ['u_gen_owner_mcs', 'co_mcs', 'Rahma', 'Al Toubi', 'رحمة التوبية'],
    ['u_gen_owner_draft', 'co_gen_draft', 'Ali', 'Al Hosni', 'علي الحسني'],
    ['u_gen_owner_rejected', 'co_gen_rejected', 'Waleed', 'Al Amri', 'وليد العامري'],
  ];

  d.companies.push(
    { id: companyId('co_gen_draft'), name: 'Sabr Studio', initials: 'SS', tagline: 'Small studio, careful work', industry: 'Design',
      size: '1–10', city: 'Nizwa', status: 'draft', hue: 300, createdAt: hoursAgo(DAY * 2) },
    // Same CR number as the pending "Al Noor Trading LLC": allowed, because rejected companies don't count.
    { id: companyId('co_gen_rejected'), name: 'Al Noor Trading', initials: 'AN', tagline: '', industry: 'Trading', size: '11–50',
      city: 'Sohar', crNumber: '1093321', status: 'rejected', rejectionReason: 'The CR certificate does not match the company name.',
      hue: 80, createdAt: hoursAgo(DAY * 20) },
  );

  owners.forEach(([key, co, first, last, alt]) => {
    const name = d.companies.find((c) => c.id === companyId(co))!.name;
    person(d, key, 'employee', { username: key.replace('u_gen_owner_', '') + '.hiring', firstName: first, lastName: last, nameAlt: alt },
      { headline: `Hiring at ${name}`, workStatus: 'hiring', field: 'business' }, ['communication', 'pm']);
    d.members.push({ id: seedId('member', key), companyId: companyId(co), userId: userId(key), role: 'owner', joinedVia: 'created_company' });
  });
}

function edgeCases(d: SeedData): void {
  const longAbout = exactLength('I build tools that help students in Oman find their first job, and I write about what I learn along the way.', 2600);

  person(d, 'u_gen_hub', 'employee', { username: 'mohammed.rashdi', firstName: 'Mohammed', lastName: 'Al Rashdi', nameAlt: 'محمد الراشدي' },
    { headline: 'Community lead · connects students with mentors across Oman', workStatus: 'not_looking', field: 'business' }, ['communication', 'public_speaking', 'pm']);
  // Arabic-only names (no Latin spelling) and Arabic UI
  person(d, 'u_gen_ar1', 'university_student', { username: 'sara.rahbi', firstName: 'سارة', lastName: 'الرحبية', lang: 'ar' },
    { headline: 'طالبة علوم حاسب في جامعة التقنية والعلوم التطبيقية', university: 'UTAS', gradYear: 2027 }, ['python', 'sql']);
  person(d, 'u_gen_ar2', 'job_seeker', { username: 'abdullah.m', firstName: 'عبدالله', lastName: 'المقبالي', lang: 'ar' },
    { headline: 'باحث عن عمل في المحاسبة', field: 'finance', city: 'Sohar' }, ['accounting', 'excel']);
  person(d, 'u_gen_ar3', 'fresh_graduate', { username: 'shaikha.b', firstName: 'شيخة', lastName: 'البادية', lang: 'ar' },
    { headline: 'خريجة تسويق من جامعة ظفار', field: 'marketing', city: 'Salalah', university: 'Dhofar University', gradYear: 2026 }, ['marketing', 'copywriting']);
  // English-only names
  person(d, 'u_gen_en1', 'employee', { username: 'daniel.moreau', firstName: 'Daniel', lastName: 'Moreau' },
    { headline: 'Engineering manager · Muscat', workStatus: 'not_looking' }, ['java', 'pm']);
  person(d, 'u_gen_en2', 'employee', { username: 'priya.nair', firstName: 'Priya', lastName: 'Nair' },
    { headline: 'Data engineer', workStatus: 'open' }, ['python', 'sql', 'power_bi']);
  // Maximum lengths
  person(d, 'u_gen_maxlen', 'university_student', { username: 'abcdefghij.klmnopqrst_uvwxyz12', firstName: 'Abdulrahman Mohammed', lastName: 'Al Abdulsalam Al Shibli', nameAlt: 'عبدالرحمن محمد العبدالسلام الشبلي' },
    { headline: exactLength('Computer Engineering student at Sultan Qaboos University, working on embedded systems and robotics', 120),
      signature: 'Long values on purpose: every field at its maximum length.', about: longAbout, university: 'Sultan Qaboos University', gradYear: 2028 });
  // Minimum lengths
  person(d, 'u_gen_min', 'job_seeker', { username: 'abd', firstName: 'Ab', lastName: 'Al' }, { headline: 'Hi' });
  // Mixed Arabic + English in one field
  person(d, 'u_gen_mixed', 'employee', { username: 'noura.mix', firstName: 'Noura', lastName: 'Al Battashi', nameAlt: 'نورة البطاشية' },
    { headline: 'مهندسة Software في Wadi Bank · React و TypeScript', about: 'أعمل على تطبيقات الويب. I also mentor students on weekends — تواصل معي.' }, ['react', 'ts']);
  // Just signed up: nothing filled in
  person(d, 'u_gen_empty', 'university_student', { username: 'new.user', firstName: 'Yasmin', lastName: 'Al Hajri', nameAlt: 'ياسمين الهاجرية', createdAt: hoursAgo(2) },
    { availabilityHours: 0, availabilityDays: [], availableFrom: null, field: '' });
  // Account states
  person(d, 'u_gen_suspended', 'job_seeker', { username: 'suspended.user', firstName: 'Fahad', lastName: 'Al Shamsi', accountStatus: 'suspended' },
    { headline: 'Suspended for spam (test account)' });
  person(d, 'u_gen_deleting', 'fresh_graduate', { username: 'leaving.user', firstName: 'Hind', lastName: 'Al Kalbani', accountStatus: 'deleting',
    deletedAt: hoursAgo(DAY * 2), purgeAfter: hoursAgo(DAY * 2 - DAY * 30) }, { headline: 'Asked to delete the account 2 days ago' });
  // Email only (no phone), retired mentor, exactly 18 this year, a single connection
  person(d, 'u_gen_emailonly', 'employee', { phone: null, email: 'email.only@pronet.test', username: 'email.only', firstName: 'Kareem', lastName: 'Al Ismaili' },
    { headline: 'Signed up with email only' });
  person(d, 'u_gen_retired', 'retired', { username: 'salem.mentor', firstName: 'Salem', lastName: 'Al Busafi', nameAlt: 'سالم البوصافي' },
    { headline: 'Retired petroleum engineer · mentor', workStatus: 'not_looking', field: 'engineering' }, ['hse', 'pm']);
  person(d, 'u_gen_age18', 'university_student', { username: 'young.student', firstName: 'Omar', lastName: 'Al Wahshi', birthYear: new Date().getFullYear() - 18 },
    { headline: 'First-year student', university: 'GUtech', gradYear: 2030 });
  person(d, 'u_gen_one', 'university_student', { username: 'one.connection', firstName: 'Maryam', lastName: 'Al Ajmi', nameAlt: 'مريم العجمية' },
    { headline: 'Has exactly one connection', university: 'UTAS' });

  // Complete profile: 30 skills, 6 spotlight items, every DOCV section
  const all30 = d.skills.slice(0, 30).map((s) => s.slug);
  person(d, 'u_gen_full', 'fresh_graduate', { username: 'complete.profile', firstName: 'Latifa', lastName: 'Al Rawahi', nameAlt: 'لطيفة الرواحية' },
    { headline: 'Product designer and front-end developer · open to full-time roles', signature: 'Every section filled in.', about: longAbout.slice(0, 900),
      university: 'Sultan Qaboos University', gradYear: 2026, major: 'Computer Science', field: 'design', bannerKind: 'video',
      sectionOrder: ['news', 'about', 'spotlight', 'experience', 'education', 'licenses', 'projects', 'skills', 'courses', 'volunteering', 'honors', 'languages', 'recommendations'] },
    all30);
  const items: [Prisma.DocvItemCreateManyInput['section'], Record<string, unknown>[]][] = [
    ['news', [{ title: 'Graduated with honours', date: hoursAgo(DAY * 60).toISOString() }]],
    ['spotlight', Array.from({ length: 6 }, (_, i) => ({ title: `Spotlight item ${i + 1}`, kind: i % 2 ? 'image' : 'video' }))],
    ['experience', [
      { title: 'Front-end Intern', org: 'Northstar Digital', type: 'internship', start: '2025-06', end: '2025-09', location: 'Muscat · Hybrid', skills: ['react', 'ts'] },
      { title: 'UX Volunteer', org: 'SQU IT Club', type: 'part_time', start: '2024-01', current: true, location: 'Muscat' },
      { title: 'Freelance designer', org: 'Self-employed', type: 'freelance', start: '2023-03', end: '2024-12', location: 'Remote' }]],
    ['education', [{ title: 'Sultan Qaboos University', org: 'BSc Computer Science', start: '2022', end: '2026', detail: 'GPA 3.8' },
      { title: 'Al Khuwair School', org: 'General Education Diploma', start: '2019', end: '2022' }]],
    ['licenses', [{ title: 'Google UX Design Certificate', org: 'Google', start: '2024' }]],
    ['projects', [{ title: 'Bus tracker for SQU', org: 'Capstone', start: '2026' }]],
    ['courses', [{ title: 'React Fundamentals', org: 'ProNet Learning', start: '2025' }]],
    ['volunteering', [{ title: 'Coding workshops for school girls', org: 'Oman Women Association', start: '2024' }]],
    ['honors', [{ title: 'Dean’s list', org: 'SQU', start: '2025' }]],
    ['languages', [{ title: 'Arabic', level: 'native' }, { title: 'English', level: 'professional' }, { title: 'French', level: 'elementary' }]],
    ['recommendations', [{ authorId: userId('u_aisha'), text: 'One of the most careful designers I have taught.' }]],
  ];
  for (const [section, list] of items) {
    list.forEach((data, position) => d.docvItems.push({ id: seedId('docvItem', `u_gen_full:${section}:${position}`), userId: userId('u_gen_full'), section, position, data: data as Prisma.InputJsonValue }));
  }
}

/** Ordinary students and graduates at every placeholder university. */
function fillers(d: SeedData): void {
  const people: [string, string, string, WhoYouAre, string][] = [
    ['Hamed', 'Al Siyabi', 'حامد السيابي', 'university_student', 'GUtech'],
    ['Aisha', 'Al Mukhaini', 'عائشة المخينية', 'university_student', 'UTAS'],
    ['Khalfan', 'Al Habsi', 'خلفان الحبسي', 'fresh_graduate', 'University of Nizwa'],
    ['Bushra', 'Al Hinai', 'بشرى الهنائية', 'university_student', 'Dhofar University'],
    ['Saud', 'Al Abri', 'سعود العبري', 'job_seeker', 'Sultan Qaboos University'],
    ['Zainab', 'Al Lawati', 'زينب اللواتية', 'university_student', 'Sultan Qaboos University'],
    ['Nasser', 'Al Jahwari', 'ناصر الجهوري', 'fresh_graduate', 'GUtech'],
    ['Amal', 'Al Kiyumi', 'آمال الكيومية', 'university_student', 'UTAS'],
    ['Faisal', 'Al Mahrouqi', 'فيصل المحروقي', 'job_seeker', 'University of Nizwa'],
    ['Huda', 'Al Sulaimani', 'هدى السليمانية', 'university_student', 'Dhofar University'],
  ];
  const skillSets = [['python', 'sql'], ['figma', 'canva'], ['excel', 'finance'], ['react', 'js', 'html'], ['autocad', 'hse']];
  people.forEach(([first, last, alt, who, uni], i) => {
    person(d, `u_gen_s${i + 1}`, who, { username: `${first}.${last.replace('Al ', '')}${i + 1}`.toLowerCase(), firstName: first, lastName: last, nameAlt: alt },
      { headline: `${who === 'university_student' ? 'Student' : 'Graduate'} · ${uni}`, university: uni, gradYear: who === 'university_student' ? 2027 : 2025 },
      skillSets[i % skillSets.length]);
  });
}

function network(d: SeedData): void {
  const rel: Prisma.ConnectionCreateManyInput['relationship'][] = ['classmate', 'colleague', 'mentor', 'client', 'other'];
  const note = 'Great to connect after the community meetup.';
  // Dense: one person connected to 40 others
  const skip = new Set(['u_gen_hub', 'u_blk1', 'u_blk2', 'u_gen_empty', 'u_gen_suspended', 'u_gen_deleting', 'u_gen_one']);
  const keys = d.users.map((u) => keyOf(d, u.id!)).filter((k) => !skip.has(k)).slice(0, 40);
  keys.forEach((k, i) => d.connect('u_gen_hub', k, rel[i % rel.length]!, hoursAgo(DAY * (10 + i)), note));
  // Sparse: exactly one connection
  d.connect('u_gen_one', 'u_gen_ar1', 'classmate', hoursAgo(DAY * 15), 'We sit together in the data structures class.');
  // Company teams know each other
  d.connect('u_noor', 'u_khalid', 'colleague', hoursAgo(DAY * 200), 'Welcome to the Northstar talent team!');
  d.connect('u_noor', 'u_reem', 'colleague', hoursAgo(DAY * 180), 'Welcome to Northstar, happy to work together.');
  d.connect('u_gen_ar1', 'u_gen_ar3', 'other', hoursAgo(DAY * 40), 'تعرفنا في معرض الوظائف في مسقط.');
  d.connect('u_gen_full', 'u_aisha', 'professor', hoursAgo(DAY * 300), 'Thank you for supervising my capstone project.');

  // Requests in every status, plus note-length edge cases
  d.request('u_gen_en1', 'u_khalsa', 'other', 'Would like to connect about design roles.', 'ignored', hoursAgo(DAY * 10));
  d.request('u_khalsa', 'u_zaid', 'other', 'I enjoyed your post about delivery data.', 'withdrawn', hoursAgo(DAY * 3));
  d.request('u_blk1', 'u_khalsa', 'other', 'Easy money job, contact me now please.', 'blocked', hoursAgo(DAY * 20));
  d.request('u_gen_s2', 'u_gen_hub', 'other', 'Great talk', 'pending', hoursAgo(5)); // exactly 10 characters
  d.request('u_gen_maxlen', 'u_gen_full', 'classmate', exactLength('We worked together on the robotics club website and I would love to stay in touch.', 300), 'pending', hoursAgo(8));
  d.request('u_gen_s1', 'u_gen_empty', 'classmate', 'We are in the same orientation group.', 'pending', hoursAgo(1));

  // Follows: students follow a professor and some companies
  for (const u of d.users) {
    const k = keyOf(d, u.id!);
    if (u.whoYouAre === 'university_student' && k !== 'u_gen_empty') {
      d.follow(k, { user: 'u_aisha' }, hoursAgo(DAY * 50));
      d.follow(k, { company: ['co_bayan', 'co_northstar', 'co_wadi', 'co_sila'][k.length % 4]! }, hoursAgo(DAY * 45));
    }
  }
}

function jobsAndApplications(d: SeedData): void {
  const base = { city: 'Muscat', field: 'computing', startMonth: '2027-02', description: 'Test job.' };
  // Exactly 60 days open (the maximum); computed from one instant so the CHECK sees exactly 60 days.
  const plus60 = (from: Date) => new Date(from.getTime() + 60 * DAY * 3_600_000);
  const closedPosted = hoursAgo(DAY * 70);
  const partPosted = hoursAgo(DAY * 3);
  d.jobs.push(
    { id: jobId('gj_draft'), companyId: companyId('co_northstar'), createdById: userId('u_noor'), title: 'Backend Developer (draft)',
      type: 'full_time', hoursPerWeek: 40, payMin: 700, payMax: 900, status: 'draft', ...base },
    { id: jobId('gj_closed'), companyId: companyId('co_wadi'), createdById: userId('u_muna'), title: 'Customer Service Trainee',
      type: 'full_time', hoursPerWeek: 40, payMin: 350, payMax: 400, status: 'closed', field: 'business',
      postedAt: closedPosted, endsAt: plus60(closedPosted), city: 'Muscat', startMonth: '2026-11', description: 'Closed after 60 days.' },
    { id: jobId('gj_parttime'), companyId: companyId('co_sila'), createdById: userId(JOB_POSTER.co_sila!), title: 'Part-time Retail Assistant',
      type: 'part_time', hoursPerWeek: 15, payMin: 120, payMax: 150, status: 'open', postedAt: partPosted, endsAt: plus60(partPosted),
      ...base, field: 'business', city: 'Salalah' },
    // A pending company can only keep drafts
    { id: jobId('gj_pending_company'), companyId: companyId('co_alnoor'), createdById: userId('u_gen_owner_alnoor'), title: 'Warehouse Coordinator',
      type: 'full_time', hoursPerWeek: 40, payMin: 400, payMax: 450, status: 'draft', ...base, city: 'Sohar', field: 'business' },
  );
  d.jobSkills.push(
    { jobId: jobId('gj_draft'), skillId: seedId('skill', 'node') }, { jobId: jobId('gj_closed'), skillId: seedId('skill', 'customer_service') },
    { jobId: jobId('gj_parttime'), skillId: seedId('skill', 'communication') },
  );
  d.screening.push(
    { id: seedId('screening', 'gj_parttime:q1'), jobId: jobId('gj_parttime'), position: 0, text: 'Which days can you work?', required: true },
    { id: seedId('screening', 'gj_parttime:q2'), jobId: jobId('gj_parttime'), position: 1, text: 'Do you live in Salalah?', required: true },
    { id: seedId('screening', 'gj_parttime:q3'), jobId: jobId('gj_parttime'), position: 2, text: 'Anything else we should know?', required: false },
  );

  const closed = { job: jobId('gj_closed'), recruiter: userId('u_muna') };
  d.apply('gen_hired', { ...closed, applicant: userId('u_gen_full'), status: 'hired', createdAt: hoursAgo(DAY * 65), lastStatusAt: hoursAgo(DAY * 12), seenByRecruiterAt: hoursAgo(DAY * 64) });
  d.apply('gen_closed_ns', { ...closed, applicant: userId('u_gen_ar2'), status: 'not_selected', createdAt: hoursAgo(DAY * 60), lastStatusAt: hoursAgo(DAY * 30), seenByRecruiterAt: hoursAgo(DAY * 59) });
  ['u_gen_s1', 'u_gen_s5', 'u_gen_ar2', 'u_gen_s9'].forEach((who, i) => {
    const appId = d.apply(`gen_pt_${i}`, { job: jobId('gj_parttime'), recruiter: userId(JOB_POSTER.co_sila!), applicant: userId(who),
      status: i === 0 ? 'shortlisted' : 'applied', createdAt: hoursAgo(DAY * 2 - i), lastStatusAt: hoursAgo(DAY - i) });
    d.answers.push({ applicationId: appId, questionId: seedId('screening', 'gj_parttime:q1'), answer: 'Thursday to Saturday' },
      { applicationId: appId, questionId: seedId('screening', 'gj_parttime:q2'), answer: i % 2 ? 'No, Muscat' : 'Yes' });
  });
}

function posts(d: SeedData): void {
  const arabic = 'تعلمت خلال سنتي الأولى في الجامعة أن المشاريع الصغيرة تعلّمك أكثر من المحاضرات الطويلة، وأن العمل مع زملائك يعلّمك الصبر والتواصل.';
  const nodes = Array.from({ length: 10 }, (_, i) => i === 9
    ? exactLength('The last node is exactly four hundred characters long, to test the limit.', 400)
    : `Node ${i + 1} of 10: one lesson from my capstone project.`);
  d.posts.push(
    { id: postId('gp_ten_nodes'), authorUserId: userId('u_gen_full'), postedById: userId('u_gen_full'), format: 'pronode', topic: 'design', studentWork: true, createdAt: hoursAgo(12) },
    { id: postId('gp_ar_long'), authorUserId: userId('u_gen_ar1'), postedById: userId('u_gen_ar1'), format: 'long', title: 'ما تعلمته في سنتي الأولى',
      body: exactLength(arabic, 3000), topic: 'education', createdAt: hoursAgo(30) },
    { id: postId('gp_max_long'), authorUserId: userId('u_gen_maxlen'), postedById: userId('u_gen_maxlen'), format: 'long', title: 'The longest allowed post',
      body: exactLength('A long post at the maximum length of twenty-five thousand characters.', 25000), createdAt: hoursAgo(50) },
    { id: postId('gp_connections_only'), authorUserId: userId('u_gen_hub'), postedById: userId('u_gen_hub'), format: 'pronode', visibility: 'connections', createdAt: hoursAgo(6) },
    { id: postId('gp_hidden'), authorUserId: userId('u_gen_en2'), postedById: userId('u_gen_en2'), format: 'pronode', hiddenAt: hoursAgo(1), createdAt: hoursAgo(4) },
    { id: postId('gp_deleted'), authorUserId: userId('u_gen_mixed'), postedById: userId('u_gen_mixed'), format: 'pronode', deletedAt: hoursAgo(2), createdAt: hoursAgo(20) },
    { id: postId('gp_video_max'), authorCompanyId: companyId('co_wadi'), postedById: userId('u_muna'), format: 'video', videoSeconds: 90,
      caption: 'Meet our graduate trainees', jobId: jobId('gj_closed'), createdAt: hoursAgo(80) },
  );
  const add = (post: string, texts: string[]) => texts.forEach((text, position) => d.postNodes.push({ id: seedId('postNode', `${post}:${position}`), postId: postId(post), position, text }));
  add('gp_ten_nodes', nodes);
  add('gp_connections_only', ['Only my connections can see this post.']);
  add('gp_hidden', ['Buy followers cheap, message me! (hidden after reports)']);
  add('gp_deleted', ['هذا المنشور محذوف · This post was deleted.']);
}

function keyOf(d: SeedData, id: string): string {
  return d.keyById.get(id) ?? id;
}

export function addSynthetic(d: SeedData): void {
  companies(d);
  edgeCases(d);
  fillers(d);
  network(d);
  jobsAndApplications(d);
  posts(d);
  demoBackup(d); // last, so the rows above (and their phone numbers) don't change
}

/** Backup student for the demo (DEMO.backup): like Khalsa, but has applied to nothing. */
function demoBackup(d: SeedData): void {
  person(d, 'u_gen_backup', 'university_student',
    { username: 'shatha.balushi', firstName: 'Shatha', lastName: 'Al Balushi', nameAlt: 'شذى البلوشية', createdAt: hoursAgo(DAY * 150).toISOString() },
    { headline: 'Computer Science student at SQU', specialisation: 'Front-end development', university: 'Sultan Qaboos University', gradYear: 2027, major: 'Computer Science' },
    ['react', 'js', 'html', 'figma']);
}
