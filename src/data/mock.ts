// Mock seed data so every screen can be clicked through before the backend exists.
// Replace with real API calls (see docs/API_CONTRACT.md). Content (names, posts) is user data,
// not UI text, so it is allowed to live outside the language files.
import type {
  AdminSettings, Application, Bloom, Chat, Comment, Company, Connection, Course, Docv, EventItem,
  Invitation, Job, Notif, OpportunityInvite, Post, Report, Session, User,
} from '@/types';

const H = 3600_000;
export const now = () => Date.now();
export const ago = (hours: number) => new Date(now() - hours * H).toISOString();
export const ahead = (hours: number) => new Date(now() + hours * H).toISOString();
const days = (d: number) => d * 24;
/** ISO time `d` days from today at hh:mm Muscat time (UTC+4, no daylight saving). */
export const dayAt = (d: number, hh: number, mm = 0) => { const x = new Date(); x.setUTCDate(x.getUTCDate() + d); x.setUTCHours(hh - 4, mm, 0, 0); return x.toISOString(); };

export const ME_STUDENT = 'u_khalsa';
export const ME_RECRUITER = 'u_noor';

const u = (p: Partial<User> & Pick<User, 'id' | 'firstName' | 'lastName' | 'username' | 'headline'>): User => ({
  specialisation: '', status: 'open', city: 'Muscat', field: 'computing', whoYouAre: 'university_student',
  verifiedStudent: false, createdAt: ago(days(200)), followers: 120, following: 80, connections: 60,
  skills: [], availability: { hoursPerWeek: 20, days: ['sun', 'mon', 'tue', 'wed', 'thu'], from: '2027-01' },
  hue: 190, ...p,
});

const v = (skillId: string, n: number, extra: string[] = []): { skillId: string; vouchedBy: string[] } => ({
  skillId, vouchedBy: [...extra, ...Array.from({ length: Math.max(0, n - extra.length) }, (_, i) => `anon_${skillId}_${i}`)],
});

export const users: User[] = [
  u({ id: 'u_khalsa', firstName: 'Khalsa', lastName: 'Said', nameAlt: 'خالصة سعيد', username: 'khalsa.said',
    headline: 'UI/UX & Computer Science student at SQU', signature: 'Designing for real people.',
    specialisation: 'UI/UX & Computer Science', university: 'Sultan Qaboos University', gradYear: 2027,
    major: 'Computer Science', field: 'design', verifiedStudent: true, followers: 1200, following: 310, hue: 172,
    skills: [v('python', 12, ['u_ahmed_said']), v('figma', 9, ['u_aisha']), v('sql', 4), v('user_research', 5),
      v('content', 3), v('canva', 4), v('prototyping', 0)] }),
  u({ id: 'u_ahmed_b', firstName: 'Ahmed', lastName: 'Al Balushi', nameAlt: 'أحمد البلوشي', username: 'ahmed.codes',
    headline: 'Computer Science student at SQU', university: 'Sultan Qaboos University', gradYear: 2026,
    verifiedStudent: true, hue: 210, skills: [v('react', 8), v('js', 11), v('node', 5)] }),
  u({ id: 'u_aisha', firstName: 'Dr. Aisha', lastName: 'Al Hinai', nameAlt: 'د. عائشة الهنائية', username: 'aisha.hinai',
    headline: 'Associate Professor · Data Science · SQU', university: 'Sultan Qaboos University', isProfessor: true,
    whoYouAre: 'employee', status: 'not_looking', verifiedStudent: false, hue: 330, followers: 3400,
    skills: [v('ml', 30), v('python', 41), v('data_analysis', 25)] }),
  u({ id: 'u_mariam', firstName: 'Mariam', lastName: 'Al Siyabi', nameAlt: 'مريم السيابية', username: 'mariam.ux',
    headline: 'UX Designer at Bayan Mobile', signature: 'Designing for real people.', specialisation: 'UX Design',
    whoYouAre: 'employee', field: 'design', status: 'not_looking', hue: 20, followers: 1200, following: 310,
    skills: [v('figma', 22), v('user_research', 15), v('prototyping', 9)] }),
  u({ id: 'u_ahmed_said', firstName: 'Dr. Ahmed', lastName: 'Al-Said', nameAlt: 'د. أحمد السعيدي', username: 'dr.said',
    headline: 'Professor · Computer Engineering · SQU', isProfessor: true, whoYouAre: 'employee', status: 'not_looking',
    university: 'Sultan Qaboos University', hue: 45, skills: [v('java', 20), v('python', 18)] }),
  u({ id: 'u_fatma', firstName: 'Fatma', lastName: 'Al Zadjali', nameAlt: 'فاطمة الزدجالية', username: 'fatma.z',
    headline: 'CS student · SQU', university: 'Sultan Qaboos University', gradYear: 2027, verifiedStudent: true,
    hue: 300, skills: [v('react', 6), v('ts', 4), v('figma', 3)] }),
  u({ id: 'u_yusuf', firstName: 'Yusuf', lastName: 'Al Mandhari', nameAlt: 'يوسف المنذري', username: 'yusuf.pm',
    headline: 'Product Manager · Mentor', whoYouAre: 'employee', status: 'not_looking', hue: 100,
    skills: [v('pm', 19)] }),
  u({ id: 'u_rashid', firstName: 'Rashid', lastName: 'Al Balushi', nameAlt: 'راشد البلوشي', username: 'rashid.b',
    headline: 'Project Manager', whoYouAre: 'employee', hue: 260, skills: [v('pm', 7)] }),
  u({ id: 'u_salim', firstName: 'Salim', lastName: 'Al Wahaibi', nameAlt: 'سالم الوهيبي', username: 'salim.w',
    headline: 'Mechanical Engineering student · SQU', university: 'Sultan Qaboos University', verifiedStudent: true,
    field: 'engineering', hue: 30, skills: [v('autocad', 6), v('react', 2), v('ts', 1)] }),
  u({ id: 'u_hassan', firstName: 'Hassan', lastName: 'Al Araimi', nameAlt: 'حسن العريمي', username: 'hassan.a',
    headline: 'Product Designer · Freelance', whoYouAre: 'job_seeker', field: 'design', hue: 140,
    skills: [v('figma', 4), v('html', 3), v('css', 3)] }),
  u({ id: 'u_rawahi', firstName: 'Ahmed', lastName: 'Al Rawahi', nameAlt: 'أحمد الرواحي', username: 'a.rawahi',
    headline: 'Civil Engineering student · SQU', university: 'Sultan Qaboos University', verifiedStudent: true,
    field: 'engineering', hue: 60, skills: [v('autocad', 3), v('html', 1)] }),
  u({ id: 'u_noor', firstName: 'Noor', lastName: 'Al Kindi', nameAlt: 'نور الكندية', username: 'noor.kindi',
    headline: 'Talent Lead at Northstar Digital', whoYouAre: 'employee', status: 'hiring', companyId: 'co_northstar',
    teamRole: 'owner', field: 'marketing', hue: 350, skills: [v('marketing', 8), v('communication', 10)] }),
  u({ id: 'u_khalid', firstName: 'Khalid', lastName: 'Al Balushi', nameAlt: 'خالد البلوشي', username: 'khalid.b',
    headline: 'Recruiter at Northstar Digital', whoYouAre: 'employee', companyId: 'co_northstar', teamRole: 'recruiter',
    status: 'hiring', hue: 220 }),
  u({ id: 'u_reem', firstName: 'Reem', lastName: 'Al Habsi', nameAlt: 'ريم الحبسية', username: 'reem.h',
    headline: 'Marketing at Northstar Digital', whoYouAre: 'employee', companyId: 'co_northstar', teamRole: 'marketing',
    hue: 280 }),
  u({ id: 'u_muna', firstName: 'Muna', lastName: 'Al Shukaili', nameAlt: 'منى الشكيلية', username: 'muna.hr',
    headline: 'Recruiter · Wadi Bank', whoYouAre: 'employee', companyId: 'co_wadi', teamRole: 'recruiter',
    status: 'hiring', hue: 10 }),
  u({ id: 'u_may', firstName: 'May', lastName: 'Al Lawati', nameAlt: 'مي اللواتية', username: 'may.lawati',
    headline: 'Talent Acquisition · Bayan Mobile', whoYouAre: 'employee', companyId: 'co_bayan', teamRole: 'recruiter',
    status: 'hiring', hue: 160 }),
  u({ id: 'u_hani', firstName: 'Hani', lastName: 'Al Jabri', nameAlt: 'هاني الجابري', username: 'hani.j',
    headline: 'Software Engineer · Raha Gas', whoYouAre: 'employee', university: 'Sultan Qaboos University',
    hue: 200, skills: [v('react', 9), v('ts', 7), v('node', 6)] }),
  u({ id: 'u_zaid', firstName: 'Zaid', lastName: 'Al Busaidi', nameAlt: 'زيد البوسعيدي', username: 'zaid.data',
    headline: 'Data Scientist · Delta Petroleum', whoYouAre: 'employee', hue: 120, skills: [v('python', 14), v('ml', 9)] }),
  u({ id: 'u_laila', firstName: 'Laila', lastName: 'Al Harthy', nameAlt: 'ليلى الحارثية', username: 'laila.h',
    headline: 'Design Lead · Mentor', whoYouAre: 'employee', status: 'not_looking', field: 'design', hue: 240,
    skills: [v('figma', 30), v('user_research', 21)] }),
  u({ id: 'u_huda', firstName: 'Huda', lastName: 'Al Mamari', nameAlt: 'هدى المعمرية', username: 'huda.m',
    headline: 'Fresh graduate · Finance · GUtech', university: 'GUtech', whoYouAre: 'fresh_graduate', field: 'finance',
    verifiedStudent: true, hue: 15, createdAt: ago(days(3)), skills: [v('excel', 2), v('finance', 1)] }),
  // Two accounts the student has blocked (PR-13)
  u({ id: 'u_blk1', firstName: 'Unknown', lastName: 'Recruiter', username: 'unknown.recruiter', headline: 'Recruiter', whoYouAre: 'employee', hideFromSearch: true, hue: 0, skills: [] }),
  u({ id: 'u_blk2', firstName: 'spam.jobs.om', lastName: '', username: 'spam.jobs.om', headline: '', whoYouAre: 'job_seeker', hideFromSearch: true, hue: 0, skills: [] }),
];

