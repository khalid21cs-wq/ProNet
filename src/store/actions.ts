// All mutations. Each one mirrors a future API call (see docs/API_CONTRACT.md) and applies
// the approved business rules (limits, permissions) so the UI behaves like the real app.
import { getState, update, toast, resetDemo, type State } from './store';
import { ago } from '@/data/mock';
import { RULES, containsBanned, hoursSince } from '@/lib/rules';
import { me, meId, companyVerified, isConnected } from '@/lib/selectors';
import { track } from '@/lib/analytics';
import { LIVE } from '@/api/live';
import { signOutLive } from '@/api/session';
import type {
  AppStatus, Audience, Bloom, BloomType, Job, Lang, Message, Persona, Post, ProNodeItem, Relationship, ReportReason, ReportTarget,
  SectionItem, SectionKey, TeamRole, User,
} from '@/types';

const id = (p: string) => `${p}_${Math.random().toString(36).slice(2, 9)}`;
type Result = { ok: true } | { ok: false; error: string };

/* ---------- session / persona ---------- */
export function setLang(lang: Lang) { update((d) => { d.lang = lang; d.langChosen = true; }); }
export function signIn() { update((d) => { d.authed = true; d.signin = { failures: 0, lastUser: d.signin.lastUser }; }); }
export function signOut() {
  // With the backend on, the server ends the session too (AUTH-01).
  if (LIVE) void signOutLive().catch(() => {});
  update((d) => { d.authed = false; d.actingAs = 'personal'; d.me = undefined; });
}

export function setPersona(p: Persona) {
  update((d) => {
    d.persona = p;
    // Verified recruiters open on the company workspace (Decided 6); the feed is one tap away.
    d.actingAs = p === 'recruiter_verified' ? 'company' : 'personal';
    const k = d.users.find((u) => u.id === 'u_khalsa')!;
    if (p === 'member') { k.verifiedStudent = false; k.createdAt = ago(48); }
    else { k.verifiedStudent = true; k.createdAt = ago(200 * 24); }
    const ns = d.companies.find((c) => c.id === 'co_northstar')!;
    if (p === 'recruiter_pending') {
      ns.status = 'pending';
      d.jobs.forEach((j) => { if (j.companyId === 'co_northstar') j.status = 'draft'; });
      d.recruiterFlow = { companyName: 'Northstar Digital', cr: '1284937', certName: 'CR-certificate.pdf', workEmail: 'noor@northstar.om', emailVerified: true, submittedAt: ago(5) };
    } else {
      ns.status = 'approved';
      d.jobs.forEach((j) => { if (j.companyId === 'co_northstar' && j.status === 'draft') j.status = 'open'; });
    }
    if (p === 'recruiter_verified') d.actingAs = 'company';
  });
}
export function setActingAs(a: 'personal' | 'company') { update((d) => { d.actingAs = a; }); }

/* ---------- limits for new accounts (<24h): 10 posts, 20 messages per day ---------- */
function newAccountLimit(d: State, kind: 'posts' | 'messages') {
  const u = me(d);
  if (hoursSince(u.createdAt) >= RULES.newAccount.hours) return false;
  return kind === 'posts' ? d.limits.posts >= RULES.newAccount.postsPerDay : d.limits.messages >= RULES.newAccount.messagesPerDay;
}

