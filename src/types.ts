// ProNet v1 domain types. Names follow "ProNet v1 — Instructions for Developers" (the approved spec).

export type Lang = 'en' | 'ar';

/** Who you are (sign-up question 1). School student is not in v1 (18+ only). */
export type WhoYouAre = 'university_student' | 'fresh_graduate' | 'job_seeker' | 'employee' | 'retired';
export type Goal = 'jobs' | 'connections' | 'courses' | 'happening' | 'share' | 'products';
/** Header status on the DOCV. */
export type WorkStatus = 'open' | 'hiring' | 'not_looking';
/** "Active view profile" — only changes default feed + Opportunities filters, never permissions. */
export type ViewProfile = 'student' | 'job_seeker' | 'employee';
export type Relationship = 'professor' | 'classmate' | 'colleague' | 'mentor' | 'client' | 'other';
export type JobType = 'gig' | 'internship' | 'part_time' | 'full_time' | 'freelance';
/** Application status flow · 6 steps + 2 exits. Same names + colours for student and recruiter. */
export type AppStatus =
  | 'applied' | 'in_review' | 'shortlisted' | 'interview' | 'accepted' | 'hired'
  | 'not_selected' | 'withdrawn';
export type BloomType = 'win' | 'day' | 'ask' | 'build' | 'open_seat';
export type Audience = 'connections' | 'followers' | 'everyone';
export type PostFormat = 'pronode' | 'long' | 'video';
export type TeamRole = 'owner' | 'recruiter' | 'marketing';
export type ReportReason = 'fake' | 'scam' | 'harassment' | 'hate' | 'sexual' | 'spam' | 'other';
export type ReportTarget = 'person' | 'company' | 'post' | 'comment' | 'bloom' | 'message' | 'job';
export type CompanyStatus = 'draft' | 'pending' | 'approved' | 'rejected';
export type Persona = 'student' | 'member' | 'recruiter_pending' | 'recruiter_verified';

export interface Availability { hoursPerWeek: number; days: string[]; from: string /* ISO month */ }

export interface UserSkill { skillId: string; vouchedBy: string[] }

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  /** Alternative spelling (e.g. Arabic script) — used only for search. */
  nameAlt?: string;
  username: string;
  headline: string;          // max 120
  signature?: string;
  specialisation: string;
  status: WorkStatus;
  city: string;
  availability: Availability;
  university?: string;
  gradYear?: number;
  major?: string;
  field: string;
  whoYouAre: WhoYouAre;
  verifiedStudent: boolean;
  companyId?: string;        // acting recruiter for this company
  teamRole?: TeamRole;
  isProfessor?: boolean;
  createdAt: string;
  followers: number;
  following: number;
  connections: number;
  skills: UserSkill[];
  hideFromSearch?: boolean;
  hue: number;               // avatar placeholder tint
}

export interface SectionItem { id: string; [k: string]: string | boolean | string[] | undefined }
export type SectionKey =
  | 'news' | 'about' | 'spotlight' | 'experience' | 'education' | 'licenses' | 'projects'
  | 'skills' | 'courses' | 'volunteering' | 'honors' | 'languages' | 'recommendations';

export interface Docv {
  userId: string;
  about: string;
  sections: Record<Exclude<SectionKey, 'about' | 'skills'>, SectionItem[]>;
  order: SectionKey[];
  hasPhoto: boolean;
  hasPitch: boolean;
  bannerKind: 'image' | 'gif' | 'video';
}

export interface PostPoll { options: { label: string; votes: number }[]; voted?: number }
export interface ProNodeItem { text: string; media?: 'image' | 'video'; mediaCount?: number; doc?: { name: string; mb: number }; poll?: PostPoll }
export interface Post {
  id: string;
  authorId: string;            // user id or company id
  authorKind: 'user' | 'company';
  format: PostFormat;
  nodes?: ProNodeItem[];       // pronode
  title?: string;              // long
  body?: string;               // long
  hasCover?: boolean;
  readMinutes?: number;
  videoSeconds?: number;       // video
  caption?: string;
  jobId?: string;              // attached job (vertical video)
  createdAt: string;
  editedAt?: string;
  likes: number; comments: number; reposts: number;
  liked?: boolean; saved?: boolean; reposted?: boolean;
  topic?: string;
  university?: string;
  studentWork?: boolean;
  hiddenByReports?: boolean;
  visibility: 'anyone' | 'connections';
}

export interface Comment {
  id: string; postId: string; authorId: string; text: string; createdAt: string;
  likes: number; liked?: boolean; parentId?: string;
}