export const skillsList: AdminSettings['skills'] = [
  ['python', 'Python', 'بايثون'], ['figma', 'Figma', 'فيجما'], ['sql', 'SQL', 'SQL'],
  ['user_research', 'User research', 'أبحاث المستخدمين'], ['content', 'Content creation', 'صناعة المحتوى'],
  ['canva', 'Canva', 'كانفا'], ['ga', 'Google Analytics', 'تحليلات جوجل'], ['react', 'React', 'React'],
  ['ts', 'TypeScript', 'TypeScript'], ['excel', 'Excel', 'إكسل'], ['data_analysis', 'Data analysis', 'تحليل البيانات'],
  ['public_speaking', 'Public speaking', 'الخطابة'], ['pm', 'Project management', 'إدارة المشاريع'],
  ['java', 'Java', 'جافا'], ['prototyping', 'Prototyping', 'النماذج الأولية'], ['html', 'HTML', 'HTML'],
  ['css', 'CSS', 'CSS'], ['js', 'JavaScript', 'جافاسكربت'], ['node', 'Node.js', 'Node.js'],
  ['ml', 'Machine learning', 'تعلّم الآلة'], ['copywriting', 'Arabic copywriting', 'كتابة المحتوى العربي'],
  ['photography', 'Photography', 'التصوير'], ['autocad', 'AutoCAD', 'أوتوكاد'], ['hse', 'HSE', 'الصحة والسلامة والبيئة'],
  ['marketing', 'Digital marketing', 'التسويق الرقمي'], ['finance', 'Financial analysis', 'التحليل المالي'],
  ['communication', 'Communication', 'التواصل'],
].map(([id, name, nameAr]) => ({ id, name, nameAr }));

