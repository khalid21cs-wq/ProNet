import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUp, Camera, Check, ChevronDown, Download, Eye, EyeOff, Link2, Lock, MoreHorizontal, Pencil, Pin, Play, Plus, Search, Settings as Gear, Share2, Trash2, Volume2, X, Send, Briefcase, Info, ChevronRight } from 'lucide-react';
import { useT } from '@/i18n';
import { toast, useStore } from '@/store/store';
import {
  companyVerified, docvOf, fullName, isBlocked, isConnected, isFollowing, isGraduateBadge, isRecruiterPersona, me, meId, pendingFrom, pendingSentTo,
  profileStrength, skillName, userById, userByName, vouchBlocker, badgeLevel, myConnections,
} from '@/lib/selectors';
import { RULES } from '@/lib/rules';
import { matches } from '@/lib/search';
import {
  deleteSectionItem, ensureChat, follow, moveSection, moveSectionItem, sendOppInvite, setDocvFlag, setSkills, suggestSkill, unfollow, unvouch,
  updateAbout, updateMe, upsertSectionItem, vouch,
} from '@/store/actions';
import type { Docv, SectionItem, SectionKey, User, WorkStatus } from '@/types';
import { Avatar, CompanyLogo, Name, VerifyBadge } from '@/components/Avatar';
import { DataState, useLoad } from '@/components/DataState';
import { Header, Screen } from '@/components/Layout';
import { Button, Checkbox, Chip, Chips, IconButton, Notice, Placeholder, Progress, Seg, Switch, TextField, UTabs } from '@/components/ui';
import { Modal, Sheet, useSheets } from '@/components/Overlays';
import { bloomGroups } from '../home/Home';

type ListKey = Exclude<SectionKey, 'about' | 'skills'>;
const ALL_SECTIONS: SectionKey[] = ['news', 'about', 'spotlight', 'experience', 'education', 'licenses', 'projects', 'skills', 'courses', 'volunteering', 'honors', 'languages', 'recommendations'];

/* ---------------- PR-01 / PR-02 · Profile (DOCV) ---------------- */
export function MyProfile() { const id = useStore(meId); return <ProfileView userId={id} />; }
export function OtherProfile() {
  const { username } = useParams();
  const u = useStore((s) => userByName(s, username ?? ''));
  const mine = useStore(meId);
  const { t } = useT();
  if (!u) return <Screen header={<Header back />}><div className="state"><h3>{t('profile.notFound')}</h3></div></Screen>;
  return <ProfileView userId={u.id} key={u.id} isMeOverride={u.id === mine} />;
}