/* ---------- posts ---------- */
export function toggleLike(postId: string) {
  update((d) => { const p = d.posts.find((x) => x.id === postId)!; p.liked = !p.liked; p.likes += p.liked ? 1 : -1; });
  track('like');
}
export function toggleSave(postId: string) {
  let saved = false;
  update((d) => { const p = d.posts.find((x) => x.id === postId)!; p.saved = !p.saved; saved = !!p.saved; });
  toast(saved ? 'toast.saved' : 'toast.unsaved');
}
export function repost(postId: string) {
  update((d) => { const p = d.posts.find((x) => x.id === postId)!; if (!p.reposted) { p.reposted = true; p.reposts += 1; } });
  toast('toast.reposted');
}
export function addComment(postId: string, text: string, parentId?: string): Result {
  const s = getState();
  if (containsBanned(text, s.settings.bannedWords)) return { ok: false, error: 'banned' };
  update((d) => {
    d.comments.push({ id: id('cm'), postId, authorId: meId(d), text, createdAt: new Date().toISOString(), likes: 0, parentId });
    const p = d.posts.find((x) => x.id === postId)!; p.comments += 1;
  });
  track('comment');
  return { ok: true };
}
export function toggleCommentLike(cid: string) {
  update((d) => { const c = d.comments.find((x) => x.id === cid)!; c.liked = !c.liked; c.likes += c.liked ? 1 : -1; });
}
export function createPost(p: { format: Post['format']; nodes?: ProNodeItem[]; title?: string; body?: string; hasCover?: boolean; asCompany?: boolean; visibility: Post['visibility']; videoSeconds?: number; caption?: string; jobId?: string }): Result {
  const s = getState();
  if (p.nodes) p.nodes = p.nodes.map((n) => (n.poll ? { ...n, poll: { options: n.poll.options.filter((o) => o.label.trim()).map((o) => ({ label: o.label.trim(), votes: 0 })) } } : n));
  const text = [p.title, p.body, p.caption, ...(p.nodes ?? []).flatMap((n) => [n.text, ...(n.poll?.options.map((o) => o.label) ?? [])])].join(' ');
  if (containsBanned(text, s.settings.bannedWords)) return { ok: false, error: 'banned' };
  if (newAccountLimit(s, 'posts')) return { ok: false, error: 'newLimit' };
  update((d) => {
    const mine = me(d);
    d.posts.unshift({
      id: id('p'), authorId: p.asCompany && mine.companyId ? mine.companyId : mine.id, authorKind: p.asCompany ? 'company' : 'user',
      format: p.format, nodes: p.nodes, title: p.title, body: p.body, hasCover: p.hasCover, videoSeconds: p.videoSeconds,
      caption: p.caption, jobId: p.jobId, readMinutes: p.body ? Math.max(1, Math.round(p.body.split(/\s+/).length / 220)) : undefined,
      createdAt: new Date().toISOString(), likes: 0, comments: 0, reposts: 0, visibility: p.visibility, university: mine.university,
    });
    d.limits.posts += 1;
  });
  track('post_created');
  return { ok: true };
}
export function editPostNode(postId: string, nodes: ProNodeItem[]) {
  update((d) => { const p = d.posts.find((x) => x.id === postId)!; p.nodes = nodes; p.editedAt = new Date().toISOString(); });
}
export function deletePost(postId: string) { update((d) => { d.posts = d.posts.filter((p) => p.id !== postId); }); toast('toast.deleted'); }
export function hideAuthor(authorId: string) { update((d) => { d.hiddenAuthors.push(authorId); }); }
export function notInterested(postId: string) { update((d) => { d.notInterested.push(postId); }); toast('toast.notInterested'); }

/* ---------- follow / connect ---------- */
export function follow(targetId: string) { update((d) => { if (!d.following.includes(targetId)) d.following.push(targetId); }); }
export function unfollow(targetId: string) { update((d) => { d.following = d.following.filter((x) => x !== targetId); }); }

export function sendConnectionRequest(toId: string, relationship: Relationship, note: string): Result {
  const s = getState();
  if (s.ignoredUntil[toId] && s.ignoredUntil[toId] > Date.now()) return { ok: false, error: 'cooldown' };
  if (s.limits.connects >= RULES.connect.perDay) return { ok: false, error: 'daily' };
  if (s.invitations.filter((i) => i.direction === 'sent').length >= RULES.connect.maxPending) return { ok: false, error: 'pending' };
  update((d) => {
    d.invitations.push({ id: id('i'), fromId: meId(d), toId, relationship, note, createdAt: new Date().toISOString(), direction: 'sent' });
    d.limits.connects += 1;
  });
  return { ok: true };
}
export function acceptInvitation(invId: string) {
  update((d) => {
    const inv = d.invitations.find((i) => i.id === invId)!;
    d.invitations = d.invitations.filter((i) => i.id !== invId);
    d.connections.push({ userId: inv.fromId, relationship: inv.relationship, circle: inv.relationship, since: new Date().toISOString() });
    if (!d.following.includes(inv.fromId)) d.following.push(inv.fromId); // accepted = both follow each other
  });
  track('connection_accepted');
}
/** Ignoring does not notify the sender. */
export function ignoreInvitation(invId: string) { update((d) => { d.invitations = d.invitations.filter((i) => i.id !== invId); }); }
export function withdrawInvitation(invId: string) { update((d) => { d.invitations = d.invitations.filter((i) => i.id !== invId); }); }
export function removeConnection(userId: string) { update((d) => { d.connections = d.connections.filter((c) => c.userId !== userId); }); }
export function setCircle(userId: string, circle: string) { update((d) => { const c = d.connections.find((x) => x.userId === userId); if (c) c.circle = circle; }); }
export function renameCircle(cid: string, label: string) { update((d) => { const c = d.circles.find((x) => x.id === cid); if (c) c.label = label; }); }
export function addCircle(label: string): Result {
  if (getState().circles.length >= RULES.connect.maxCircles) return { ok: false, error: 'maxCircles' };
  update((d) => { d.circles.push({ id: id('circle'), label }); });
  return { ok: true };
}