export const companies: Company[] = [
  { id: 'co_sila', name: 'Sila Telecom', initials: 'SI', tagline: 'Connecting every wilayat', industry: 'Telecom', size: '1,000+',
    city: 'Muscat', followers: 52000, status: 'approved', about: 'Oman’s first and leading integrated telecom provider.',
    products: [], employees: [], hue: 200, workEmailDomain: 'omantel.om' },
  { id: 'co_bayan', name: 'Bayan Mobile', initials: 'BM', tagline: 'Apps people love to use', industry: 'Telecom',
    size: '1,000+', city: 'Muscat', followers: 48000, status: 'approved', about: 'Mobile, fixed and digital services across Oman.',
    products: [], employees: ['u_mariam', 'u_may'], hue: 0, workEmailDomain: 'ooredoo.om' },
  { id: 'co_wadi', name: 'Wadi Bank', initials: 'WA', tagline: 'Banking that grows with you', industry: 'Banking', size: '1,000+',
    city: 'Muscat', followers: 61000, status: 'approved', about: 'The leading financial services provider in Oman.',
    products: [], employees: ['u_muna'], hue: 210, workEmailDomain: 'bankmuscat.com' },
  { id: 'co_qasr', name: 'Qasr Energy', initials: 'QE', tagline: 'Energy for a better tomorrow', industry: 'Energy', size: '1,000+',
    city: 'Muscat', followers: 39000, status: 'approved', about: 'Oman’s integrated energy company.', products: [],
    employees: [], hue: 30, workEmailDomain: 'oq.com' },
  { id: 'co_delta', name: 'Delta Petroleum', initials: 'DP', tagline: 'Powering progress', industry: 'Energy', size: '1,000+',
    city: 'Muscat', followers: 27000, status: 'approved', about: 'Fuels, lubricants and energy solutions.', products: [],
    employees: ['u_zaid'], hue: 50, workEmailDomain: 'shell.com' },
  { id: 'co_raha', name: 'Raha Gas', initials: 'RG', tagline: 'Energy that lasts', industry: 'Energy', size: '501–1,000',
    city: 'Sur', followers: 21000, status: 'approved', about: 'Liquefied natural gas producer.', products: [],
    employees: ['u_hani'], hue: 180, workEmailDomain: 'omanlng.co.om' },
  { id: 'co_falaj', name: 'Falaj Energy', initials: 'FE', tagline: 'Energy rooted in Oman', industry: 'Energy', size: '1,000+',
    city: 'Muscat', followers: 44000, status: 'approved', about: 'Oman’s largest oil and gas producer.', products: [],
    employees: [], hue: 100, workEmailDomain: 'pdo.co.om' },
  { id: 'co_northstar', name: 'Northstar Digital', initials: 'ND', tagline: 'Digital products that move Oman forward',
    industry: 'Technology', size: '51–200', city: 'Muscat', website: 'northstar.om', followers: 3400, status: 'approved',
    crNumber: '1284937', workEmailDomain: 'northstar.om',
    about: 'We design and build digital products for Omani banks, ministries and start-ups — from first sketch to launch.',
    products: [
      { id: 'pr1', name: 'Ruwad HR', desc: 'Hiring platform for SMEs' },
      { id: 'pr2', name: 'Wasl Pay', desc: 'Payments API' },
      { id: 'pr3', name: 'Design sprint', desc: 'Service · 2 weeks' },
    ],
    employees: ['u_noor', 'u_khalid', 'u_reem', 'u_hani'], hue: 225,
    reviews: [
      { id: 'r1', text: 'Fast, professional delivery.', stars: 5 },
      { id: 'r2', text: 'Great team to work with.', stars: 5 },
    ] },
  { id: 'co_alnoor', name: 'Al Noor Trading LLC', initials: 'AN', tagline: 'Wholesale & logistics', industry: 'Trading',
    size: '11–50', city: 'Sohar', followers: 0, status: 'pending', crNumber: '1093321', about: '', products: [],
    employees: [], hue: 80 },
  { id: 'co_mcs', name: 'Muscat Cloud Solutions', initials: 'MC', tagline: 'Cloud for Omani SMEs', industry: 'Technology',
    size: '11–50', city: 'Muscat', followers: 0, status: 'pending', crNumber: '1311245', about: '', products: [],
    employees: [], hue: 260 },
];

const job = (p: Partial<Job> & Pick<Job, 'id' | 'companyId' | 'title' | 'type' | 'skills' | 'recruiterId'>): Job => ({
  city: 'Muscat', remote: false, hoursPerWeek: 40, startDate: '2027-01', durationMonths: undefined,
  description: '', field: 'computing', screening: [], postedAt: ago(48), endsAt: ahead(days(40)), applicants: 0,
  status: 'open', ...p,
});

export const jobs: Job[] = [
  job({ id: 'j_sila_smi', companyId: 'co_sila', recruiterId: 'u_may', title: 'Social Media Intern',
    type: 'internship', payMin: 150, payMax: 250, hoursPerWeek: 20, durationMonths: 6, field: 'design',
    skills: ['content', 'canva', 'ga'], applicants: 48, saved: true,
    description: 'Plan and publish content for Sila Telecom’s youth channels, track results and suggest improvements every week.',
    screening: [{ id: 'q1', text: 'Why do you want this internship?', required: false }] }),
  job({ id: 'j_bayan_web', companyId: 'co_bayan', recruiterId: 'u_may', title: 'Web Engineering Intern',
    type: 'internship', hybrid: true, payMin: 250, payMax: 250, hoursPerWeek: 25, durationMonths: 3,
    skills: ['html', 'css', 'js', 'react'], applicants: 112,
    description: 'Build features for Bayan Mobile’s self-care web app with a senior engineer as your mentor.' }),
  job({ id: 'j_wadi_data', companyId: 'co_wadi', recruiterId: 'u_muna', title: 'Data Analyst Trainee', type: 'full_time',
    payMin: 400, payMax: 500, skills: ['sql', 'excel', 'data_analysis', 'python'], applicants: 230,
    description: 'Join the analytics team to build dashboards and reports used by branch managers across Oman.' }),
  job({ id: 'j_qasr_hse', companyId: 'co_qasr', recruiterId: 'u_may', title: 'HSE Graduate Program', type: 'full_time',
    city: 'Sohar', payMin: 700, payMax: 900, field: 'engineering', skills: ['hse', 'communication'], applicants: 310,
    description: 'A two-year rotation through HSE teams at Qasr Energy sites.' }),
  job({ id: 'j_delta_summer', companyId: 'co_delta', recruiterId: 'u_zaid', title: 'Summer Intern', type: 'internship',
    payMin: 200, payMax: 200, hoursPerWeek: 30, durationMonths: 2, skills: ['data_analysis', 'excel'], applicants: 520,
    description: 'Eight weeks in one of Delta Petroleum’s business teams.' }),
  job({ id: 'j_bayan_ux', companyId: 'co_bayan', recruiterId: 'u_may', title: 'Junior UX Designer', type: 'full_time',
    payMin: 600, payMax: 750, field: 'design', skills: ['figma', 'user_research', 'prototyping'], applicants: 64,
    description: 'Design flows for Bayan Mobile’s app with the product team; run usability tests every sprint.' }),
  job({ id: 'j_ns_fe', companyId: 'co_northstar', recruiterId: 'u_noor', title: 'Junior Front-end Developer',
    type: 'full_time', payMin: 600, payMax: 800, skills: ['react', 'ts', 'html', 'css'], applicants: 7,
    referredBy: 'u_ahmed_b', postedAt: ago(days(5)),
    description: 'Ship React + TypeScript features for our banking and government clients. Weekly demos, real users.',
    requirements: '• 1 year of React (projects count)\n• Basic TypeScript\n• Good English; Arabic is a plus',
    screening: [
      { id: 'q1', text: 'Why Northstar?', required: true },
      { id: 'q2', text: 'Share a link to something you built.', required: false },
    ] }),
  job({ id: 'j_ns_ux', companyId: 'co_northstar', recruiterId: 'u_noor', title: 'UX Intern', type: 'internship',
    hybrid: true, payMin: 200, payMax: 300, hoursPerWeek: 20, durationMonths: 4, field: 'design',
    skills: ['figma', 'user_research'], applicants: 2, description: 'Help our designers research and prototype.' }),
  job({ id: 'j_falaj_photo', companyId: 'co_falaj', recruiterId: 'u_may', title: 'Event photographer (volunteer)',
    type: 'gig', unpaid: true, hoursPerWeek: 8, durationMonths: 1, field: 'design', skills: ['photography'],
    applicants: 19, description: 'Cover Falaj Energy’s community day. Certificate of participation provided.' }),
  job({ id: 'j_raha_copy', companyId: 'co_raha', recruiterId: 'u_hani', title: 'Freelance Arabic copywriter',
    type: 'freelance', remote: true, payMin: 300, payMax: 450, hoursPerWeek: 10, durationMonths: 3, field: 'marketing',
    skills: ['copywriting', 'content'], applicants: 41, description: 'Write Arabic copy for internal campaigns.' }),
];