export interface Company {
  id: string; name: string; initials: string; tagline: string; industry: string; size: string;
  city: string; website?: string; followers: number; status: CompanyStatus; crNumber?: string;
  about: string; products: { id: string; name: string; desc: string }[];
  employees: string[]; rejectionReason?: string; decidedAt?: string; hue: number; followed?: boolean;
  workEmailDomain?: string; reviews?: { id: string; text: string; stars: number }[];
}

export interface ScreeningQ { id: string; text: string; required: boolean }
export interface Job {
  id: string; companyId: string; title: string; type: JobType; city: string; remote: boolean; hybrid?: boolean;
  payMin?: number; payMax?: number; unpaid?: boolean; hoursPerWeek: number; startDate: string;
  durationMonths?: number; description: string; skills: string[]; field: string; screening: ScreeningQ[];
  postedAt: string; endsAt: string; applicants: number; status: 'draft' | 'open' | 'closed'; recruiterId: string;
  saved?: boolean; referredBy?: string; hiddenByReports?: boolean;
  requirements?: string; autoMatch?: boolean;
}

export interface Application {
  id: string; jobId: string; userId: string; status: AppStatus; createdAt: string; updatedAt: string;
  answers: Record<string, string>; withPitch: boolean; includePhone: boolean; isNew?: boolean;
  interviewAt?: string;
}

export interface Course {
  id: string; title: string; provider: string; minutes: number; level: string; free: boolean;
  rating: number; ratings: number; skillId: string; lessons: { title: string; minutes: number }[];
  started?: boolean; completed?: boolean; featured?: boolean;
}

export interface EventItem {
  id: string; title: string; host: string; kind: string; startsAt: string; endsAt: string;
  venue: string; streamUrl?: string; going: number; connectionsGoing: string[];
  agenda: { time: string; title: string }[]; registered?: boolean; live?: boolean; viewers?: number;
  featured?: boolean;
}

export interface Bloom {
  id: string; authorId: string; authorKind: 'user' | 'company'; type: BloomType; createdAt: string;
  title: string; audience: Audience; viewOnce?: boolean; seen?: boolean;
  poll?: { options: { label: string; votes: number }[]; voted?: number; endsInHours: number };
  likes: number; liked?: boolean; saved?: boolean; jobId?: string; viewers: string[]; openedBy?: string[];
  docvLink?: string;
}

export interface Invitation {
  id: string; fromId: string; toId: string; relationship: Relationship; note: string; createdAt: string;
  direction: 'received' | 'sent';
}

export interface Connection { userId: string; relationship: Relationship; circle: string; since: string }

export interface InterviewSlots {
  jobTitle: string; minutes: number; slots: string[]; picked?: number; link?: string;
}
export interface Message {
  id: string; fromMe: boolean; kind: 'text' | 'image' | 'file' | 'voice' | 'docv' | 'slots';
  text?: string; fileName?: string; seconds?: number; slots?: InterviewSlots; at: string; read?: boolean;
}
export interface Chat {
  id: string; ownerId?: string; withId: string; kind: 'peer' | 'opportunity' | 'other'; messages: Message[]; muted?: boolean; unread: number;
}

export interface OpportunityInvite {
  id: string; companyId: string; recruiterId: string; jobTitle: string; pay: string; duration: string;
  interview: string; respondBy: string; requirements: string[]; state: 'pending' | 'accepted' | 'declined';
}

export type NotifKind =
  | 'opp_invite' | 'interview' | 'status' | 'docv_views' | 'job_match' | 'course' | 'event'
  | 'company_decision' | 'new_applicant' | 'connection' | 'vouch' | 'like' | 'comment' | 'repost'
  | 'mention' | 'follower';
export interface Notif {
  id: string; kind: NotifKind; tab: 'career' | 'social'; pinned?: boolean; text: string; at: string;
  unread: boolean; link: string; actorId?: string;
}

export interface Report {
  id: string; target: ReportTarget; targetId: string; reason: ReportReason; note?: string;
  reporters: number; createdAt: string; status: 'open' | 'dismissed' | 'removed' | 'warned' | 'suspended' | 'banned';
  preview: string;
}

export interface Session { id: string; device: string; city: string; lastActive: string; current?: boolean; unusual?: boolean }

export interface AdminSettings {
  universityDomains: { domain: string; university: string }[];
  skills: { id: string; name: string; nameAr: string }[];
  suggestedSkills: { id: string; name: string; by: string }[];
  bannedWords: string[];
  weights: { skills: number; availability: number; location: number; field: number; profile: number };
  features: { blooms: boolean; liveEvents: boolean; customerReviews: boolean; payments: boolean };
  announcement?: { text: string; active: boolean };
}