/** Blocking removes the connection, hides both profiles and stops messages, without telling them. */
export function blockUser(userId: string) {
  update((d) => {
    if (!d.blocked.includes(userId)) { d.blocked.push(userId); d.blockedAt = { ...(d.blockedAt ?? {}), [userId]: new Date().toISOString() }; }
    d.connections = d.connections.filter((c) => c.userId !== userId);
    d.following = d.following.filter((x) => x !== userId);
    d.chats = d.chats.filter((c) => c.withId !== userId);
    d.invitations = d.invitations.filter((i) => i.fromId !== userId && i.toId !== userId);
  });
}
export function unblockUser(userId: string) { update((d) => { d.blocked = d.blocked.filter((x) => x !== userId); }); }

/* ---------- vouches ---------- */
export function vouch(targetId: string, skillId: string) {
  update((d) => {
    const u = d.users.find((x) => x.id === targetId)!;
    const sk = u.skills.find((k) => k.skillId === skillId);
    if (sk && !sk.vouchedBy.includes(meId(d))) sk.vouchedBy.unshift(meId(d));
    d.limits.vouches += 1;
  });
  track('vouch_given');
}
export function unvouch(targetId: string, skillId: string) {
  update((d) => {
    const u = d.users.find((x) => x.id === targetId)!;
    const sk = u.skills.find((k) => k.skillId === skillId);
    if (sk) sk.vouchedBy = sk.vouchedBy.filter((v) => v !== meId(d));
  });
}

/* ---------- jobs & applications ---------- */
export function toggleSaveJob(jobId: string) {
  let saved = false;
  update((d) => { const j = d.jobs.find((x) => x.id === jobId)!; j.saved = !j.saved; saved = !!j.saved; });
  toast(saved ? 'toast.saved' : 'toast.unsaved');
}
export function applyToJob(jobId: string, answers: Record<string, string>, withPitch: boolean, includePhone: boolean): Result {
  const s = getState();
  if (s.applications.some((a) => a.jobId === jobId && a.userId === meId(s))) return { ok: false, error: 'already' };
  update((d) => {
    const now = new Date().toISOString();
    d.applications.unshift({ id: id('a'), jobId, userId: meId(d), status: 'applied', createdAt: now, updatedAt: now, answers, withPitch, includePhone, isNew: true });
    const j = d.jobs.find((x) => x.id === jobId)!; j.applicants += 1;
  });
  track('job_applied');
  return { ok: true };
}
export function withdrawApplication(appId: string) {
  update((d) => { const a = d.applications.find((x) => x.id === appId)!; a.status = 'withdrawn'; a.updatedAt = new Date().toISOString(); });
  toast('toast.withdrawn');
}
/** Only the recruiter moves an application forward; every change notifies the student. */
/** Only forward moves (or "Not selected" before Accepted); "Hired" only after "Accepted". Every change notifies the student. */
export function moveApplication(appId: string, status: AppStatus) {
  const FLOW_: AppStatus[] = ['applied', 'in_review', 'shortlisted', 'interview', 'accepted', 'hired'];
  const cur = getState().applications.find((x) => x.id === appId);
  if (!cur) return;
  const from = FLOW_.indexOf(cur.status), to = FLOW_.indexOf(status);
  const ok = status === 'not_selected' ? from >= 0 && from < FLOW_.indexOf('accepted') : status === 'hired' ? cur.status === 'accepted' : to > from && from >= 0 && to < FLOW_.indexOf('hired');
  if (!ok) return;
  update((d) => { const a = d.applications.find((x) => x.id === appId)!; a.status = status; a.isNew = false; a.updatedAt = new Date().toISOString(); });
  track('status_changed');
  if (status === 'hired') track('hired');
}