const app = (id: string, jobId: string, status: Application['status'], updatedHours: number, extra: Partial<Application> = {}): Application => ({
  id, jobId, userId: ME_STUDENT, status, createdAt: ago(updatedHours + 72), updatedAt: ago(updatedHours),
  answers: {}, withPitch: true, includePhone: false, ...extra,
});

export const applications: Application[] = [
  app('a1', 'j_bayan_web', 'interview', 20, { interviewAt: dayAt(2, 10) }),
  app('a2', 'j_wadi_data', 'shortlisted', 30),
  app('a3', 'j_qasr_hse', 'accepted', 50),
  app('a4', 'j_delta_summer', 'not_selected', 100),
  app('a5', 'j_bayan_ux', 'in_review', 10),
  app('a6', 'j_raha_copy', 'applied', days(31)),
  app('a7', 'j_falaj_photo', 'withdrawn', days(4)),
  // Applicants to Northstar's Junior Front-end Developer (recruiter side)
  app('r1', 'j_ns_fe', 'applied', 2, { userId: 'u_fatma', isNew: true, answers: { q1: 'I want to build products for Omani users and learn from a team that ships every week.', q2: 'github.com/fatma-z' } }),
  app('r2', 'j_ns_fe', 'shortlisted', 26, { userId: 'u_salim', answers: { q1: 'Your banking work is exactly what I want to learn.' } }),
  app('r3', 'j_ns_fe', 'interview', 40, { userId: 'u_hani', answers: { q1: 'I already build React apps at Raha Gas and want a product team.' } }),
  app('r4', 'j_ns_fe', 'in_review', 12, { userId: 'u_hassan', answers: { q1: 'I love your design-first approach.' } }),
  app('r5', 'j_ns_fe', 'applied', 5, { userId: 'u_ahmed_b', isNew: true, answers: { q1: 'Smart Student Hub taught me how much I enjoy front-end.' } }),
  app('r6', 'j_ns_fe', 'not_selected', 70, { userId: 'u_rawahi', answers: { q1: 'I want to switch to software.' } }),
  app('r7', 'j_ns_fe', 'accepted', 90, { userId: 'u_zaid', answers: { q1: 'Front-end for data products.' } }),
  app('r8', 'j_ns_ux', 'applied', 8, { userId: 'u_hassan', isNew: true }),
  app('r9', 'j_ns_ux', 'in_review', 30, { userId: 'u_khalsa' }),
];

export const courses: Course[] = [
  { id: 'c_ga', title: 'Google Analytics Basics', provider: 'ProNet Learning · by Google partners', minutes: 45,
    level: 'beginner', free: true, rating: 4.8, ratings: 1200, skillId: 'ga', featured: true,
    lessons: [{ title: 'Why analytics matters', minutes: 8 }, { title: 'Setting up a property', minutes: 12 },
      { title: 'Reading reports', minutes: 15 }, { title: 'Quiz + certificate', minutes: 10 }] },
  { id: 'c_sql', title: 'Advanced SQL for Data Analysis', provider: 'ProNet Learning', minutes: 120, level: 'intermediate',
    free: true, rating: 4.7, ratings: 860, skillId: 'sql', completed: true,
    lessons: [{ title: 'Window functions', minutes: 30 }, { title: 'CTEs', minutes: 30 }, { title: 'Performance', minutes: 40 }, { title: 'Quiz + certificate', minutes: 20 }] },
  { id: 'c_react', title: 'React Fundamentals', provider: 'ProNet Learning', minutes: 90, level: 'beginner', free: true,
    rating: 4.9, ratings: 2100, skillId: 'react',
    lessons: [{ title: 'Components', minutes: 20 }, { title: 'State', minutes: 25 }, { title: 'Effects', minutes: 25 }, { title: 'Quiz + certificate', minutes: 20 }] },
  { id: 'c_ts', title: 'TypeScript Essentials', provider: 'ProNet Learning', minutes: 60, level: 'beginner', free: true,
    rating: 4.6, ratings: 640, skillId: 'ts',
    lessons: [{ title: 'Types', minutes: 15 }, { title: 'Interfaces', minutes: 15 }, { title: 'Generics', minutes: 20 }, { title: 'Quiz + certificate', minutes: 10 }] },
  { id: 'c_canva', title: 'Canva for Social Media', provider: 'ProNet Learning', minutes: 30, level: 'beginner',
    free: true, rating: 4.5, ratings: 410, skillId: 'canva',
    lessons: [{ title: 'Brand kits', minutes: 10 }, { title: 'Templates', minutes: 10 }, { title: 'Quiz + certificate', minutes: 10 }] },
];

export const events: EventItem[] = [
  { id: 'e_fair', title: 'Career Fair Muscat 2026', host: 'Oman Career Hub', kind: 'career_fair',
    startsAt: dayAt(1, 9), endsAt: dayAt(1, 15), venue: 'Oman Convention & Exhibition Centre',
    streamUrl: 'https://youtube.com/live/example', going: 840,
    connectionsGoing: ['u_salim', 'u_hassan', 'u_rawahi', 'u_ahmed_b', 'u_fatma'],
    agenda: [{ time: '09:00', title: 'Opening panel' }, { time: '10:30', title: 'Company booths open' }, { time: '13:00', title: 'CV clinic' }],
    featured: true },
  { id: 'e_ai', title: 'Tech Talk: AI in Oman', host: 'SQU Innovation Hub', kind: 'talk', startsAt: ago(0.5),
    endsAt: ahead(1), venue: 'Online', streamUrl: 'https://zoom.us/j/example', going: 1200, connectionsGoing: ['u_aisha'],
    agenda: [{ time: '18:00', title: 'Keynote' }, { time: '18:40', title: 'Q&A' }], live: true, viewers: 1200 },
  { id: 'e_open', title: 'SQU Engineering Open Day', host: 'SQU College of Engineering', kind: 'open_day',
    startsAt: ago(1), endsAt: ahead(3), venue: 'SQU', streamUrl: 'https://youtube.com/live/example2', going: 340,
    connectionsGoing: [], agenda: [{ time: '10:00', title: 'Project showcase' }], live: true, viewers: 340 },
];