function ProfileView({ userId, isMeOverride }: { userId: string; isMeOverride?: boolean }) {
  const { t, compact, month, lang } = useT();
  const nav = useNavigate();
  const sheets = useSheets();
  const s = useStore((st) => st);
  const u = userById(s, userId)!;
  const isMe = isMeOverride ?? userId === meId(s);
  const q0 = useLoad(`profile-${userId}`);
  // EMPTY-PR: the prototype's "empty" state shows a brand-new DOCV, where each section has its own "Add your first …" card.
  const q = { ...q0, forceEmpty: false };
  const dv = (q0.forceEmpty && (isMeOverride ?? userId === meId(s))) ? emptyDocv(userId, true) : docvOf(s, userId) ?? emptyDocv(userId);
  const [tab, setTab] = useState<'docv' | 'posts' | 'activity'>('docv');
  const [editMode, setEditMode] = useState(false);
  const [menu, setMenu] = useState(false);
  const [msgTip, setMsgTip] = useState(false);
  const [invite, setInvite] = useState(false);
  const [sound, setSound] = useState(false);
  const ps = profileStrength(s, userId);
  const connected = isConnected(s, userId);
  const requested = pendingSentTo(s, userId);
  const incoming = pendingFrom(s, userId);
  const following = isFollowing(s, userId);
  const myBlooms = bloomGroups(s);
  const group = isMe ? (myBlooms.mine.length ? { count: myBlooms.mine.length, newCount: 0 } : undefined) : myBlooms.groups.find((g) => g.authorId === userId);
  const ring = group ? { count: 'list' in group ? group.list.length : group.count, newCount: 'unseen' in group ? group.unseen : 0 } : undefined;
  const cats = [...u.skills].sort((a, b) => b.vouchedBy.length - a.vouchedBy.length).slice(0, 3);
  const recruiterView = isRecruiterPersona(s) && companyVerified(s) && !isMe && !u.companyId;
  if (!isMe && isBlocked(s, userId)) return <Screen header={<Header back />}><div className="state"><h3>{t('profile.unavailable')}</h3></div></Screen>;
  const order = isMe ? [...dv.order, ...ALL_SECTIONS.filter((k) => !dv.order.includes(k))] : dv.order;
  return (
    <div className="screen">
      <main className="body">
        <div className="banner">
          <div className="xbox" /><span className="ph">{t('profile.banner', { k: t(`profile.bannerKind.${dv.bannerKind}`) })}</span>
          <div className="banner-actions">
            {isMe && !isMeOverride ? <span /> : <IconButton label={t('nav.back')} className="filled" onClick={() => nav(-1)}><ArrowLeft className="flip" /></IconButton>}
            {isMe ? <IconButton label={t('profile.settings')} className="filled" onClick={() => nav('/settings')}><Gear /></IconButton>
              : <IconButton label={t('nav.more')} className="filled" onClick={() => setMenu(true)}><MoreHorizontal /></IconButton>}
          </div>
          {dv.bannerKind === 'video' ? <IconButton label={sound ? t('profile.mute') : t('profile.sound')} className="filled" style={{ position: 'absolute', bottom: 10, insetInlineEnd: 10 }} onClick={() => setSound(!sound)}>{sound ? <Volume2 size={18} /> : <Play size={18} />}</IconButton> : null}
        </div>
        <div className="profile-head">
          <div role={ring ? 'button' : undefined} tabIndex={ring ? 0 : undefined} onClick={() => (ring ? nav(`/bloom/${userId}`) : undefined)} onKeyDown={(e) => { if (ring && e.key === 'Enter') nav(`/bloom/${userId}`); }} aria-label={ring ? t('a11y.petals', { name: u.firstName, n: ring.newCount }) : undefined} style={{ borderRadius: '50%', background: '#fff', padding: 4, display: 'inline-block', cursor: ring ? 'pointer' : undefined }}>
            <Avatar user={u} size={96} ring={ring} />
          </div>
          <div className="stack-sm" style={{ marginTop: 8 }}>
            <h1 className="title-lg"><Name user={u} /></h1>
            <div className="muted small"><bdi>@{u.username}</bdi>{u.signature ? <> · <span dir="auto">“{u.signature}”</span></> : null}</div>
            <div dir="auto">{u.headline}</div>
            <div className="small muted">{u.specialisation}{u.university ? ` · ${isGraduateBadge(u) ? t('badge.graduate', { u: u.university }) : u.university}${u.gradYear ? ` (${u.gradYear})` : ''}` : ''}</div>
            <div className="row-sm wrap">
              <span className={`tag ${u.status === 'open' ? 'green' : u.status === 'hiring' ? 'blue' : ''}`}>{u.status === 'open' ? '● ' : ''}{t(`workStatus.${u.status}`)}</span>
              <span className="tag">{u.city}, {t('opp.oman')}</span>
              <span className="tag">{t('profile.availability', { from: month(u.availability.from), h: u.availability.hoursPerWeek })}</span>
            </div>
            <div className="metrics">
              <div><b>{isMe ? myConnections(s).length : compact(u.connections)}</b><span>{t('profile.connections')}</span></div>
              <div><b>{compact(u.followers)}</b><span>{t('profile.followers')}</span></div>
              <div><b>{compact(u.following)}</b><span>{t('profile.following')}</span></div>
            </div>
            {cats.length ? <>
              <div className="overline mt-8">{t('profile.cats')}</div>
              <div className="row-sm wrap">{cats.map((k) => <span key={k.skillId} className="cat"><Check size={14} />{skillName(s, k.skillId, lang)} · {k.vouchedBy.length}</span>)}</div>
            </> : null}
          </div>
          <div className="row mt-16">
            {isMe ? <>
              <Button variant="secondary" size="md" block onClick={() => nav('/me/edit')}>{t('profile.edit')}</Button>
              <Button block size="md" onClick={() => { navigator.clipboard?.writeText(`https://pronet.om/@${u.username}`).catch(() => {}); toast('toast.linkCopied'); }}><Share2 size={18} />{t('profile.share')}</Button>
              <IconButton label={t('nav.more')} style={{ border: '1.5px solid var(--line-2)' }} onClick={() => setMenu(true)}><MoreHorizontal /></IconButton>
            </> : connected ? <>
              <Button block onClick={() => nav(`/chat/${ensureChat(u.id)}`)}><Send size={18} className="flip" />{t('act.message')}</Button>
              <Button variant="secondary" block onClick={() => (following ? unfollow(u.id) : follow(u.id))}>{following ? t('act.following') : t('act.follow')}</Button>
            </> : <>
              {incoming ? <Button block onClick={() => nav('/network/invitations')}>{t('profile.respondInvite')}</Button>
                : u.companyId ? null : <Button block size="md" disabled={requested} onClick={() => sheets.open({ type: 'connect', userId: u.id })}>{requested ? t('act.requested') : t('act.connect')}</Button>}
              <Button variant="secondary" size="md" block onClick={() => { if (following) unfollow(u.id); else { follow(u.id); toast('toast.followed', { name: u.firstName }); } }}>{following ? t('act.following') : t('act.follow')}</Button>
              <div style={{ position: 'relative', flex: 1 }}>
                <Button variant="secondary" size="md" block aria-disabled="true" onClick={() => setMsgTip(!msgTip)} style={{ opacity: 0.6 }}>{t('act.message')}</Button>
                {msgTip ? <div className="tooltip" role="tooltip" style={{ position: 'absolute', bottom: '110%', insetInlineEnd: 0, width: 220, zIndex: 5 }}>{t('profile.msgTip')}</div> : null}
              </div>
            </>}
          </div>
          {recruiterView ? <Button variant="outline" block className="mt-8" onClick={() => setInvite(true)}><Briefcase size={18} />{t('profile.inviteOpp')}</Button> : null}
          {isMe && s.prefs.hideFromSearch ? <div className="mt-8"><Notice tone="grey" icon={<EyeOff size={18} />}>{t('profile.hiddenNote')}</Notice></div> : null}
        </div>
        {isMe ? (
          <div className="pad stack-sm">
            {u.whoYouAre === 'university_student' && !u.verifiedStudent ? (
              <button type="button" className="card teal-soft row tap" onClick={() => nav('/verify/university')}>
                <VerifyBadge level={2} size={26} />
                <span className="grow" style={{ textAlign: 'start' }}><span className="bold teal-ink">{t('onb.verifyUniBtn')}</span><br /><span className="xs teal-ink">{t('profile.verifyUniSub')}</span></span>
                <ChevronRight size={18} className="flip teal" />
              </button>
            ) : null}
            <div className="card strength">
              <div className="between"><span className="bold">{t('profile.strength')}</span><span className="bold teal">{ps.pct}%</span></div>
              <Progress value={ps.pct} />
              <button type="button" className="small teal" style={{ textAlign: 'start' }} onClick={() => nav(ps.next === 'about' || ps.next === 'header' || ps.next === 'photo' || ps.next === 'pitch' ? '/me/edit' : ps.next === 'skills' ? '/me/skills' : ps.next ? `/me/section/${ps.next === 'experience' ? 'experience' : 'education'}/new` : '/me')}>
                {ps.next ? t(`profile.next.${ps.next}`) : t('profile.next.done')} <span className="flip" aria-hidden>›</span></button>
              {/* National digital ID: one of the 5 places — greyed "coming soon", never a checkmark */}
              <div className="soon-card" aria-disabled="true"><span className="soon-dot" /><span className="grow"><span className="bold">{t('thiqa.nextLevel')}</span><br /><span className="xs">{t('thiqa.soonShort')}</span></span><span className="tag">{t('thiqa.soonShort')}</span></div>
            </div>
          </div>
        ) : <div style={{ height: 12 }} />}
        <UTabs value={tab} onChange={setTab} options={[{ value: 'docv', label: t('profile.tabDocv') }, { value: 'posts', label: t('profile.tabPosts') }, { value: 'activity', label: t('profile.tabActivity') }]} />
        <DataState q={q} skeleton="list">
          {tab === 'docv' ? (
            <div style={{ background: 'var(--band)', display: 'grid', gap: 8, paddingTop: 8 }}>
              {isMe ? <div className="between pad-x" style={{ background: 'var(--bg)', paddingBlock: 8 }}><span className="small muted">{t('profile.sectionsHint')}</span><Button size="sm" variant={editMode ? 'primary' : 'secondary'} onClick={() => setEditMode(!editMode)}>{editMode ? t('act.done') : t('act.reorder')}</Button></div> : null}
              {order.map((k, idx) => <DocvSection key={k} k={k} u={u} dv={dv} isMe={isMe} editMode={editMode} first={idx === 0} last={idx === order.length - 1} />)}
            </div>
          ) : tab === 'posts' ? <PostsGrid userId={userId} hasPitch={dv.hasPitch} /> : <Activity userId={userId} />}
        </DataState>
      </main>
      <Sheet open={menu} onClose={() => setMenu(false)} label={t('nav.more')}>
        {isMe ? <>
          <button type="button" className="menu-row" onClick={() => { setMenu(false); toast('profile.pdfReady'); }}><Download size={20} />{t('profile.downloadPdf')}</button>
          <div className="xs muted" style={{ padding: '0 4px 8px' }}>{s.prefs.includePhoneOnPdf ? t('profile.pdfWithPhone') : t('profile.pdfNoPhone')}</div>
          <button type="button" className="menu-row" onClick={() => { setMenu(false); navigator.clipboard?.writeText(`https://pronet.om/@${u.username}`).catch(() => {}); toast('toast.linkCopied'); }}><Link2 size={20} />{t('act.copyLink')}</button>
          <button type="button" className="menu-row" onClick={() => { setMenu(false); nav('/settings'); }}><Eye size={20} />{t('profile.visibility')}</button>
        </> : <>
          <button type="button" className="menu-row" onClick={() => { setMenu(false); navigator.clipboard?.writeText(`https://pronet.om/@${u.username}`).catch(() => {}); toast('toast.linkCopied'); }}><Link2 size={20} />{t('profile.shareProfile')}</button>
          <button type="button" className="menu-row red" onClick={() => { setMenu(false); sheets.open({ type: 'report', target: 'person', id: u.id, preview: `@${u.username}` }); }}>⚑ {t('act.report')}</button>
          <button type="button" className="menu-row red" onClick={() => { setMenu(false); sheets.open({ type: 'block', userId: u.id, after: () => nav('/home') }); }}>⊘ {t('act.block')}</button>
        </>}
      </Sheet>
      {invite ? <InviteToOpp user={u} onClose={() => setInvite(false)} /> : null}
    </div>
  );
}