/* ---------- courses & events ---------- */
export function startCourse(cid: string) { update((d) => { d.courses.find((c) => c.id === cid)!.started = true; }); toast('toast.courseStarted'); }
/** Finishing a course adds a certificate to the DOCV and the skill (unvouched) automatically. */
export function completeCourse(cid: string) {
  update((d) => {
    const c = d.courses.find((x) => x.id === cid)!; c.completed = true; c.started = true;
    const u = me(d);
    if (!u.skills.some((k) => k.skillId === c.skillId)) u.skills.push({ skillId: c.skillId, vouchedBy: [] });
    const dv = d.docvs.find((x) => x.userId === u.id);
    dv?.sections.licenses.unshift({ id: id('l'), title: c.title, org: c.provider, start: String(new Date().getFullYear()) });
  });
  toast('toast.certAdded');
}
export function registerEvent(eid: string) {
  update((d) => {
    const e = d.events.find((x) => x.id === eid)!; e.registered = true; e.going += 1;
    d.notifs.unshift({ id: id('n'), kind: 'event', tab: 'career', text: `notif.event|${e.title}`, at: new Date().toISOString(), unread: false, link: `/event/${eid}` });
  });
  toast('toast.registered');
}

/* ---------- messages ---------- */
export function sendMessage(chatId: string, msg: Omit<Message, 'id' | 'at' | 'fromMe'>): Result {
  const s = getState();
  if (msg.text && containsBanned(msg.text, s.settings.bannedWords)) return { ok: false, error: 'banned' };
  if (newAccountLimit(s, 'messages')) return { ok: false, error: 'newLimit' };
  update((d) => {
    const c = d.chats.find((x) => x.id === chatId)!;
    c.messages.push({ ...msg, id: id('m'), at: new Date().toISOString(), fromMe: true });
    d.limits.messages += 1;
  });
  track('message_sent');
  return { ok: true };
}
export function ensureChat(withId: string, kind: 'peer' | 'opportunity' | 'other' = 'peer') {
  const s = getState();
  const owner = meId(s);
  const existing = s.chats.find((c) => c.withId === withId && (c.ownerId ?? 'u_khalsa') === owner);
  if (existing) return existing.id;
  const cid = id('c');
  update((d) => { d.chats.unshift({ id: cid, ownerId: owner, withId, kind, messages: [], unread: 0 }); });
  return cid;
}
export function markChatRead(chatId: string) { update((d) => { const c = d.chats.find((x) => x.id === chatId); if (c) c.unread = 0; }); }
export function pickSlot(chatId: string, msgId: string, idx: number) {
  update((d) => { const m = d.chats.find((c) => c.id === chatId)!.messages.find((x) => x.id === msgId)!; if (m.slots) m.slots.picked = idx; });
  toast('toast.slotPicked');
}
export function acceptOppInvite(invId: string) {
  const s = getState();
  const inv = s.oppInvites.find((i) => i.id === invId)!;
  update((d) => { d.oppInvites.find((i) => i.id === invId)!.state = 'accepted'; });
  const cid = ensureChat(inv.recruiterId, 'opportunity');
  update((d) => {
    const c = d.chats.find((x) => x.id === cid)!;
    c.messages.push({ id: id('m'), fromMe: false, kind: 'text', text: `👋 ${inv.jobTitle} — ${inv.interview}`, at: new Date().toISOString() });
  });
  return cid;
}
export function declineOppInvite(invId: string) { update((d) => { d.oppInvites.find((i) => i.id === invId)!.state = 'declined'; }); toast('toast.declined'); }