export const posts: Post[] = [
  { id: 'p_ahmed', authorId: 'u_ahmed_b', authorKind: 'user', format: 'pronode', createdAt: ago(2), likes: 142,
    comments: 12, reposts: 4, university: 'Sultan Qaboos University', studentWork: true, topic: 'tech', visibility: 'anyone',
    nodes: [
      { text: 'Just launched my final-year project: Smart Student Hub — one place for clubs, events and opportunities at SQU. What I learned building it in 5 months 👇', media: 'image', mediaCount: 4 },
      { text: 'Talk to students before you write code. Our first idea (a chat app) died after 12 interviews. What they wanted was ONE calendar for everything.' },
      { text: 'Ship small, ship often. We released every Thursday, even when it was tiny. 300 students were using it before the final demo.', media: 'image', mediaCount: 1 },
      { text: 'Thank you Dr. @aisha.hinai for pushing us to measure everything. Repo + demo in my DOCV. #StudentWork #SQU' },
    ] },
  { id: 'p_mariam', authorId: 'u_mariam', authorKind: 'user', format: 'long', createdAt: ago(26), likes: 389,
    comments: 41, reposts: 22, topic: 'design', hasCover: true, readMinutes: 3, visibility: 'anyone',
    title: '3 lessons from my first year as a UX designer',
    body: 'A year ago I joined Bayan Mobile as a junior designer. Here is what I wish someone had told me on day one.\n\n## 1. Talk to users first\nEvery assumption I made in my first month was wrong. Five short calls with real customers saved weeks of redesign.\n\n## 2. Write before you draw\nA one-paragraph problem statement made every design review faster. If you can’t write it, you can’t design it.\n\n## 3. Show work early\nMy best feedback came from rough sketches, not polished screens. People are more honest when it still looks unfinished.\n\nWhat would you add? I’d love to hear from other designers in Oman.' },
  { id: 'p_northstar_video', authorId: 'co_northstar', authorKind: 'company', format: 'video', createdAt: ago(5),
    likes: 96, comments: 8, reposts: 3, videoSeconds: 42, caption: 'A day with our product team in Muscat 👋',
    jobId: 'j_ns_fe', topic: 'tech', visibility: 'anyone' },
  { id: 'p_fatma', authorId: 'u_fatma', authorKind: 'user', format: 'pronode', createdAt: ago(7), likes: 210,
    comments: 33, reposts: 6, university: 'Sultan Qaboos University', topic: 'design', visibility: 'anyone',
    nodes: [{ text: 'الحمد لله حصلت اليوم على شهادة Google UX Design 🎉 شكراً لكل من شجعني. أنصح كل طالب يبدأ بها قبل التدريب الصيفي. #تصميم' }] },
  { id: 'p_aisha', authorId: 'u_aisha', authorKind: 'user', format: 'pronode', createdAt: ago(9), likes: 520,
    comments: 64, reposts: 51, topic: 'tech', visibility: 'anyone', university: 'Sultan Qaboos University',
    nodes: [
      { text: 'Students keep asking me which data skill to learn first. My honest answer: SQL. Every company in Oman that has data has a database.' },
      { text: 'Then Python for cleaning, then one visual tool. Projects beat certificates — put them on your DOCV.' },
    ] },
  { id: 'p_khalsa', authorId: 'u_khalsa', authorKind: 'user', format: 'pronode', createdAt: ago(20), likes: 87,
    comments: 9, reposts: 2, studentWork: true, topic: 'design', visibility: 'anyone', university: 'Sultan Qaboos University',
    editedAt: ago(19),
    nodes: [
      { text: 'Finished my UX internship at Bayan Mobile! 3 lessons on designing for real users: 1) Talk to users before you draw a single screen…' },
      { text: '2) Test with people who are NOT designers. 3) Accessibility is not extra work — it is the work.' },
    ] },
  { id: 'p_hani', authorId: 'u_hani', authorKind: 'user', format: 'pronode', createdAt: ago(30), likes: 64, comments: 5,
    reposts: 1, topic: 'tech', visibility: 'anyone',
    nodes: [{ text: 'Raha Gas is opening 3 graduate roles in software next month. Polish your DOCV and add a pitch video — recruiters really watch them. #Jobs' }] },
  { id: 'p_salim', authorId: 'u_salim', authorKind: 'user', format: 'pronode', createdAt: ago(40), likes: 33, comments: 4,
    reposts: 0, studentWork: true, topic: 'engineering', visibility: 'anyone', university: 'Sultan Qaboos University',
    nodes: [{ text: 'Our team’s solar-powered water cooler prototype is ready for the Oman Vision 2040 hackathon. Build log in my Blooms ☀️', media: 'video', mediaCount: 1 }] },
  { id: 'p_zaid', authorId: 'u_zaid', authorKind: 'user', format: 'long', createdAt: ago(55), likes: 140, comments: 12,
    reposts: 9, topic: 'business', readMinutes: 5, visibility: 'anyone', hasCover: false,
    title: 'How we used data to cut fuel delivery delays by 18%',
    body: 'Short version: we stopped guessing.\n\n## The problem\nDeliveries to the interior were late one day in five.\n\n## What we changed\nWe joined GPS data with weather and traffic, then moved departure times.\n\n## Result\nDelays dropped 18% in one quarter.' },
  { id: 'p_northstar_hiring', authorId: 'co_northstar', authorKind: 'company', format: 'pronode', createdAt: ago(60),
    likes: 75, comments: 6, reposts: 12, topic: 'tech', visibility: 'anyone',
    nodes: [{ text: 'We’re hiring a Junior Front-end Developer in Muscat. React + TypeScript, real clients, weekly demos. Apply with your DOCV in one tap. #Jobs' }] },
];

export const comments: Comment[] = [
  { id: 'cm1', postId: 'p_ahmed', authorId: 'u_aisha', text: 'Proud of this team. The weekly releases made the difference.', createdAt: ago(1.5), likes: 34 },
  { id: 'cm2', postId: 'p_ahmed', authorId: 'u_ahmed_b', text: 'Thank you Dr. Aisha! 🙏', createdAt: ago(1.2), likes: 6, parentId: 'cm1' },
  { id: 'cm3', postId: 'p_ahmed', authorId: 'u_hani', text: 'How did you handle logins for 300 students? Would love a ProNode on the tech stack.', createdAt: ago(1), likes: 12 },
  { id: 'cm4', postId: 'p_ahmed', authorId: 'u_salim', text: 'congrats!', createdAt: ago(0.5), likes: 1 },
  { id: 'cm5', postId: 'p_mariam', authorId: 'u_laila', text: 'Number 2 is so underrated. Writing is designing.', createdAt: ago(20), likes: 41 },
  { id: 'cm6', postId: 'p_khalsa', authorId: 'u_mariam', text: 'Great lessons Khalsa — #3 especially.', createdAt: ago(18), likes: 5 },
];