function emptyDocv(userId: string, all = false): Docv {
  return { userId, about: '', hasPhoto: false, hasPitch: false, bannerKind: 'image', order: all ? ['experience', 'projects', 'education', 'about', 'licenses', 'courses', 'volunteering', 'honors', 'languages', 'recommendations', 'news', 'spotlight', 'skills'] : ['about', 'experience', 'education', 'skills'],
    sections: { news: [], spotlight: [], experience: [], education: [], licenses: [], projects: [], courses: [], volunteering: [], honors: [], languages: [], recommendations: [] } };
}

function SectionShell({ k, isMe, editMode, first, last, children, empty }: { k: SectionKey; isMe: boolean; editMode: boolean; first: boolean; last: boolean; children: ReactNode; empty: boolean }) {
  const { t, lang } = useT();
  const nav = useNavigate();
  if (!isMe && empty) return null;
  const addPath = k === 'about' ? '/me/edit#about' : k === 'skills' ? '/me/skills' : `/me/section/${k}/new`;
  return (
    <section className="section" id={k} aria-label={t(`profile.sections.${k}`)}>
      <div className="section-head">
        <h3>{t(`profile.sections.${k}`)}</h3>
        {isMe ? (
          <div className="row-sm" style={{ gap: 0 }}>
            {editMode ? <>
              <IconButton label={t('act.moveUp')} disabled={first} onClick={() => moveSection(k, -1)}><ArrowUp size={18} /></IconButton>
              <IconButton label={t('act.moveDown')} disabled={last} onClick={() => moveSection(k, 1)}><ArrowDown size={18} /></IconButton>
            </> : <>
              {k !== 'about' ? <IconButton label={t('profile.addTo', { s: t(`profile.sections.${k}`) })} onClick={() => nav(addPath)}><Plus size={20} /></IconButton> : null}
              <IconButton label={t('profile.editSection', { s: t(`profile.sections.${k}`) })} onClick={() => nav(k === 'about' ? '/me/edit#about' : k === 'skills' ? '/me/skills' : `/me/section/${k}`)}><Pencil size={18} /></IconButton>
            </>}
          </div>
        ) : null}
      </div>
      {empty && isMe ? (
        <button type="button" className="add-first" onClick={() => nav(addPath)}>
          <span className="plus"><Plus size={18} /></span>{t('profile.addFirst', { s: lang === 'en' ? t(`profile.sections.${k}`).toLowerCase() : t(`profile.sections.${k}`) })}
        </button>
      ) : children}
    </section>
  );
}