/* ---------- blooms ---------- */
export function createBloom(b: { type: BloomType; title: string; audience: Audience; viewOnce: boolean; poll?: string[]; asCompany?: boolean; jobId?: string; docvLink?: string }): Result {
  const s = getState();
  if (s.limits.blooms >= RULES.bloom.maxPerDay) return { ok: false, error: 'max' };
  if (b.type === 'open_seat' && !companyVerified(s)) return { ok: false, error: 'openSeat' };
  update((d) => {
    const mine = me(d);
    const nb: Bloom = {
      id: id('b'), authorId: b.asCompany && mine.companyId ? mine.companyId : mine.id, authorKind: b.asCompany ? 'company' : 'user',
      type: b.type, title: b.title, audience: b.audience, viewOnce: b.viewOnce && b.audience === 'connections',
      createdAt: new Date().toISOString(), likes: 0, viewers: [], openedBy: [], jobId: b.jobId, docvLink: b.docvLink,
      poll: b.poll ? { options: b.poll.filter(Boolean).map((label) => ({ label, votes: 0 })), endsInHours: 24 } : undefined,
    };
    d.blooms.unshift(nb);
    d.limits.blooms += 1;
  });
  track('bloom_created');
  return { ok: true };
}
export function markBloomSeen(bid: string) {
  update((d) => {
    const b = d.blooms.find((x) => x.id === bid); if (!b) return;
    b.seen = true;
    if (!b.viewers.includes(meId(d))) b.viewers.push(meId(d));
    if (b.viewOnce && !(b.openedBy ?? []).includes(meId(d))) b.openedBy = [...(b.openedBy ?? []), meId(d)];
  });
}
/** Vote in a poll attached to a ProNode (one vote per person; results show after voting). */
export function votePostPoll(pid: string, nodeIdx: number, idx: number) {
  update((d) => { const p = d.posts.find((x) => x.id === pid); const poll = p?.nodes?.[nodeIdx]?.poll; if (poll && poll.voted === undefined) { poll.voted = idx; poll.options[idx].votes += 1; } });
}
export function votePoll(bid: string, idx: number) {
  update((d) => { const b = d.blooms.find((x) => x.id === bid)!; if (b.poll && b.poll.voted === undefined) { b.poll.voted = idx; b.poll.options[idx].votes += 1; } });
}
export function toggleBloomLike(bid: string) { update((d) => { const b = d.blooms.find((x) => x.id === bid)!; b.liked = !b.liked; b.likes += b.liked ? 1 : -1; }); }
export function toggleBloomSave(bid: string) { let s = false; update((d) => { const b = d.blooms.find((x) => x.id === bid)!; b.saved = !b.saved; s = !!b.saved; }); toast(s ? 'toast.saved' : 'toast.unsaved'); }
/** Replies go to messages if connected; otherwise the reply arrives as a connection request. */
export function replyToBloom(authorId: string, text: string): 'message' | 'request' {
  const s = getState();
  if (isConnected(s, authorId)) {
    const cid = ensureChat(authorId);
    sendMessage(cid, { kind: 'text', text });
    return 'message';
  }
  sendConnectionRequest(authorId, 'other', text.length >= RULES.connect.noteMin ? text : `${text} — ${text}`.slice(0, RULES.connect.noteMax));
  return 'request';
}

/* ---------- notifications ---------- */
export function markNotifRead(nid: string) { update((d) => { [...d.notifs, ...d.recruiterNotifs].forEach((n) => { if (n.id === nid) n.unread = false; }); }); }
export function markAllRead() { update((d) => { d.notifs.forEach((n) => { n.unread = false; }); d.recruiterNotifs.forEach((n) => { n.unread = false; }); }); }