export const blooms: Bloom[] = [
  { id: 'b1', authorId: 'u_ahmed_b', authorKind: 'user', type: 'build', createdAt: ago(3), title: 'Day 4 of the Smart Student Hub rewrite — new calendar view is live.', audience: 'everyone', likes: 12, viewers: ['u_salim'], docvLink: 'Smart Student Hub' },
  { id: 'b2', authorId: 'u_aisha', authorKind: 'user', type: 'day', createdAt: ago(6), title: 'Grading day ☕ 64 final-year projects to review.', audience: 'followers', likes: 40, viewers: [], seen: true },
  { id: 'b3', authorId: 'u_aisha', authorKind: 'user', type: 'win', createdAt: ago(4), title: 'Our lab’s paper was accepted at an IEEE conference!', audience: 'everyone', likes: 88, viewers: [] },
  { id: 'b4', authorId: 'u_aisha', authorKind: 'user', type: 'ask', createdAt: ago(2), title: 'Which topic for next week’s guest lecture?', audience: 'everyone', likes: 9, viewers: [],
    poll: { options: [{ label: 'LLMs in Arabic', votes: 71 }, { label: 'Data careers in Oman', votes: 49 }], endsInHours: 20 } },
  { id: 'b5', authorId: 'u_ahmed_said', authorKind: 'user', type: 'build', createdAt: ago(5), title: 'Build log: robotics kit firmware v2 — day 6 in a row.', audience: 'everyone', likes: 17, viewers: [] },
  { id: 'b6', authorId: 'u_ahmed_said', authorKind: 'user', type: 'win', createdAt: ago(1), title: 'Salary tips for fresh grads — private for my connections.', audience: 'connections', viewOnce: true, likes: 0, viewers: [], openedBy: [] },
  { id: 'b7', authorId: 'u_fatma', authorKind: 'user', type: 'win', createdAt: ago(2), title: 'Got my Google UX Design certificate!', audience: 'everyone', likes: 24, viewers: [] },
  { id: 'b8', authorId: 'u_salim', authorKind: 'user', type: 'ask', createdAt: ago(0.7), title: 'Two offers. Which one should I take?', audience: 'connections', likes: 3, viewers: [],
    poll: { options: [{ label: 'Bayan Mobile — UX intern', votes: 79 }, { label: 'Startup — product designer', votes: 49 }], endsInHours: 18 } },
  { id: 'b9', authorId: 'co_northstar', authorKind: 'company', type: 'open_seat', createdAt: ago(3), title: 'Junior Front-end Developer', audience: 'everyone', likes: 31, viewers: [], jobId: 'j_ns_fe' },
  { id: 'b10', authorId: 'u_khalsa', authorKind: 'user', type: 'build', createdAt: ago(8), title: 'Campus Navigator: new indoor map for the library.', audience: 'everyone', likes: 14, viewers: ['u_salim', 'u_ahmed_b', 'u_aisha', 'u_hani'], docvLink: 'Campus Navigator app' },
];

export const connections: Connection[] = [
  { userId: 'u_aisha', relationship: 'professor', circle: 'professor', since: ago(days(300)) },
  { userId: 'u_ahmed_said', relationship: 'professor', circle: 'professor', since: ago(days(250)) },
  { userId: 'u_laila', relationship: 'mentor', circle: 'mentor', since: ago(days(90)) },
  { userId: 'u_salim', relationship: 'classmate', circle: 'classmate', since: ago(days(400)) },
  { userId: 'u_hassan', relationship: 'classmate', circle: 'classmate', since: ago(days(380)) },
  { userId: 'u_rawahi', relationship: 'classmate', circle: 'classmate', since: ago(days(360)) },
  { userId: 'u_ahmed_b', relationship: 'classmate', circle: 'classmate', since: ago(days(500)) },
  { userId: 'u_khalid', relationship: 'colleague', circle: 'colleague', since: ago(days(120)) },
  { userId: 'u_noor', relationship: 'colleague', circle: 'colleague', since: ago(days(110)) },
  { userId: 'u_hani', relationship: 'client', circle: 'client', since: ago(days(60)) },
];

export const invitations: Invitation[] = [
  { id: 'i1', fromId: 'u_fatma', toId: ME_STUDENT, relationship: 'classmate', note: 'We were in the same HCI group project in 2025.', createdAt: ago(3), direction: 'received' },
  { id: 'i2', fromId: 'u_yusuf', toId: ME_STUDENT, relationship: 'mentor', note: 'Happy to mentor you on product management.', createdAt: ago(10), direction: 'received' },
  { id: 'i3', fromId: 'u_rashid', toId: ME_STUDENT, relationship: 'colleague', note: 'Met at the Oman Vision 2040 hackathon.', createdAt: ago(30), direction: 'received' },
  { id: 'i4', fromId: ME_STUDENT, toId: 'u_mariam', relationship: 'other', note: 'Loved your post on UX lessons — would value staying in touch.', createdAt: ago(40), direction: 'sent' },
];

export const chats: Chat[] = [
  { id: 'c_muna', withId: 'u_muna', kind: 'opportunity', unread: 2, messages: [
    { id: 'm1', fromMe: false, kind: 'text', text: 'Hi Khalsa! Thank you for applying to the Data Analyst Trainee role. Are you free for a quick interview?', at: ago(1.2) },
    { id: 'm2', fromMe: true, kind: 'text', text: 'Yes, I’d love to! 😊', at: ago(1.1), read: true },
    { id: 'm3', fromMe: false, kind: 'slots', at: ago(1), slots: { jobTitle: 'Data Analyst Trainee', minutes: 30, slots: [dayAt(2, 10), dayAt(3, 11, 30), dayAt(4, 9)], link: 'https://teams.microsoft.com/l/meetup-join/example' } },
    { id: 'm4', fromMe: false, kind: 'text', text: 'Thanks! Can you share your availability?', at: ago(0.9) },
  ] },
  { id: 'c_aisha', withId: 'u_aisha', kind: 'peer', unread: 0, messages: [
    { id: 'm1', fromMe: true, kind: 'text', text: 'Dr. Aisha, can I send you my research draft?', at: ago(4), read: true },
    { id: 'm2', fromMe: false, kind: 'text', text: 'Sure, send me the draft by Thursday.', at: ago(3.5) },
  ] },
  { id: 'c_salim', withId: 'u_salim', kind: 'peer', unread: 0, messages: [
    { id: 'm1', fromMe: false, kind: 'text', text: 'Are you coming to the hackathon on Saturday?', at: ago(days(3)) },
    { id: 'm2', fromMe: true, kind: 'text', text: 'See you at the hackathon 🔥', at: ago(days(3) - 1), read: true },
  ] },
  { id: 'c_khalid', withId: 'u_khalid', kind: 'peer', unread: 0, messages: [
    { id: 'm1', fromMe: false, kind: 'file', fileName: 'Northstar-internship-brief.pdf', at: ago(days(4)) },
  ] },
  { id: 'c_rec_hani', ownerId: 'u_noor', withId: 'u_hani', kind: 'opportunity', unread: 1, messages: [
    { id: 'm1', fromMe: true, kind: 'text', text: 'Hi Hani, thanks for applying to Junior Front-end Developer. Let’s book your interview.', at: ago(30), read: true },
    { id: 'm2', fromMe: true, kind: 'slots', at: ago(29.5), slots: { jobTitle: 'Junior Front-end Developer', minutes: 30, slots: [dayAt(2, 10), dayAt(2, 13), dayAt(3, 9, 30)], picked: 0, link: 'https://meet.google.com/abc-defg-hij' } },
    { id: 'm3', fromMe: false, kind: 'text', text: 'Booked Sunday 10:00 — see you then!', at: ago(29) },
  ] },
  { id: 'c_noor', withId: 'u_noor', kind: 'peer', unread: 0, messages: [
    { id: 'm1', fromMe: false, kind: 'voice', seconds: 24, at: ago(days(5)) },
  ] },
];