function DocvSection({ k, u, dv, isMe, editMode, first, last }: { k: SectionKey; u: User; dv: Docv; isMe: boolean; editMode: boolean; first: boolean; last: boolean }) {
  const { t, month, ago, lang } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const [aboutOpen, setAboutOpen] = useState(false);
  const shell = (empty: boolean, body: ReactNode) => <SectionShell k={k} isMe={isMe} editMode={editMode} first={first} last={last} empty={empty}>{body}</SectionShell>;
  if (k === 'about') return shell(!dv.about, <div><p style={{ margin: 0 }} dir="auto" className={aboutOpen ? '' : 'clamp-3'}>{dv.about}</p>{dv.about.length > 180 ? <button type="button" className="link small" onClick={() => setAboutOpen(!aboutOpen)}>{aboutOpen ? t('act.less') : t('act.more')}</button> : null}</div>);
  if (k === 'skills') return shell(u.skills.length === 0 || (dv.order.length > 12 && !dv.about), <SkillsList u={u} isMe={isMe} />);
  const items = dv.sections[k as ListKey] ?? [];
  if (k === 'news') return shell(items.length === 0, <div className="stack-sm">{items.map((it) => <div key={it.id} className="row" style={{ alignItems: 'flex-start' }}><span style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--teal-bright)', marginTop: 7, flex: 'none' }} /><div className="grow"><div dir="auto">{String(it.title)}</div>{it.date ? <div className="xs muted">{ago(String(it.date))}</div> : null}</div>{isMe && editMode ? <ItemTools k={k as ListKey} it={it} /> : null}</div>)}</div>);
  if (k === 'spotlight') return shell(items.length === 0 && !dv.hasPitch, (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
      {items.slice(0, RULES.spotlightMax).map((it) => <div key={it.id}><Placeholder ratio="r16x10" style={{ borderRadius: 10, marginTop: 0 }}>{it.kind === 'video' ? <span className="corner tag dark"><Play size={12} /></span> : null}</Placeholder><div className="xs bold mt-8">{String(it.title)}</div>{isMe && editMode ? <ItemTools k="spotlight" it={it} /> : null}</div>)}
    </div>
  ));
  if (k === 'languages') return shell(items.length === 0, <div>{items.map((it, i) => <span key={it.id}>{i ? ' · ' : ''}{String(it.title)} — {t(`level.${it.level}`)}{isMe && editMode ? <ItemTools k="languages" it={it} /> : null}</span>)}</div>);
  if (k === 'recommendations') return shell(items.length === 0, <div className="stack-sm">{items.map((it) => { const r = userById(s, String(it.title)); return (
    <div key={it.id} className="card soft stack-sm"><div className="row-sm"><Avatar user={r} size={32} /><span className="small bold">{fullName(r)}</span><span className="small muted">· {t('rel.professor')}</span></div><div className="small" dir="auto">“{String(it.text)}”</div></div>); })}</div>);
  return shell(items.length === 0, (
    <div>
      {items.map((it) => {
        const co = s.companies.find((c) => c.name === it.org && c.status === 'approved');
        const dates = [month(it.start as string), it.current ? t('profile.present') : month(it.end as string)].filter(Boolean).join(' – ');
        return (
          <div key={it.id} className="item-row">
            {co ? <CompanyLogo company={co} size={44} /> : <span className="sq">{String(it.title ?? '?').slice(0, 1)}</span>}
            <div className="grow">
              <div className="bold" dir="auto">{String(it.title)}</div>
              <div className="small muted" dir="auto">{[it.org, it.type ? t(`jobType.${it.type}`) : '', dates].filter(Boolean).join(' · ')}</div>
              {it.location ? <div className="xs muted">{String(it.location)}</div> : null}
              {it.detail ? <div className="xs muted">{String(it.detail)}</div> : null}
              {Array.isArray(it.skills) && it.skills.length ? <div className="row-sm wrap mt-8">{(it.skills as string[]).map((sk) => <span key={sk} className="tag">{skillName(s, sk, lang)}</span>)}</div> : null}
            </div>
            {isMe && editMode ? <ItemTools k={k as ListKey} it={it} /> : isMe ? <IconButton label={t('act.edit')} onClick={() => nav(`/me/section/${k}/${it.id}`)}><Pencil size={16} /></IconButton> : null}
          </div>
        );
      })}
    </div>
  ));
}

function ItemTools({ k, it }: { k: ListKey; it: SectionItem }) {
  const { t } = useT();
  return (
    <span className="row-sm" style={{ gap: 0, display: 'inline-flex' }}>
      <IconButton label={t('act.moveUp')} onClick={() => moveSectionItem(k, it.id, -1)} style={{ width: 34, height: 34 }}><ArrowUp size={16} /></IconButton>
      <IconButton label={t('act.moveDown')} onClick={() => moveSectionItem(k, it.id, 1)} style={{ width: 34, height: 34 }}><ArrowDown size={16} /></IconButton>
      <IconButton label={t('act.delete')} onClick={() => { deleteSectionItem(k, it.id); toast('toast.deleted'); }} style={{ width: 34, height: 34, color: 'var(--red)' }}><Trash2 size={16} /></IconButton>
    </span>
  );
}

/** Skills = Capability Assets. Vouches from verified students, professors and verified recruiters are shown first. */
function SkillsList({ u, isMe }: { u: User; isMe: boolean }) {
  const { t, lang } = useT();
  const s = useStore((st) => st);
  const [why, setWhy] = useState<string | null>(null);
  const strong = (id: string) => { const v = userById(s, id); return v ? (v.isProfessor || v.verifiedStudent || badgeLevel(s, v) === 3) : false; };
  return (
    <div className="stack">
      {[...u.skills].sort((a, b) => b.vouchedBy.length - a.vouchedBy.length).map((k) => {
        const ordered = [...k.vouchedBy].sort((a, b) => Number(strong(b)) - Number(strong(a)));
        const named = ordered.map((id) => userById(s, id)).filter(Boolean).slice(0, 1);
        const mine = k.vouchedBy.includes(meId(s));
        const blocker = vouchBlocker(s, u.id);
        return (
          <div key={k.skillId} className="between" style={{ alignItems: 'flex-start' }}>
            <div>
              <div className="bold">{skillName(s, k.skillId, lang)}</div>
              <div className="small muted">{k.vouchedBy.length ? <>✓ {t('profile.vouchesN', { n: k.vouchedBy.length })}{named.length ? ` · ${fullName(named[0])}` : ''}</> : t('profile.noVouches')}</div>
            </div>
            {!isMe ? (mine
              ? <Button size="sm" variant="secondary" onClick={() => { unvouch(u.id, k.skillId); toast('toast.unvouched'); }}><Check size={14} />{t('act.vouched')}</Button>
              : <Button size="sm" variant="outline" onClick={() => { if (blocker) { setWhy(blocker); return; } vouch(u.id, k.skillId); toast('toast.vouched', { skill: skillName(s, k.skillId, lang) }); }}>{t('act.vouch')}</Button>) : null}
          </div>
        );
      })}
      {!isMe ? <p className="xs muted" style={{ margin: 0 }}>{t('profile.vouchExplain')}</p> : null}
      <Modal open={!!why} onClose={() => setWhy(null)} label={t('profile.cantVouch')}>
        <div className="stack"><h2 className="title">{t('profile.cantVouch')}</h2><p className="muted" style={{ margin: 0 }}>{why ? t(`profile.vouchBlock.${why}`, { n: RULES.vouch.maxPerDay, d: RULES.vouch.minAccountDays }) : ''}</p><Button block onClick={() => setWhy(null)}>{t('act.ok')}</Button></div>
      </Modal>
    </div>
  );
}

function PostsGrid({ userId, hasPitch }: { userId: string; hasPitch: boolean }) {
  const { t } = useT();
  const nav = useNavigate();
  const posts = useStore((s) => s.posts.filter((p) => p.authorId === userId));
  if (!posts.length && !hasPitch) return <div className="state"><h3>{t('profile.noPosts')}</h3></div>;
  return (
    <div className="posts-grid">
      {hasPitch ? <div className="tile"><span className="xbox" /><span className="pin"><Pin size={11} style={{ verticalAlign: -1 }} /> {t('profile.pitch')}</span><span className="dur"><Play size={12} fill="#fff" /> 0:45</span></div> : null}
      {posts.map((p) => <button key={p.id} type="button" className="tile" onClick={() => nav(`/post/${p.id}`)} aria-label={p.title ?? p.nodes?.[0]?.text}><span className="xbox" />{p.format === 'pronode' && !p.nodes?.[0].media ? <span className="label clamp-3" dir="auto" style={{ inset: 8 }}>{p.nodes?.[0].text}</span> : null}</button>)}
      {Array.from({ length: Math.max(0, 6 - posts.length - (hasPitch ? 1 : 0)) }, (_, i) => <div key={`e${i}`} className="tile" style={{ background: 'var(--bg-2)' }} />)}
    </div>
  );
}

function Activity({ userId }: { userId: string }) {
  const { t, ago } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const comments = s.comments.filter((c) => c.authorId === userId).slice(0, 5);
  const posts = s.posts.filter((p) => p.authorId === userId).slice(0, 5);
  const items = [...posts.map((p) => ({ at: p.createdAt, text: t('profile.actPosted'), link: `/post/${p.id}`, sub: p.title ?? p.nodes?.[0]?.text ?? '' })),
    ...comments.map((c) => ({ at: c.createdAt, text: t('profile.actCommented'), link: `/post/${c.postId}`, sub: c.text }))].sort((a, b) => b.at.localeCompare(a.at));
  if (!items.length) return <div className="state"><h3>{t('profile.noActivity')}</h3></div>;
  return <div>{items.map((it, i) => <button key={i} type="button" className="list-row tap" onClick={() => nav(it.link)}><div className="grow"><div className="small muted">{it.text} · {ago(it.at)}</div><div className="clamp-2" dir="auto">{it.sub}</div></div></button>)}</div>;
}

/** A verified recruiter can send an opportunity invitation (MS-02) to anyone not hiding their DOCV. */
function InviteToOpp({ user, onClose }: { user: User; onClose: () => void }) {
  const { t } = useT();
  const s = useStore((st) => st);
  const jobs = s.jobs.filter((j) => j.companyId === me(s).companyId && j.status === 'open');
  const [job, setJob] = useState(jobs[0]?.id ?? '');
  return (
    <Sheet open onClose={onClose} title={t('profile.inviteOpp')} footer={<Button block disabled={!job || !!user.hideFromSearch} onClick={() => { sendOppInvite(user.id, job); onClose(); }}>{t('act.invite')}</Button>}>
      <div className="stack">
        {user.hideFromSearch ? <Notice tone="amber">{t('profile.inviteHidden')}</Notice> : <p className="muted" style={{ margin: 0 }}>{t('profile.inviteBody', { name: user.firstName })}</p>}
        <div className="field"><label>{t('msg.forJob')}</label><div className="input"><select value={job} onChange={(e) => setJob(e.target.value)}>{jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}</select><ChevronDown size={18} /></div></div>
      </div>
    </Sheet>
  );
}

/* ---------------- PR-05 · Edit profile ---------------- */
const DAYS = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];
export function EditProfile() {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const u = me(s);
  const dv = docvOf(s, u.id) ?? emptyDocv(u.id);
  const [f, setF] = useState({
    firstName: u.firstName, lastName: u.lastName, headline: u.headline, signature: u.signature ?? '', specialisation: u.specialisation,
    status: u.status, city: u.city, hours: String(u.availability.hoursPerWeek), days: u.availability.days, from: u.availability.from,
    university: u.university ?? '', gradYear: String(u.gradYear ?? ''), about: dv.about,
  });
  const [banner, setBanner] = useState(dv.bannerKind);
  const [pitch, setPitch] = useState(dv.hasPitch);
  const [photo, setPhoto] = useState(dv.hasPhoto);
  const locked = u.verifiedStudent;
  const set = (k: keyof typeof f, v: string | string[]) => setF({ ...f, [k]: v });
  const valid = f.headline.length <= RULES.headlineMax && f.about.length <= RULES.aboutMax && f.firstName.trim() && f.lastName.trim();
  const save = () => {
    updateMe({ firstName: f.firstName, lastName: f.lastName, headline: f.headline, signature: f.signature, specialisation: f.specialisation, status: f.status as WorkStatus, city: f.city,
      availability: { hoursPerWeek: Number(f.hours) || 0, days: f.days, from: f.from }, university: f.university || undefined, gradYear: Number(f.gradYear) || undefined });
    updateAbout(f.about);
    setDocvFlag({ bannerKind: banner, hasPitch: pitch, hasPhoto: photo });
    toast('toast.saved'); nav('/me', { replace: true });
  };
  return (
    <Screen header={<Header close title={t('profile.edit')} fallback="/me" end={<button type="button" className="link" disabled={!valid} onClick={save} style={{ paddingInline: 12 }}>{t('act.save')}</button>} />}>
      <div className="banner" style={{ height: 130 }}>
        <div className="xbox" />
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
          <Seg value={banner} onChange={setBanner} label={t('profile.bannerType')} options={(['video', 'gif', 'image'] as const).map((k) => ({ value: k, label: t(`profile.bannerKind.${k}`) }))} />
        </div>
      </div>
      <div className="pad-x" style={{ marginTop: -40, position: 'relative' }}>
        <button type="button" style={{ position: 'relative', borderRadius: '50%', background: '#fff', padding: 4 }} onClick={() => setPhoto(true)} aria-label={t('profile.changePhoto')}>
          <Avatar user={u} size={88} badge={false} /><span className="add-badge" style={{ width: 32, height: 32, background: '#111' }}><Camera size={16} /></span>
        </button>
      </div>
      <div className="pad stack">
        <p className="xs muted" style={{ margin: 0 }}>{t('profile.bannerRules', { s: RULES.bannerVideo.seconds, mb: RULES.bannerVideo.mb })}</p>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="grow"><TextField label={t('onb.first')} value={f.firstName} onChange={(v) => set('firstName', v)} locked={locked} /></div>
          <div className="grow"><TextField label={t('onb.last')} value={f.lastName} onChange={(v) => set('lastName', v)} locked={locked} /></div>
        </div>
        {locked ? <div className="hint"><Lock size={12} style={{ verticalAlign: -1 }} /> {t('profile.nameLocked')}</div> : null}
        <TextField label={t('profile.headline')} value={f.headline} onChange={(v) => set('headline', v)} max={RULES.headlineMax} />
        <TextField label={t('profile.signature')} value={f.signature} onChange={(v) => set('signature', v)} max={80} />
        <TextField label={t('profile.specialisation')} value={f.specialisation} onChange={(v) => set('specialisation', v)} />
        <div className="field"><label>{t('profile.status')}</label><div className="input"><select value={f.status} onChange={(e) => set('status', e.target.value)}>{(['open', 'hiring', 'not_looking'] as const).map((k) => <option key={k} value={k}>{t(`workStatus.${k}`)}</option>)}</select><ChevronDown size={18} /></div><div className="hint">{t('profile.statusHint')}</div></div>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="grow"><TextField label={t('profile.location')} value={f.city} onChange={(v) => set('city', v)} /></div>
          <div className="grow"><TextField label={t('profile.from')} type="month" value={f.from} onChange={(v) => set('from', v)} /></div>
        </div>
        <TextField label={t('profile.hours')} value={f.hours} onChange={(v) => set('hours', v.replace(/\D/g, ''))} inputMode="numeric" />
        <div><div className="label mb-8">{t('profile.days')}</div><Chips wrap tight>{DAYS.map((d) => <Chip sm key={d} on={f.days.includes(d)} onClick={() => set('days', f.days.includes(d) ? f.days.filter((x) => x !== d) : [...f.days, d])}>{t(`days.${d}`)}</Chip>)}</Chips></div>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="grow"><TextField label={t('profile.university')} value={f.university} onChange={(v) => set('university', v)} locked={locked} /></div>
          <div style={{ width: 120 }}><TextField label={t('profile.gradYear')} value={f.gradYear} onChange={(v) => set('gradYear', v.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" /></div>
        </div>
        <div id="about"><TextField label={t('profile.sections.about')} value={f.about} onChange={(v) => set('about', v)} multiline rows={6} max={RULES.aboutMax} /></div>
        <div className="card soft between">
          <div><div className="bold">{t('profile.pitchVideo')}</div><div className="xs muted">{t('profile.pitchRules', { s: RULES.pitchVideo.seconds, mb: RULES.pitchVideo.mb })}</div></div>
          {pitch ? <Button size="sm" variant="danger" onClick={() => setPitch(false)}>{t('act.remove')}</Button> : <Button size="sm" variant="outline" onClick={() => setPitch(true)}>{t('act.add')}</Button>}
        </div>
      </div>
    </Screen>
  );
}

/* ---------------- PR-06 · Add / edit a DOCV section item (same form pattern for every section) ---------------- */
type FieldDef = { k: string; kind: 'text' | 'textarea' | 'month' | 'year' | 'org' | 'type' | 'skills' | 'current' | 'level' | 'spotKind'; req?: boolean; max?: number };
const FORMS: Record<ListKey, FieldDef[]> = {
  experience: [{ k: 'title', kind: 'text', req: true }, { k: 'type', kind: 'type' }, { k: 'org', kind: 'org', req: true }, { k: 'start', kind: 'month' }, { k: 'end', kind: 'month' }, { k: 'current', kind: 'current' }, { k: 'location', kind: 'text' }, { k: 'description', kind: 'textarea', max: 2000 }, { k: 'skills', kind: 'skills' }],
  education: [{ k: 'title', kind: 'text', req: true }, { k: 'org', kind: 'text' }, { k: 'start', kind: 'year' }, { k: 'end', kind: 'year' }, { k: 'detail', kind: 'text' }, { k: 'description', kind: 'textarea', max: 1000 }],
  licenses: [{ k: 'title', kind: 'text', req: true }, { k: 'org', kind: 'org' }, { k: 'start', kind: 'year' }, { k: 'detail', kind: 'text' }],
  projects: [{ k: 'title', kind: 'text', req: true }, { k: 'org', kind: 'text' }, { k: 'start', kind: 'year' }, { k: 'description', kind: 'textarea', max: 2000 }, { k: 'detail', kind: 'text' }, { k: 'skills', kind: 'skills' }],
  courses: [{ k: 'title', kind: 'text', req: true }, { k: 'org', kind: 'text' }, { k: 'start', kind: 'year' }],
  volunteering: [{ k: 'title', kind: 'text', req: true }, { k: 'org', kind: 'org' }, { k: 'start', kind: 'year' }, { k: 'end', kind: 'year' }, { k: 'current', kind: 'current' }, { k: 'description', kind: 'textarea', max: 1000 }],
  honors: [{ k: 'title', kind: 'text', req: true }, { k: 'org', kind: 'text' }, { k: 'start', kind: 'year' }, { k: 'description', kind: 'textarea', max: 1000 }],
  languages: [{ k: 'title', kind: 'text', req: true }, { k: 'level', kind: 'level' }],
  news: [{ k: 'title', kind: 'textarea', req: true, max: 200 }],
  spotlight: [{ k: 'title', kind: 'text', req: true }, { k: 'kind', kind: 'spotKind' }],
  recommendations: [],
};

export function SectionForm() {
  const { section = 'experience', itemId } = useParams();
  const key = section as ListKey;
  const { t, lang } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const dv = docvOf(s, meId(s));
  const existing = itemId && itemId !== 'new' ? dv?.sections[key]?.find((x) => x.id === itemId) : undefined;
  const [v, setV] = useState<SectionItem>(existing ?? { id: '', ...(key === 'news' ? { date: new Date().toISOString() } : {}) });
  const [orgOpen, setOrgOpen] = useState(false);
  const [del, setDel] = useState(false);
  const listMode = !itemId;
  const defs = FORMS[key] ?? [];
  const valid = defs.filter((d) => d.req).every((d) => String(v[d.k] ?? '').trim()) && !(key === 'spotlight' && !existing && (dv?.sections.spotlight.length ?? 0) >= RULES.spotlightMax);
  if (listMode) {
    // ✎ on a section → list of items to edit
    const items = dv?.sections[key] ?? [];
    return (
      <Screen header={<Header back title={t(`profile.sections.${key}`)} fallback="/me" end={key !== 'recommendations' ? <IconButton label={t('act.add')} onClick={() => nav(`/me/section/${key}/new`)}><Plus /></IconButton> : undefined} />}>
        <div className="pad stack-sm">
          {items.map((it, i) => (
            <div key={it.id} className="card row">
              <div className="grow"><div className="bold" dir="auto">{String(it.title)}</div><div className="small muted">{String(it.org ?? '')}</div></div>
              <IconButton label={t('act.moveUp')} disabled={i === 0} onClick={() => moveSectionItem(key, it.id, -1)}><ArrowUp size={16} /></IconButton>
              <IconButton label={t('act.moveDown')} disabled={i === items.length - 1} onClick={() => moveSectionItem(key, it.id, 1)}><ArrowDown size={16} /></IconButton>
              {key !== 'recommendations' ? <IconButton label={t('act.edit')} onClick={() => nav(`/me/section/${key}/${it.id}`)}><Pencil size={16} /></IconButton> : null}
              <IconButton label={t('act.delete')} onClick={() => { deleteSectionItem(key, it.id); toast('toast.deleted'); }} style={{ color: 'var(--red)' }}><Trash2 size={16} /></IconButton>
            </div>
          ))}
          {!items.length ? <p className="muted center">{t('profile.nothingYet')}</p> : null}
          {key === 'recommendations' ? <Notice tone="teal" icon={<Info size={18} />}>{t('profile.askRecommendation')}</Notice> : null}
        </div>
      </Screen>
    );
  }
  if (key === 'recommendations') {
    return (
      <Screen header={<Header close title={t('profile.askRec')} fallback="/me" />}>
        <div className="pad stack">
          <p className="muted" style={{ margin: 0 }}>{t('profile.askRecommendation')}</p>
          {myConnections(s).map((c) => { const u = userById(s, c.userId)!; return <button key={u.id} type="button" className="list-row tap no-line" onClick={() => { nav(`/chat/${ensureChat(u.id)}`); toast('toast.sentInMessage'); }}><Avatar user={u} size={40} /><div className="grow"><Name user={u} /><div className="small muted">{t(`rel.${c.relationship}`)}</div></div></button>; })}
        </div>
      </Screen>
    );
  }
  const companies = s.companies.filter((c) => c.status === 'approved' && matches(String(v.org ?? ''), c.name));
  return (
    <Screen header={<Header close title={t(existing ? 'profile.editItem' : 'profile.addItem', { s: t(`profile.sections.${key}`) })} fallback="/me"
      end={<button type="button" className="link" disabled={!valid} style={{ paddingInline: 12 }} onClick={() => { upsertSectionItem(key, v); toast('toast.saved'); nav('/me', { replace: true }); }}>{t('act.save')}</button>} />}>
      <div className="pad stack">
        {defs.map((d) => {
          const label = `${t(`profile.f.${key}.${d.k}`, {})}${d.req ? ' *' : ''}`;
          const val = String(v[d.k] ?? '');
          if (d.kind === 'type') return <div key={d.k}><div className="label mb-8">{label}</div><Chips tight>{(['internship', 'part_time', 'full_time', 'freelance', 'gig'] as const).map((ty) => <Chip key={ty} sm on={v.type === ty} onClick={() => setV({ ...v, type: ty })}>{t(`jobType.${ty}`)}</Chip>)}</Chips></div>;
          if (d.kind === 'current') return <Checkbox key={d.k} checked={!!v.current} onChange={(c) => setV({ ...v, current: c, end: c ? undefined : v.end })}>{t(`profile.f.${key}.current`)}</Checkbox>;
          if (d.kind === 'level') return <div key={d.k} className="field"><label>{label}</label><div className="input"><select value={val || 'professional'} onChange={(e) => setV({ ...v, level: e.target.value })}>{['native', 'professional', 'conversational', 'beginner'].map((l) => <option key={l} value={l}>{t(`level.${l}`)}</option>)}</select><ChevronDown size={18} /></div></div>;
          if (d.kind === 'spotKind') return <div key={d.k}><div className="label mb-8">{label}</div><Seg value={(v.kind as 'video' | 'image' | 'link') ?? 'video'} onChange={(k) => setV({ ...v, kind: k })} options={(['video', 'image', 'link'] as const).map((k) => ({ value: k, label: t(`profile.spot.${k}`) }))} /></div>;
          if (d.kind === 'skills') return (
            <div key={d.k}><div className="label mb-8">{label}</div>
              <Chips wrap tight>{s.settings.skills.slice(0, 18).map((sk) => { const on = Array.isArray(v.skills) && (v.skills as string[]).includes(sk.id); return <Chip sm key={sk.id} on={on} onClick={() => setV({ ...v, skills: on ? (v.skills as string[]).filter((x) => x !== sk.id) : [...((v.skills as string[]) ?? []), sk.id] })}>{lang === 'ar' ? sk.nameAr : sk.name}{on ? ' ×' : ''}</Chip>; })}</Chips>
              <div className="hint mt-8">{t('profile.skillsBecomeCats')}</div></div>
          );
          if (d.kind === 'org') return (
            <div key={d.k} style={{ position: 'relative' }}>
              <TextField label={label} value={val} onChange={(x) => { setV({ ...v, org: x }); setOrgOpen(true); }} prefix={<Search size={16} />} />
              {orgOpen && val && companies.length ? (
                <div className="card" style={{ position: 'absolute', zIndex: 3, insetInline: 0, padding: 4, boxShadow: 'var(--shadow-lg)' }}>
                  {companies.slice(0, 4).map((c) => <button key={c.id} type="button" className="list-row tap no-line" style={{ minHeight: 52 }} onClick={() => { setV({ ...v, org: c.name }); setOrgOpen(false); }}><CompanyLogo company={c} size={32} /><span className="grow bold">{c.name}</span><span className="tag gold">{t('badge.l3')}</span></button>)}
                </div>
              ) : null}
            </div>
          );
          return <TextField key={d.k} label={label} value={val} onChange={(x) => setV({ ...v, [d.k]: x })} multiline={d.kind === 'textarea'} rows={d.kind === 'textarea' ? 4 : undefined}
            type={d.kind === 'month' ? 'month' : 'text'} inputMode={d.kind === 'year' ? 'numeric' : undefined} max={d.max} placeholder={t(`profile.ph.${d.k}`, {})} />;
        })}
        {['experience', 'projects', 'licenses'].includes(key) ? <Button variant="secondary" onClick={() => toast('toast.saved')}><Plus size={18} />{t('profile.addMedia')}</Button> : null}
        {existing ? <Button variant="danger" onClick={() => setDel(true)}><Trash2 size={18} />{t('act.delete')}</Button> : null}
      </div>
      <Modal open={del} onClose={() => setDel(false)} label={t('act.delete')}>
        <div className="stack"><h2 className="title">{t('profile.deleteItem')}</h2><div className="row"><Button variant="secondary" block onClick={() => setDel(false)}>{t('act.cancel')}</Button><Button variant="danger-fill" block onClick={() => { deleteSectionItem(key, existing!.id); toast('toast.deleted'); nav('/me', { replace: true }); }}>{t('act.delete')}</Button></div></div>
      </Modal>
    </Screen>
  );
}

/* ---------------- Skills editor (max 30, shared list, suggest new) ---------------- */
export function SkillsEditor() {
  const { t, lang } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const u = me(s);
  const [sel, setSel] = useState(u.skills.map((k) => k.skillId));
  const [qtext, setQ] = useState('');
  const [suggest, setSuggest] = useState('');
  const list = useMemo(() => s.settings.skills.filter((sk) => matches(qtext, sk.name, sk.nameAr)), [s.settings.skills, qtext]);
  return (
    <Screen header={<Header close title={t('profile.sections.skills')} fallback="/me" end={<button type="button" className="link" style={{ paddingInline: 12 }} onClick={() => { setSkills(sel); toast('toast.saved'); nav('/me', { replace: true }); }}>{t('act.save')}</button>} />}>
      <div className="pad stack">
        <div className="between"><span className="small muted">{t('profile.skillsCount', { n: sel.length, max: RULES.skillsMax })}</span></div>
        <div className="row-sm wrap">{sel.map((id) => <Chip key={id} on sm onClick={() => setSel(sel.filter((x) => x !== id))}>{skillName(s, id, lang)} ×</Chip>)}</div>
        <div className="searchbox"><Search size={18} /><input aria-label={t('profile.searchSkills')} placeholder={t('profile.searchSkills')} value={qtext} onChange={(e) => setQ(e.target.value)} dir="auto" /></div>
        <div className="row-sm wrap">{list.filter((sk) => !sel.includes(sk.id)).map((sk) => <Chip key={sk.id} sm onClick={() => sel.length < RULES.skillsMax ? setSel([...sel, sk.id]) : toast('toast.limit', undefined, 'error')}>{lang === 'ar' ? sk.nameAr : sk.name} +</Chip>)}</div>
        <p className="xs muted" style={{ margin: 0 }}>{t('profile.sharedList')}</p>
        <div className="card soft stack-sm"><div className="bold">{t('profile.suggestTitle')}</div>
          <div className="row"><div className="grow"><TextField value={suggest} onChange={setSuggest} placeholder={t('profile.suggestPh')} /></div><Button size="md" variant="outline" disabled={!suggest.trim()} onClick={() => { suggestSkill(suggest.trim()); setSuggest(''); toast('profile.suggested'); }}>{t('act.send')}</Button></div>
          <div className="xs muted">{t('profile.suggestNote')}</div></div>
      </div>
    </Screen>
  );
}

export const _unused = { X, Switch };