/* ---------- profile / DOCV ---------- */
export function updateMe(patch: Partial<User>) { update((d) => { Object.assign(d.users.find((u) => u.id === meId(d))!, patch); }); }
export function updateAbout(text: string) { update((d) => { d.docvs.find((x) => x.userId === meId(d))!.about = text; }); }
export function setDocvFlag(patch: Partial<{ hasPhoto: boolean; hasPitch: boolean; bannerKind: 'image' | 'gif' | 'video' }>) {
  update((d) => { Object.assign(d.docvs.find((x) => x.userId === meId(d))!, patch); });
}
type ListSection = Exclude<SectionKey, 'about' | 'skills'>;
export function upsertSectionItem(section: ListSection, item: SectionItem) {
  update((d) => {
    const dv = d.docvs.find((x) => x.userId === meId(d))!;
    const list = dv.sections[section];
    const i = list.findIndex((x) => x.id === item.id);
    if (i >= 0) list[i] = item; else list.unshift({ ...item, id: item.id || id('it') });
    // Skills used in an experience become vouchable Capability Assets
    const used = Array.isArray(item.skills) ? (item.skills as string[]) : [];
    const u = d.users.find((x) => x.id === meId(d))!;
    used.forEach((sk) => { if (!u.skills.some((k) => k.skillId === sk) && u.skills.length < RULES.skillsMax) u.skills.push({ skillId: sk, vouchedBy: [] }); });
  });
  track('profile_section_added');
}
export function deleteSectionItem(section: ListSection, itemId: string) {
  update((d) => { const dv = d.docvs.find((x) => x.userId === meId(d))!; dv.sections[section] = dv.sections[section].filter((x) => x.id !== itemId); });
}
export function moveSectionItem(section: ListSection, itemId: string, dir: -1 | 1) {
  update((d) => {
    const list = d.docvs.find((x) => x.userId === meId(d))!.sections[section];
    const i = list.findIndex((x) => x.id === itemId); const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
  });
}
export function moveSection(section: SectionKey, dir: -1 | 1) {
  update((d) => {
    const o = d.docvs.find((x) => x.userId === meId(d))!.order;
    const i = o.indexOf(section); const j = i + dir;
    if (i < 0 || j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
  });
}
export function setSkills(skillIds: string[]) {
  update((d) => {
    const u = d.users.find((x) => x.id === meId(d))!;
    u.skills = skillIds.slice(0, RULES.skillsMax).map((sid) => u.skills.find((k) => k.skillId === sid) ?? { skillId: sid, vouchedBy: [] });
  });
}
export function suggestSkill(name: string) {
  update((d) => { d.settings.suggestedSkills.push({ id: id('ss'), name, by: me(d).username }); });
}
export function verifyUniversity(email: string, university: string) {
  update((d) => { const u = d.users.find((x) => x.id === meId(d))!; u.verifiedStudent = true; u.university = university; void email; });
  track('university_verified');
}

/* ---------- settings ---------- */
export function setPref<K extends keyof State['prefs']>(k: K, v: State['prefs'][K]) { update((d) => { d.prefs[k] = v; }); }
export function signOutSession(sid: string) { update((d) => { d.sessions = d.sessions.filter((x) => x.id !== sid); }); }
export function signOutOthers() { update((d) => { d.sessions = d.sessions.filter((x) => x.current); }); }

/* ---------- recruiter: verification + workspace ---------- */
export function setRecruiterFlow(patch: State['recruiterFlow']) { update((d) => { d.recruiterFlow = { ...d.recruiterFlow, ...patch }; }); }
export function submitCompanyRequest(page: { tagline: string; website: string; industry: string; size: string; about: string }) {
  update((d) => {
    d.persona = 'recruiter_pending';
    const c = d.companies.find((x) => x.id === 'co_northstar')!;
    Object.assign(c, page, { status: 'pending', name: d.recruiterFlow.companyName ?? c.name, crNumber: d.recruiterFlow.cr ?? c.crNumber });
    d.jobs.forEach((j) => { if (j.companyId === 'co_northstar') j.status = 'draft'; });
    d.recruiterFlow.submittedAt = new Date().toISOString();
  });
  track('company_requested');
}
/** Simulates the ProNet admin's decision (the admin panel does this for real). */
export function decideCompany(companyId: string, approve: boolean, reason?: string) {
  update((d) => {
    const c = d.companies.find((x) => x.id === companyId)!;
    c.status = approve ? 'approved' : 'rejected';
    c.rejectionReason = approve ? undefined : reason; c.decidedAt = new Date().toISOString();
    if (approve) d.jobs.forEach((j) => { if (j.companyId === companyId && j.status === 'draft') j.status = 'open'; });
    if (companyId === 'co_northstar') {
      d.persona = approve ? 'recruiter_verified' : 'recruiter_pending';
      d.recruiterNotifs.unshift({ id: id('rn'), kind: 'company_decision', tab: 'career', text: approve ? `notif.companyApproved|${c.name}` : `rc.rejectedNotif|${c.name}`, at: new Date().toISOString(), unread: true, link: approve ? '/workspace' : '/recruiter/status' });
    }
    d.audit.unshift({ id: id('au'), admin: d.admin.name, action: approve ? 'approve_company' : 'reject_company', target: c.name, reason: reason ?? '', at: new Date().toISOString() });
  });
  if (approve) track('company_approved');
}
export function saveJob(job: Partial<Job> & { title: string }, publish: boolean): string {
  const s = getState();
  const verified = companyVerified(s);
  const jid = job.id ?? id('j');
  update((d) => {
    const mine = me(d);
    const existing = d.jobs.find((x) => x.id === jid);
    const status: Job['status'] = publish && verified ? 'open' : 'draft';
    const base: Job = {
      id: jid, companyId: mine.companyId!, recruiterId: mine.id, title: job.title, type: job.type ?? 'full_time', city: job.city ?? 'Muscat',
      remote: !!job.remote, payMin: job.payMin, payMax: job.payMax, unpaid: job.unpaid, hoursPerWeek: job.hoursPerWeek ?? 40,
      startDate: job.startDate ?? '2027-01', durationMonths: job.durationMonths, description: job.description ?? '', skills: job.skills ?? [],
      field: job.field ?? 'computing', screening: job.screening ?? [], postedAt: new Date().toISOString(),
      endsAt: job.endsAt ?? new Date(Date.now() + RULES.job.maxOpenDays * 864e5).toISOString(), applicants: existing?.applicants ?? 0, status,
    };
    if (existing) Object.assign(existing, base); else d.jobs.unshift(base);
  });
  return jid;
}
export function closeJob(jid: string) { update((d) => { d.jobs.find((j) => j.id === jid)!.status = 'closed'; }); }
export function renewJob(jid: string) { update((d) => { const j = d.jobs.find((x) => x.id === jid)!; j.endsAt = new Date(Date.now() + RULES.job.maxOpenDays * 864e5).toISOString(); j.status = 'open'; }); }
export function inviteTeam(email: string, role: TeamRole) { update((d) => { d.teamInvites.push({ email, role, at: new Date().toISOString() }); }); toast('toast.inviteSent'); }
export function createAccessCode(role: TeamRole) {
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();
  update((d) => { d.accessCodes.unshift({ code, role, expiresAt: new Date(Date.now() + RULES.accessCodeDays * 864e5).toISOString(), used: false }); });
  return code;
}
export function setTeamRole(userId: string, role: TeamRole) { update((d) => { d.users.find((u) => u.id === userId)!.teamRole = role; }); toast('toast.roleChanged'); }
export function removeTeamMember(userId: string) { update((d) => { const u = d.users.find((x) => x.id === userId)!; u.companyId = undefined; u.teamRole = undefined; }); toast('toast.removed'); }
export function launchCampaign(c: Omit<State['campaigns'][number], 'id' | 'createdAt'>) { update((d) => { d.campaigns.unshift({ ...c, id: id('cp'), createdAt: new Date().toISOString() }); }); }
export function sendOppInvite(userId: string, jobId: string) {
  const s = getState();
  const job = s.jobs.find((j) => j.id === jobId)!;
  const cid = ensureChat(userId, 'opportunity');
  sendMessage(cid, { kind: 'text', text: `📨 ${job.title}` });
  toast('toast.inviteSent');
}
export function offerSlots(chatId: string, jobTitle: string, slots: string[], link: string) {
  sendMessage(chatId, { kind: 'slots', slots: { jobTitle, minutes: 30, slots, link } });
}

/* ---------- safety ---------- */
export function submitReport(target: ReportTarget, targetId: string, reason: ReportReason, note?: string, preview?: string) {
  update((d) => {
    const ex = d.reports.find((r) => r.target === target && r.targetId === targetId && r.status === 'open');
    if (ex) ex.reporters += 1;
    else d.reports.unshift({ id: id('rp'), target, targetId, reason, note, reporters: 1, createdAt: new Date().toISOString(), status: 'open', preview: preview ?? `${target} ${targetId}` });
    // A job reported as a scam is hidden immediately pending review; anything with 3+ reporters is hidden.
    const r = d.reports.find((x) => x.target === target && x.targetId === targetId)!;
    const hide = (target === 'job' && reason === 'scam') || r.reporters >= RULES.autoHideReporters;
    if (hide && target === 'job') { const j = d.jobs.find((x) => x.id === targetId); if (j) j.hiddenByReports = true; }
    if (hide && target === 'post') { const p = d.posts.find((x) => x.id === targetId); if (p) p.hiddenByReports = true; }
  });
  track('report_created');
}

/* ---------- admin ---------- */
export function adminAct(reportId: string, action: 'dismissed' | 'removed' | 'warned' | 'suspended' | 'banned', reason: string) {
  update((d) => {
    const r = d.reports.find((x) => x.id === reportId)!; r.status = action;
    d.audit.unshift({ id: id('au'), admin: d.admin.name, action, target: `${r.target}:${r.targetId}`, reason, at: new Date().toISOString() });
  });
}
export function adminLog(action: string, target: string, reason = '') {
  update((d) => { d.audit.unshift({ id: id('au'), admin: d.admin.name, action, target, reason, at: new Date().toISOString() }); });
}

export { resetDemo };