export const oppInvites: OpportunityInvite[] = [
  { id: 'inv_bayan', companyId: 'co_bayan', recruiterId: 'u_may', jobTitle: 'Product Design Intern', pay: 'OMR 250 / month',
    duration: '3 months · hybrid', interview: 'Online · 30 min', respondBy: dayAt(6, 17),
    requirements: ['Figma prototyping basics', 'Build one small feature in a team of 3', 'Weekly demo to the mentor'], state: 'pending' },
  { id: 'inv_qasr', companyId: 'co_qasr', recruiterId: 'u_may', jobTitle: 'Digital Marketing Trainee', pay: 'OMR 400 / month',
    duration: '6 months · on-site', interview: 'Online · 20 min', respondBy: dayAt(9, 17),
    requirements: ['Content creation', 'Canva or similar', 'Arabic + English writing'], state: 'pending' },
];

export const notifs: Notif[] = [
  { id: 'n1', kind: 'opp_invite', tab: 'career', pinned: true, text: 'notif.oppInvite|Bayan Mobile', at: ago(0.05), unread: true, link: '/messages?invite=inv_bayan', actorId: 'co_bayan' },
  { id: 'n2', kind: 'interview', tab: 'career', pinned: true, text: 'notif.slots|Wadi Bank', at: ago(1), unread: true, link: '/chat/c_muna', actorId: 'co_wadi' },
  { id: 'n3', kind: 'status', tab: 'career', text: 'notif.status|Wadi Bank|@status.shortlisted', at: ago(1.1), unread: true, link: '/applications' },
  { id: 'n4', kind: 'course', tab: 'career', text: 'notif.course|Google Analytics Basics', at: ago(2), unread: true, link: '/course/c_ga' },
  { id: 'n5', kind: 'event', tab: 'career', text: 'notif.event|Career Fair Muscat 2026', at: ago(5), unread: false, link: '/event/e_fair' },
  { id: 'n6', kind: 'job_match', tab: 'career', text: 'notif.match|Junior UX Designer|Bayan Mobile', at: ago(9), unread: false, link: '/job/j_bayan_ux' },
  { id: 'n7b', kind: 'docv_views', tab: 'career', text: 'notif.viewedBy|Wadi Bank', at: ago(27), unread: false, link: '/me' },
  { id: 'n7', kind: 'docv_views', tab: 'career', text: 'notif.views|87', at: ago(30), unread: false, link: '/me' },
  { id: 'n8', kind: 'vouch', tab: 'social', text: 'notif.vouch|Dr. Ahmed Al-Said|Python', at: ago(0.2), unread: true, link: '/me', actorId: 'u_ahmed_said' },
  { id: 'n9', kind: 'connection', tab: 'social', text: 'notif.connections|3', at: ago(3), unread: true, link: '/network/invitations' },
  { id: 'n10', kind: 'like', tab: 'social', text: 'notif.like|Ahmed Al Balushi|23', at: ago(4), unread: false, link: '/post/p_khalsa', actorId: 'u_ahmed_b' },
  { id: 'n11', kind: 'comment', tab: 'social', text: 'notif.comment|Mariam Al Siyabi', at: ago(18), unread: false, link: '/post/p_khalsa', actorId: 'u_mariam' },
  { id: 'n12', kind: 'mention', tab: 'social', text: 'notif.mention|Hani Al Jabri', at: ago(27), unread: false, link: '/post/p_ahmed', actorId: 'u_hani' },
  { id: 'n13', kind: 'follower', tab: 'social', text: 'notif.follower|May Al Lawati', at: ago(29), unread: false, link: '/u/may.lawati', actorId: 'u_may' },
  { id: 'n14', kind: 'repost', tab: 'social', text: 'notif.repost|Salim Al Wahaibi', at: ago(31), unread: false, link: '/post/p_khalsa', actorId: 'u_salim' },
];

export const recruiterNotifs: Notif[] = [
  { id: 'rn1', kind: 'new_applicant', tab: 'career', text: 'notif.newApplicants|2|Junior Front-end Developer', at: ago(2), unread: true, link: '/workspace/jobs/j_ns_fe' },
  { id: 'rn2', kind: 'company_decision', tab: 'career', text: 'notif.companyApproved|Northstar Digital', at: ago(days(20)), unread: false, link: '/workspace' },
  { id: 'rn3', kind: 'follower', tab: 'social', text: 'notif.follower|Fatma Al Zadjali', at: ago(6), unread: true, link: '/u/fatma.z', actorId: 'u_fatma' },
];

export const docvs: Docv[] = [
  { userId: 'u_khalsa', hasPhoto: true, hasPitch: true, bannerKind: 'video',
    about: 'Third-year student who loves turning messy problems into simple screens. Building tools that help students find their path.',
    order: ['news', 'about', 'spotlight', 'experience', 'education', 'licenses', 'projects', 'skills', 'courses', 'volunteering', 'honors', 'languages', 'recommendations'],
    sections: {
      news: [{ id: 'n1', title: 'Won Best Innovation Award · Youth Day Exhibition', date: ago(days(7)) }, { id: 'n2', title: 'Started a UX internship at Bayan Mobile', date: ago(days(90)) }],
      spotlight: [{ id: 's1', title: '45-sec DOCV pitch', kind: 'video' }, { id: 's2', title: 'Hub demo video', kind: 'video' }],
      experience: [
        { id: 'x1', title: 'UX Design Intern', org: 'Bayan Mobile', type: 'internship', start: '2026-06', end: '2026-08', location: 'Muscat · On-site', skills: ['figma', 'user_research'] },
        { id: 'x2', title: 'Team Lead', org: 'Smart Student Hub', type: 'part_time', start: '2025-01', current: true, location: 'Muscat' },
      ],
      education: [{ id: 'e1', title: 'Sultan Qaboos University', org: 'BSc Computer Science', start: '2023', end: '2027', detail: 'GPA 3.6' }],
      licenses: [{ id: 'l1', title: 'Google UX Design Certificate', org: 'Google', start: '2025' }],
      projects: [{ id: 'p1', title: 'Smart Student Hub', org: 'Final-year project', start: '2026' }, { id: 'p2', title: 'Campus Navigator app', org: 'Hackathon', start: '2025' }],
      courses: [{ id: 'c1', title: 'Advanced SQL for Data Analysis', org: 'ProNet Learning', start: '2026' }],
      volunteering: [{ id: 'v1', title: 'IT Club — Events team', org: 'SQU', start: '2024', current: true }],
      honors: [{ id: 'h1', title: 'Best Innovation Award', org: 'Youth Day Exhibition', start: '2025' }],
      languages: [{ id: 'lg1', title: 'Arabic', level: 'native' }, { id: 'lg2', title: 'English', level: 'professional' }],
      recommendations: [{ id: 'r1', title: 'u_aisha', text: 'Khalsa consistently delivers thoughtful, user-centred work and helps her classmates do the same.' }],
    } },
  { userId: 'u_mariam', hasPhoto: true, hasPitch: true, bannerKind: 'gif',
    about: 'UX designer at Bayan Mobile. I write about research, accessibility and designing in Arabic.',
    order: ['about', 'experience', 'education', 'skills', 'languages'],
    sections: {
      news: [], spotlight: [], licenses: [], projects: [], courses: [], volunteering: [], honors: [], recommendations: [],
      experience: [{ id: 'x1', title: 'UX Designer', org: 'Bayan Mobile', type: 'full_time', start: '2025-09', current: true, location: 'Muscat' }],
      education: [{ id: 'e1', title: 'Sultan Qaboos University', org: 'BSc Computer Science', start: '2021', end: '2025' }],
      languages: [{ id: 'lg1', title: 'Arabic', level: 'native' }, { id: 'lg2', title: 'English', level: 'professional' }],
    } },
];

export const sessions: Session[] = [
  { id: 's1', device: 'iPhone 15 · ProNet app', city: 'Muscat', lastActive: ago(0), current: true },
  { id: 's2', device: 'MacBook · Chrome', city: 'Muscat', lastActive: ago(2) },
  { id: 's3', device: 'iPad · ProNet app', city: 'Salalah', lastActive: ago(days(3)) },
  { id: 's4', device: 'Android · unknown', city: 'Dubai', lastActive: ago(days(5)), unusual: true },
];

export const reports: Report[] = [
  { id: 'rp1', target: 'job', targetId: 'j_fake', reason: 'scam', reporters: 4, createdAt: ago(1), status: 'open', preview: '“Data entry from home — pay OMR 20 registration fee to start”' },
  { id: 'rp2', target: 'person', targetId: 'u_fake', reason: 'fake', reporters: 3, createdAt: ago(5), status: 'open', preview: '@hr.silatelecom.jobs — claims to be Sila Telecom HR' },
  { id: 'rp3', target: 'comment', targetId: 'cm_x', reason: 'harassment', reporters: 1, createdAt: ago(9), status: 'open', preview: 'A rude reply under a student project post' },
  { id: 'rp4', target: 'bloom', targetId: 'b_x', reason: 'spam', reporters: 2, createdAt: ago(20), status: 'open', preview: 'View-once Bloom promoting a crypto group' },
  { id: 'rp5', target: 'message', targetId: 'm_x', reason: 'other', note: 'Asked me for my bank card photo', reporters: 1, createdAt: ago(30), status: 'open', preview: 'Message in a chat with @quick.jobs' },
];

export const adminSettings: AdminSettings = {
  universityDomains: [
    { domain: 'squ.edu.om', university: 'Sultan Qaboos University' },
    { domain: 'gutech.edu.om', university: 'GUtech' },
    { domain: 'utas.edu.om', university: 'UTAS' },
    { domain: 'du.edu.om', university: 'Dhofar University' },
    { domain: 'unizwa.edu.om', university: 'University of Nizwa' },
  ],
  skills: skillsList,
  suggestedSkills: [{ id: 'ss1', name: 'Power BI', by: 'salim.w' }, { id: 'ss2', name: 'Arabic UX writing', by: 'mariam.ux' }],
  bannedWords: ['registration fee', 'crypto group', 'bit.ly/free-money'],
  weights: { skills: 60, availability: 15, location: 10, field: 10, profile: 5 },
  features: { blooms: true, liveEvents: true, customerReviews: true, payments: false },
  announcement: { text: 'ProNet beta is live at SQU and GUtech 🎉 Tell us what to improve from Settings → Help.', active: true },
};

/** Numbers for the admin dashboard (would come from analytics API). */
export const traction = {
  students: 642, verifiedStudents: 418, jobSeekers: 389, recruiters: 121, verifiedCompanies: 37,
  dau: 1180, wau: 2950, mau: 4210, retention7: 46, retention30: 28, thiqaNotify: 1284,
  weeks: ['W40', 'W41', 'W42', 'W43', 'W44', 'W45', 'W46', 'W47'],
  signups: [40, 95, 160, 210, 260, 300, 340, 390],
  jobsPosted: { internship: [2, 4, 6, 9, 11, 12, 15, 18], part_time: [1, 2, 3, 3, 4, 6, 6, 7], full_time: [0, 1, 2, 4, 5, 6, 8, 9], gig: [0, 0, 1, 2, 2, 3, 4, 4], freelance: [0, 1, 1, 1, 2, 2, 3, 3] },
  applications: [12, 40, 88, 140, 210, 260, 330, 410],
  hires: [0, 0, 1, 2, 4, 6, 9, 12],
  content: { posts: [30, 80, 150, 210, 260, 320, 380, 450], blooms: [0, 20, 60, 110, 150, 190, 240, 300], comments: [40, 120, 260, 400, 520, 640, 760, 900], vouches: [10, 50, 120, 190, 260, 330, 410, 480] },
  social: { connections: [20, 90, 200, 330, 450, 560, 690, 820], messages: [50, 300, 800, 1400, 2000, 2600, 3300, 4100] },
  byUniversity: [
    { university: 'Sultan Qaboos University', signups: 690, active: 512 },
    { university: 'GUtech', signups: 210, active: 160 },
    { university: 'UTAS', signups: 95, active: 51 },
    { university: 'Dhofar University', signups: 22, active: 9 },
    { university: 'University of Nizwa', signups: 14, active: 6 },
  ],
};
