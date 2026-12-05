import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Bell, Briefcase, CalendarClock, ChevronDown, Hash, Image as ImageIcon, Megaphone, MessageSquare, MoreHorizontal, Network as NetIcon, Play, Plus, Settings, ShieldCheck, Sparkles, Trash2, UserPlus, Video, X, AtSign, Globe, Users, CheckCheck, BookOpen, FileText, BarChart3 } from 'lucide-react';
import { useT } from '@/i18n';
import { toast, update, useStore, type State } from '@/store/store';
import { actingAsCompany, authorOf, companyById, companyVerified, fullName, isConnected, isFollowing, isRecruiterPersona, me, meId, myCompany, pendingSentTo, userById } from '@/lib/selectors';
import { matchScore } from '@/lib/match';
import { RULES, hoursSince } from '@/lib/rules';
import { addComment, createPost, editPostNode, follow, markAllRead, markNotifRead, toggleCommentLike } from '@/store/actions';
import type { Bloom, Comment, Notif, Post, ProNodeItem } from '@/types';
import { Avatar, CompanyLogo, Name, type BloomRing } from '@/components/Avatar';
import { DataState, useLoad } from '@/components/DataState';
import { Header, Screen, TabScreen } from '@/components/Layout';
import { AuthorHead, NodeExtras, PostActions, PostCard, PostMenu, RichText } from '@/components/Post';
import { MatchRing } from '@/components/Opp';
import { Button, CharRing, Chip, Chips, IconButton, Notice, Placeholder, Seg, Switch, TextField } from '@/components/ui';
import { useSheets } from '@/components/Overlays';
import { JobForm, EventForm } from '../workspace/Workspace';

/* ---------------- Blooms tray (shared by Home + RW-01) ---------------- */
export function bloomGroups(s: State) {
  const fresh = s.blooms.filter((b) => hoursSince(b.createdAt) < RULES.bloom.hours && !s.blocked.includes(b.authorId));
  const byAuthor = new Map<string, Bloom[]>();
  fresh.forEach((b) => byAuthor.set(b.authorId, [...(byAuthor.get(b.authorId) ?? []), b]));
  const mine = byAuthor.get(meId(s)) ?? [];
  byAuthor.delete(meId(s));
  const groups = [...byAuthor.entries()].map(([authorId, list]) => {
    const unseen = list.filter((b) => !b.seen).length;
    const builds = s.blooms.filter((b) => b.authorId === authorId && b.type === 'build').length;
    return { authorId, kind: list[0].authorKind, list: list.sort((a, b) => a.createdAt.localeCompare(b.createdAt)), unseen,
      streak: builds >= 1 && authorId === 'u_ahmed_said', viewOnce: list.some((b) => b.viewOnce && !b.seen) };
  }).sort((a, b) => (b.unseen > 0 ? 1 : 0) - (a.unseen > 0 ? 1 : 0));
  return { mine, groups };
}

export function BloomTray({ empty }: { empty?: boolean }) {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const bg = bloomGroups(s);
  const mine = empty ? [] : bg.mine;
  const groups = empty ? [] : bg.groups;
  const live = s.settings.features.liveEvents && !empty ? s.events.filter((e) => e.live) : [];
  const user = me(s);
  if (!s.settings.features.blooms) return null;
  return (
    <div className="tray" role="list" aria-label={t('home.blooms')}>
      <div className="tray-item" role="listitem">
        <button type="button" onClick={() => nav(mine.length ? `/bloom/${user.id}` : '/bloom/new')} aria-label={t('home.yourBloom')}>
          <Avatar user={user} size={64} badge={false} add={mine.length === 0} ring={mine.length ? { count: mine.length, newCount: 0 } : undefined} />
        </button>
        <span className="name">{t('home.yourBloom')}</span>
        {mine.length ? <button type="button" className="xs teal bold" onClick={() => nav('/bloom/new')}>+ {t('act.add')}</button> : null}
      </div>
      {groups.length === 0 && live.length === 0 ? <p className="small muted tray-hint">{t('home.empty.bloomHint')}</p> : null}
      {live.slice(0, 1).map((e) => (
        <button key={e.id} type="button" className="tray-item" role="listitem" onClick={() => nav(`/live/${e.id}`)} aria-label={`${e.title}, ${t('a11y.live')}`}>
          <Avatar size={64} badge={false} hue={0} ring={{ count: 0, newCount: 0, live: true }} />
          <span className="name">{e.title.split(':')[0]}</span>
        </button>
      ))}
      {groups.map((g) => {
        const author = authorOf(s, g.authorId, g.kind);
        const ring: BloomRing = { count: g.list.length, newCount: g.unseen, streak: g.streak, viewOnce: g.viewOnce, allSeen: g.unseen === 0 };
        const label = g.kind === 'company' ? companyById(s, g.authorId)?.name : (author as ReturnType<typeof userById>)?.firstName;
        return (
          <button key={g.authorId} type="button" className="tray-item" role="listitem" onClick={() => nav(`/bloom/${g.authorId}`)}>
            {g.kind === 'company' ? <CompanyLogo company={companyById(s, g.authorId)} size={64} badge={false} ring={ring} />
              : <Avatar user={userById(s, g.authorId)} size={64} badge={false} ring={ring} />}
            <span className="name">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- HM-01 · Home feed ---------------- */
type FeedChip = 'forYou' | 'following' | 'studentWork' | 'jobAlerts' | 'longReads' | 'videos';
type FeedItem = { kind: 'post'; post: Post; label?: string } | { kind: 'job'; jobId: string } | { kind: 'people' } | { kind: 'announcement' };

/** v1 feed: network posts from the last 72h newest first; every 5 posts mix in an opportunity, a person or a popular post;
 *  then a simple score (newer + more likes/comments + same university). No machine learning. */
export function buildFeed(s: State, chip: FeedChip): FeedItem[] {
  const u = me(s);
  const network = new Set([...s.following, ...s.connections.map((c) => c.userId)]);
  const visible = s.posts.filter((p) => !s.hiddenAuthors.includes(p.authorId) && !s.blocked.includes(p.authorId) && !s.notInterested.includes(p.id));
  const score = (p: Post) => -hoursSince(p.createdAt) / 6 + Math.log10(1 + p.likes + p.comments * 2) * 3 + (p.university && p.university === u.university ? 2 : 0);
  let list: Post[];
  switch (chip) {
    case 'following': list = visible.filter((p) => network.has(p.authorId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)); break;
    case 'studentWork': list = visible.filter((p) => p.studentWork).sort((a, b) => score(b) - score(a)); break;
    case 'jobAlerts': list = visible.filter((p) => p.authorKind === 'company' || /#Jobs|hiring|graduate roles/i.test(p.nodes?.map((n) => n.text).join(' ') ?? '')); break;
    case 'longReads': list = visible.filter((p) => p.format === 'long'); break;
    case 'videos': list = visible.filter((p) => p.format === 'video' || p.nodes?.some((n) => n.media === 'video')); break;
    default: {
      const recent = visible.filter((p) => network.has(p.authorId) && hoursSince(p.createdAt) <= 72 || p.authorId === u.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const rest = visible.filter((p) => !recent.includes(p)).sort((a, b) => score(b) - score(a));
      list = [...recent, ...rest];
    }
  }
  const items: FeedItem[] = [];
  if (chip === 'forYou' && s.settings.announcement?.active) items.push({ kind: 'announcement' });
  const jobs = s.jobs.filter((j) => j.status === 'open' && !j.hiddenByReports && !s.applications.some((a) => a.jobId === j.id && a.userId === u.id))
    .map((j) => ({ j, m: matchScore(s, j, u).score })).sort((a, b) => b.m - a.m);
  const popular = visible.filter((p) => p.university && p.university === u.university).sort((a, b) => b.likes - a.likes)[0];
  const mixOrder: ('job' | 'people' | 'popular')[] = s.viewProfile === 'job_seeker' ? ['job', 'job', 'people'] : s.viewProfile === 'employee' ? ['people', 'job', 'popular'] : ['job', 'people', 'popular'];
  let mix = 0;
  list.forEach((p, i) => {
    items.push({ kind: 'post', post: p });
    if (chip === 'forYou' && (i + 1) % 5 === 0) {
      const k = mixOrder[mix % mixOrder.length]; mix++;
      if (k === 'job' && jobs[mix]) items.push({ kind: 'job', jobId: jobs[mix].j.id });
      else if (k === 'people') items.push({ kind: 'people' });
      else if (popular) items.push({ kind: 'post', post: popular, label: 'popular' });
    }
  });
  if (chip === 'jobAlerts') jobs.slice(0, 3).forEach(({ j }) => items.push({ kind: 'job', jobId: j.id }));
  return items;
}

function MatchedInline({ jobId }: { jobId: string }) {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const job = s.jobs.find((j) => j.id === jobId)!;
  const co = companyById(s, job.companyId);
  const m = matchScore(s, job, me(s)).score;
  return (
    <div className="pad" style={{ background: 'var(--bg)' }}>
      <div className="overline mb-8"><Sparkles size={12} style={{ verticalAlign: -1 }} /> {t('home.matchedOpp')}</div>
      <button type="button" className="card tap row" onClick={() => nav(`/job/${job.id}`)}>
        <CompanyLogo company={co} size={48} />
        <div className="grow"><div className="bold">{job.title}</div><div className="small muted">{co?.name} · {t(`jobType.${job.type}`)}</div></div>
        <MatchRing value={m} size={52} label="" />
      </button>
    </div>
  );
}

function SuggestedPeople() {
  const { t } = useT();
  const nav = useNavigate();
  const sheets = useSheets();
  const s = useStore((st) => st);
  const people = s.users.filter((u) => u.id !== meId(s) && !isConnected(s, u.id) && !s.blocked.includes(u.id) && !u.hideFromSearch).slice(0, 6);
  return (
    <div style={{ background: 'var(--bg)', paddingTop: 14 }}>
      <div className="between pad-x"><div className="overline">{t('home.suggested')}</div><button type="button" className="link small" onClick={() => nav('/network/suggested')}>{t('act.seeAll')}</button></div>
      <div className="hscroll">
        {people.map((u) => {
          const rec = !!u.companyId;
          const requested = pendingSentTo(s, u.id);
          return (
            <div key={u.id} className="person-card" style={{ width: 150 }}>
              <button type="button" onClick={() => nav(`/u/${u.username}`)}><Avatar user={u} size={56} /></button>
              <Name user={u} /><div className="xs muted clamp-2" style={{ minHeight: 32 }}>{u.headline}</div>
              {rec ? <Button size="sm" variant={isFollowing(s, u.id) ? 'secondary' : 'outline'} onClick={() => { follow(u.id); toast('toast.followed', { name: u.firstName }); }}>{isFollowing(s, u.id) ? t('act.following') : t('act.follow')}</Button>
                : <Button size="sm" disabled={requested} onClick={() => sheets.open({ type: 'connect', userId: u.id })}>{requested ? t('act.requested') : t('act.connect')}</Button>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Announcement() {
  const { t } = useT();
  const a = useStore((s) => s.settings.announcement);
  if (!a?.active) return null;
  return (
    <div className="pad" style={{ background: 'var(--bg)' }}>
      <div className="notice teal" role="note"><Megaphone size={18} />
        <div className="grow"><div className="bold">{t('home.fromProNet')}</div><div dir="auto">{a.text}</div></div>
        <IconButton label={t('nav.close')} onClick={() => update((d) => { if (d.settings.announcement) d.settings.announcement.active = false; })} style={{ width: 32, height: 32 }}><X size={16} /></IconButton>
      </div>
    </div>
  );
}

/* ---------------- EMPTY-HM · Home for a new user ---------------- */
function HomeEmpty() {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const people = s.users.filter((u) => u.id !== meId(s) && !u.companyId && !isConnected(s, u.id) && !s.blocked.includes(u.id) && !u.hideFromSearch).slice(0, 6);
  const trending = [...s.posts].filter((p) => !s.blocked.includes(p.authorId)).sort((a, b) => b.likes - a.likes).slice(0, 2);
  return (
    <div className="feed">
      <div className="pad" style={{ background: 'var(--bg)' }}>
        <div className="card teal-soft stack-sm">
          <div className="row"><Avatar user={me(s)} size={44} />
            <div className="grow"><div className="bold teal-ink">{t('home.empty.firstTitle')}</div><div className="small">{t('home.empty.firstBody')}</div></div></div>
          <Button block onClick={() => nav('/compose')}>{t('home.empty.write')}</Button>
        </div>
      </div>
      <div style={{ background: 'var(--bg)', paddingTop: 8 }}>
        <div className="between pad-x"><h2 className="subtitle">{t('home.empty.people')}</h2><button type="button" className="link small" onClick={() => nav('/network/suggested')}>{t('act.seeAll')}</button></div>
        <div className="hscroll">
          {people.map((u) => (
            <div key={u.id} className="person-card" style={{ width: 132 }}>
              <button type="button" onClick={() => nav(`/u/${u.username}`)}><Avatar user={u} size={56} /></button>
              <Name user={u} /><div className="xs muted clamp-1">{u.specialisation ?? u.headline}</div>
              <Button size="sm" variant={isFollowing(s, u.id) ? 'secondary' : 'primary'} onClick={() => { follow(u.id); toast('toast.followed', { name: u.firstName }); }}>{isFollowing(s, u.id) ? t('act.following') : t('act.follow')}</Button>
            </div>
          ))}
        </div>
      </div>
      <div style={{ background: 'var(--bg)' }}>
        <h2 className="subtitle pad-x" style={{ paddingTop: 12 }}>{t('home.empty.trending')}</h2>
        {trending.map((p) => <PostCard key={p.id} post={p} />)}
      </div>
    </div>
  );
}

export function Home() {
  const { t } = useT();
  const s = useStore((st) => st);
  const [chip, setChip] = useState<FeedChip>(s.viewProfile === 'job_seeker' ? 'jobAlerts' : 'forYou');
  const q = useLoad(`feed-${chip}`);
  const items = useMemo(() => buildFeed(s, chip), [s, chip]);
  const chips: FeedChip[] = ['forYou', 'following', 'studentWork', 'jobAlerts', 'longReads', 'videos'];
  // A brand-new account (follows nobody yet) — or the "empty" state forced from the prototype panel — gets EMPTY-HM.
  const newUser = q.forceEmpty || (s.following.length === 0 && s.connections.length === 0 && !s.posts.some((p) => p.authorId === meId(s)));
  return (
    <TabScreen placeholder={t('search.home')}>
      <BloomTray empty={newUser} />
      {newUser ? null : <Chips label={t('home.filters')}>{chips.map((c) => <Chip key={c} on={chip === c} onClick={() => setChip(c)}>{t(`home.chips.${c}`)}</Chip>)}</Chips>}
      <div style={{ background: 'var(--band)' }}>
        <DataState q={q} skeleton="feed" empty={newUser || (chip !== 'forYou' && items.filter((i) => i.kind === 'post').length === 0)}
          emptyNode={newUser ? <HomeEmpty /> : undefined} emptyIcon={<NetIcon />} emptyTitle={t('home.emptyTitle')} emptyBody={t('home.emptyBody')}>
          <div className="feed">
            {items.map((it, i) => it.kind === 'announcement' ? <Announcement key="ann" />
              : it.kind === 'job' ? <MatchedInline key={`j${i}`} jobId={it.jobId} />
              : it.kind === 'people' ? <SuggestedPeople key={`pp${i}`} />
              : (
                <div key={`${it.post.id}${i}`}>
                  {it.label ? <div className="overline pad-x" style={{ background: 'var(--bg)', paddingTop: 12 }}>{t('home.popularAt', { u: me(s).university ?? '' })}</div> : null}
                  <PostCard post={it.post} />
                </div>
              ))}
          </div>
        </DataState>
      </div>
    </TabScreen>
  );
}

/* ---------------- HM-02 / HM-05 · Post detail ---------------- */
export function PostDetail() {
  const { id } = useParams();
  const post = useStore((s) => s.posts.find((p) => p.id === id));
  const q = useLoad(`post-${id}`);
  const { t } = useT();
  if (!post) return <Screen header={<Header back title={t('post.notFound')} />}><DataState q={q} empty emptyTitle={t('post.notFound')}><span /></DataState></Screen>;
  return post.format === 'long' ? <LongPost post={post} /> : <Thread post={post} />;
}

function Thread({ post }: { post: Post }) {
  const { t } = useT();
  const nav = useNavigate();
  const [menu, setMenu] = useState(false);
  const author = useStore((s) => authorOf(s, post.authorId, post.authorKind));
  const isCo = post.authorKind === 'company';
  const nodes = post.nodes ?? [{ text: post.caption ?? '', media: 'video' as const }];
  const [showAll, setShowAll] = useState(nodes.length <= 3);
  const visibleNodes = showAll ? nodes : nodes.slice(0, 3);
  const q = useLoad(`thread-${post.id}`);
  const [replyTo, setReplyTo] = useState<string | undefined>();
  return (
    <Screen header={<Header back title={post.format === 'video' ? t('post.verticalVideo') : t('post.threadTitle')} end={<IconButton label={t('nav.more')} onClick={() => setMenu(true)}><MoreHorizontal /></IconButton>} />}
      footer={<CommentComposer postId={post.id} replyTo={replyTo} onDone={() => setReplyTo(undefined)} />}>
      <DataState q={q} skeleton="feed">
        {visibleNodes.map((n, i) => (
          <div key={i} className={`node ${i === visibleNodes.length - 1 ? 'last' : ''}`}>
            <div className="rail">{isCo ? <CompanyLogo company={author as never} size={44} /> : <Avatar user={author as never} size={44} />}</div>
            <div style={{ minWidth: 0, paddingBottom: 14 }}>
              <div className="row-sm wrap">
                <span className="bold">{isCo ? (author as { name: string })?.name : fullName(author as never)}</span>
                {!isCo ? <span className="small muted"><bdi>@{(author as { username: string })?.username}</bdi></span> : null}
                {nodes.length > 1 ? <span className="node-counter"><bdi>{i + 1} / {nodes.length}</bdi></span> : null}
              </div>
              <div style={{ marginInline: -16 }}><RichText text={n.text} /></div>
              {n.media ? <Placeholder ratio={n.media === 'video' || post.format === 'video' ? 'r9x16' : 'r16x10'} label={n.media === 'video' ? t('post.video') : t('post.imageCarousel', { i: 1, n: n.mediaCount ?? 1 })} style={{ borderRadius: 12, marginTop: 10 }}>
                {n.media === 'video' ? <span className="corner tag dark"><Play size={12} /></span> : null}</Placeholder> : null}
              <div style={{ marginInline: -16 }}><NodeExtras post={post} idx={showAll ? i : i} /></div>
            </div>
          </div>
        ))}
        {!showAll ? <button type="button" className="link pad-x" style={{ paddingInlineStart: 70 }} onClick={() => setShowAll(true)}>{t('post.moreNodes', { n: nodes.length - 3 })}</button> : null}
        {post.editedAt ? <div className="edited pad-x" style={{ paddingInlineStart: 70 }}>{t('post.edited')}</div> : null}
        {post.jobId ? <div className="pad"><Button block onClick={() => nav(`/job/${post.jobId}?apply=1`)}>{t('opp.apply')}</Button></div> : null}
        <PostActions post={post} />
        <div className="band" />
        <Comments postId={post.id} onReply={setReplyTo} />
      </DataState>
      {menu ? <PostMenu post={post} onClose={() => setMenu(false)} onEdit={() => nav(`/compose?edit=${post.id}`)} /> : null}
    </Screen>
  );
}

function LongPost({ post }: { post: Post }) {
  const { t } = useT();
  const [progress, setProgress] = useState(0);
  const [menu, setMenu] = useState(false);
  const q = useLoad(`long-${post.id}`);
  const blocks = (post.body ?? '').split('\n\n');
  return (
    <div className="screen">
      <Header back end={<IconButton label={t('nav.more')} onClick={() => setMenu(true)}><MoreHorizontal /></IconButton>} />
      <div className="read-progress" aria-hidden><i style={{ width: `${progress}%` }} /></div>
      <main className="body" onScroll={(e) => { const el = e.currentTarget; setProgress(Math.min(100, (el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)) * 100)); }}>
        <DataState q={q} skeleton="detail">
          <div style={{ paddingTop: 4 }}><AuthorHead post={post} /></div>
          <article className="pad stack">
            <h1 className="title-lg" dir="auto">{post.title}</h1>
            <div className="small muted">{t('post.longTag', { n: post.readMinutes ?? 1 })}</div>
          </article>
          {post.hasCover ? <Placeholder label={t('post.cover')} /> : null}
          <div className="pad stack" dir="auto">
            {blocks.map((b, i) => b.startsWith('## ') ? <h2 key={i} className="title" style={{ marginTop: 8 }}>{b.slice(3).split('\n')[0]}{b.includes('\n') ? <p className="post-text" style={{ padding: 0, fontWeight: 400, fontSize: 17, lineHeight: '27px', marginTop: 8 }}>{b.split('\n').slice(1).join('\n')}</p> : null}</h2>
              : <p key={i} style={{ margin: 0, fontSize: 17, lineHeight: '27px' }}>{b}</p>)}
          </div>
          <div className="band" />
          <LongComments postId={post.id} />
        </DataState>
      </main>
      <div style={{ borderTop: '1px solid var(--line)' }}><PostActions post={post} /></div>
      {menu ? <PostMenu post={post} onClose={() => setMenu(false)} /> : null}
    </div>
  );
}

/* Comments: max 1,250 chars, one level of replies, "Top" (most liked + from connections) by default. */
function LongComments({ postId }: { postId: string }) {
  const [replyTo, setReplyTo] = useState<string | undefined>();
  return <><Comments postId={postId} onReply={setReplyTo} /><div className="pad"><CommentComposer postId={postId} replyTo={replyTo} onDone={() => setReplyTo(undefined)} /></div></>;
}

function Comments({ postId, onReply }: { postId: string; onReply: (id: string) => void }) {
  const { t, ago } = useT();
  const s = useStore((st) => st);
  const sheets = useSheets();
  const [sort, setSort] = useState<'top' | 'latest'>('top');
  const all = s.comments.filter((c) => c.postId === postId && !s.blocked.includes(c.authorId));
  const top = all.filter((c) => !c.parentId);
  const rank = (c: Comment) => c.likes + (isConnected(s, c.authorId) ? 20 : 0);
  const sorted = [...top].sort((a, b) => (sort === 'top' ? rank(b) - rank(a) : b.createdAt.localeCompare(a.createdAt)));
  const post = s.posts.find((p) => p.id === postId)!;
  const one = (c: Comment, reply = false) => {
    const u = userById(s, c.authorId);
    return (
      <div key={c.id} className={`comment ${reply ? 'reply' : ''}`}>
        <Avatar user={u} size={36} />
        <div>
          <div className="bubble">
            <div className="between"><span className="small"><Name user={u} /></span><span className="xs muted">{ago(c.createdAt)}</span></div>
            <div dir="auto" style={{ whiteSpace: 'pre-wrap' }}>{c.text}</div>
          </div>
          <div className="row-sm xs muted" style={{ paddingInlineStart: 8, marginTop: 2 }}>
            <button type="button" className={c.liked ? 'teal bold' : ''} style={{ minHeight: 32 }} onClick={() => toggleCommentLike(c.id)}>{t('post.like')}{c.likes ? ` · ${c.likes}` : ''}</button>
            {!reply ? <button type="button" style={{ minHeight: 32 }} onClick={() => onReply(c.id)}>{t('post.reply')}</button> : null}
            <button type="button" style={{ minHeight: 32 }} onClick={() => sheets.open({ type: 'report', target: 'comment', id: c.id, preview: c.text })}>{t('act.report')}</button>
          </div>
        </div>
      </div>
    );
  };
  return (
    <section aria-label={t('post.commentsTitle')}>
      <div className="between pad-x" style={{ paddingTop: 14 }}>
        <h2 className="subtitle">{t('post.commentsTitle')} · {post.comments}</h2>
        <div className="row-sm"><Chip sm on={sort === 'top'} onClick={() => setSort('top')}>{t('post.top')}</Chip><Chip sm on={sort === 'latest'} onClick={() => setSort('latest')}>{t('post.latest')}</Chip></div>
      </div>
      {sorted.length === 0 ? <p className="pad muted small center">{t('post.noComments')}</p> : null}
      {sorted.map((c) => <div key={c.id}>{one(c)}{all.filter((r) => r.parentId === c.id).map((r) => one(r, true))}</div>)}
      <div style={{ height: 16 }} />
    </section>
  );
}

function CommentComposer({ postId, replyTo, onDone }: { postId: string; replyTo?: string; onDone: () => void }) {
  const { t } = useT();
  const user = useStore(me);
  const replyUser = useStore((s) => { const c = s.comments.find((x) => x.id === replyTo); return c ? userById(s, c.authorId) : undefined; });
  const [text, setText] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const send = () => {
    if (!text.trim()) return;
    const r = addComment(postId, text.trim(), replyTo);
    if (!r.ok) { setErr(t('post.bannedWords')); return; }
    setText(''); setErr(null); onDone();
  };
  return (
    <div className="stack-sm" style={{ margin: -4 }}>
      {replyUser ? <div className="between xs muted">{t('post.replyingTo', { name: replyUser.firstName })}<button type="button" className="link" style={{ minHeight: 24 }} onClick={onDone}>{t('act.cancel')}</button></div> : null}
      {err ? <div className="hint error">{err}</div> : null}
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <Avatar user={user} size={36} badge={false} />
        <div className="input grow" style={{ minHeight: 44, borderRadius: 22, background: 'var(--bg-2)', borderColor: 'transparent' }}>
          <textarea aria-label={t('post.addComment')} placeholder={t('post.addComment')} value={text} maxLength={RULES.commentMax} rows={1} style={{ minHeight: 22, padding: '10px 0' }} onChange={(e) => setText(e.target.value)} dir="auto" />
        </div>
        <Button size="sm" disabled={!text.trim()} onClick={send}>{t('act.send')}</Button>
      </div>
      {text.length > RULES.commentMax - 150 ? <div className="counter">{t('units.chars', { n: text.length, max: RULES.commentMax })}</div> : null}
    </div>
  );
}

/* ---------------- HM-03 · Create post (+ RW-02 tabs for recruiters) ---------------- */
type Format = 'pronode' | 'long' | 'video';
function qualityOf(texts: string[], hasMedia: boolean) {
  const all = texts.join(' ');
  let q = 0;
  if (all.length > 80) q += 35; if (all.length > 200) q += 15;
  if (hasMedia) q += 20; if (/\?/.test(all)) q += 15; if (/#\w/.test(all)) q += 10; if (/@\w/.test(all)) q += 5;
  return Math.min(100, q);
}

export function Compose() {
  const { t, num } = useT();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const s = useStore((st) => st);
  const recruiter = isRecruiterPersona(s);
  const verified = companyVerified(s);
  const company = myCompany(s);
  const editPost = params.get('edit') ? s.posts.find((p) => p.id === params.get('edit')) : undefined;
  const [tab, setTab] = useState<'post' | 'job' | 'event'>((params.get('tab') as 'job' | 'event') ?? 'post');
  const [asCompany, setAsCompany] = useState(actingAsCompany(s) && verified);
  const [format, setFormat] = useState<Format>((params.get('format') as Format) ?? 'pronode');
  const [nodes, setNodes] = useState<ProNodeItem[]>(editPost?.nodes ?? [{ text: '' }]);
  const [title, setTitle] = useState(''); const [body, setBody] = useState(''); const [cover, setCover] = useState(false);
  const [videoSec, setVideoSec] = useState(0); const [caption, setCaption] = useState(''); const [jobId, setJobId] = useState('');
  const [vis, setVis] = useState<'anyone' | 'connections'>('anyone');
  const [err, setErr] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const companyJobs = s.jobs.filter((j) => j.companyId === company?.id && j.status === 'open');

  const texts = format === 'pronode' ? nodes.map((n) => n.text) : format === 'long' ? [title, body] : [caption];
  const quality = qualityOf(texts, nodes.some((n) => n.media) || cover || videoSec > 0);
  const canPost = format === 'pronode' ? nodes.every((n) => n.text.trim().length > 0 && (!n.poll || n.poll.options.filter((o) => o.label.trim()).length >= 2))
    : format === 'long' ? title.trim().length > 3 && body.length >= RULES.longPost.min && body.length <= RULES.longPost.max
    : videoSec > 0 && videoSec <= RULES.video.seconds;

  const setNode = (i: number, patch: Partial<ProNodeItem>) => setNodes(nodes.map((n, k) => (k === i ? { ...n, ...patch } : n)));
  const insert = (ch: string) => { if (format === 'pronode') setNode(active, { text: (nodes[active].text + ` ${ch}`).slice(0, RULES.pronode.chars) }); else if (format === 'long') setBody(body + ` ${ch}`); else setCaption(caption + ` ${ch}`); };
  const submit = () => {
    if (editPost) { editPostNode(editPost.id, nodes); toast('toast.saved'); nav(-1); return; }
    const r = createPost({ format, nodes: format === 'pronode' ? nodes : undefined, title, body, hasCover: cover, asCompany, visibility: vis, videoSeconds: videoSec || undefined, caption, jobId: jobId || undefined });
    if (!r.ok) { setErr(t(`compose.err.${r.error}`)); return; }
    toast('toast.posted'); nav('/home', { replace: true });
  };

  const header = <Header close title={editPost ? t('compose.editTitle') : recruiter ? t('compose.create') : t('compose.title')}
    end={tab === 'post' ? <Button size="sm" disabled={!canPost} onClick={submit} style={{ marginInlineEnd: 8 }}>{editPost ? t('act.save') : t('compose.post')}</Button> : undefined} />;

  return (
    <Screen header={header}>
      {recruiter && !editPost ? <div className="pad-x" style={{ paddingTop: 12 }}><Seg value={tab} onChange={setTab} options={[{ value: 'post', label: t('compose.tabPost') }, { value: 'job', label: t('compose.tabJob') }, { value: 'event', label: t('compose.tabEvent') }]} /></div> : null}
      {tab === 'job' ? <JobForm /> : tab === 'event' ? <EventForm /> : (
        <div className="pad stack">
          <div className="row">
            {asCompany ? <CompanyLogo company={company} size={48} /> : <Avatar user={me(s)} size={48} />}
            <div className="grow">
              <div className="bold">{asCompany ? company?.name : fullName(me(s))}</div>
              {recruiter && verified && !editPost ? (
                <label className="tag outline" style={{ position: 'relative', paddingInlineEnd: 26 }}>
                  {t('compose.postingAs')}
                  <select aria-label={t('compose.postingAs')} value={asCompany ? 'company' : 'personal'} onChange={(e) => setAsCompany(e.target.value === 'company')} style={{ border: 0, background: 'transparent', fontWeight: 600, appearance: 'none' }}>
                    <option value="personal">{t('compose.personal')}</option><option value="company">{company?.name}</option>
                  </select><ChevronDown size={14} style={{ position: 'absolute', insetInlineEnd: 8 }} />
                </label>
              ) : <span className="tag outline">{t('compose.postingAs')} {t('compose.personal')}</span>}
            </div>
          </div>
          {!editPost ? <Seg value={format} onChange={(f) => { setFormat(f); setErr(null); }} label={t('compose.format')} options={[
            { value: 'pronode', label: t('compose.pronode') }, { value: 'long', label: t('compose.long') }, { value: 'video', label: t('compose.video') },
          ]} /> : null}
          {err ? <Notice tone="red">{err}</Notice> : null}

          {format === 'pronode' ? (
            <div className="stack">
              <p className="xs muted" style={{ margin: 0 }}>{t('compose.pronodeHelp', { n: RULES.pronode.chars, max: RULES.pronode.maxNodes })}</p>
              {nodes.map((n, i) => (
                <div key={i} className="stack-sm" style={{ borderInlineStart: nodes.length > 1 ? '2px solid var(--line-2)' : undefined, paddingInlineStart: nodes.length > 1 ? 12 : 0 }}>
                  {nodes.length > 1 ? <div className="between"><span className="node-counter">{t('compose.node', { i: i + 1, n: nodes.length })}</span>
                    <IconButton label={t('act.remove')} onClick={() => setNodes(nodes.filter((_, k) => k !== i))} style={{ width: 32, height: 32 }}><Trash2 size={16} /></IconButton></div> : null}
                  <textarea className="post-text" style={{ border: 0, outline: 'none', resize: 'none', width: '100%', padding: 0, minHeight: 96, fontSize: 18, lineHeight: '26px' }} dir="auto"
                    aria-label={t('compose.placeholder')} placeholder={i === 0 ? t('compose.placeholder') : t('compose.continue')} value={n.text} maxLength={RULES.pronode.chars}
                    onFocus={() => setActive(i)} onChange={(e) => setNode(i, { text: e.target.value })} />
                  {n.media ? <div className="row-sm"><span className="tag teal">{n.media === 'video' ? <Video size={13} /> : <ImageIcon size={13} />}{n.media === 'video' ? t('compose.oneVideo') : t('compose.images', { n: n.mediaCount ?? 1 })}</span>
                    <button type="button" className="xs red" onClick={() => setNode(i, { media: undefined, mediaCount: undefined })}>{t('act.remove')}</button></div> : null}
                  {n.doc ? <div className="row-sm"><span className="tag teal"><FileText size={13} />{n.doc.name} · {t('units.mb', { n: n.doc.mb })}</span>
                    <button type="button" className="xs red" onClick={() => setNode(i, { doc: undefined })}>{t('act.remove')}</button></div> : null}
                  {n.poll ? (
                    <div className="card soft stack-sm">
                      <div className="between"><span className="small bold">{t('compose.pollTitle')}</span><button type="button" className="xs red" onClick={() => setNode(i, { poll: undefined })}>{t('act.remove')}</button></div>
                      {n.poll.options.map((o, k) => (
                        <input key={k} className="poll-input" dir="auto" maxLength={40} aria-label={t('compose.pollOption', { n: k + 1 })} placeholder={t('compose.pollOption', { n: k + 1 })} value={o.label}
                          onChange={(e) => setNode(i, { poll: { options: n.poll!.options.map((x, j) => (j === k ? { ...x, label: e.target.value } : x)) } })} />
                      ))}
                      {n.poll.options.length < 4 ? <button type="button" className="link small" style={{ justifySelf: 'start' }} onClick={() => setNode(i, { poll: { options: [...n.poll!.options, { label: '', votes: 0 }] } })}>+ {t('compose.pollAdd')}</button> : null}
                    </div>
                  ) : null}
                  <div className="between" style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
                    <div className="row-sm"><CharRing count={n.text.length} max={RULES.pronode.chars} /><span className="small">{num(n.text.length)} / {RULES.pronode.chars}</span></div>
                    {i === nodes.length - 1 && nodes.length < RULES.pronode.maxNodes ? <Button size="sm" variant="outline" onClick={() => { setNodes([...nodes, { text: '' }]); setActive(nodes.length); }}><Plus size={16} />{t('compose.addNode')}</Button> : null}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {format === 'long' ? (
            <div className="stack">
              <TextField label={t('compose.longTitle')} value={title} onChange={setTitle} max={150} />
              <div className="between card soft"><span className="small">{t('compose.cover')}</span><Switch checked={cover} onChange={setCover} label={t('compose.cover')} /></div>
              <TextField label={t('compose.body')} value={body} onChange={setBody} multiline rows={10} max={RULES.longPost.max}
                hint={body.length < RULES.longPost.min ? t('compose.minChars', { n: num(RULES.longPost.min), left: num(RULES.longPost.min - body.length) }) : t('compose.longHelp')} />
              <Button variant="secondary" size="md" onClick={() => setBody(body + '\n\n[image]\n\n')}><ImageIcon size={18} />{t('compose.insertImage')}</Button>
            </div>
          ) : null}

          {format === 'video' ? (
            <div className="stack">
              <Placeholder ratio="r9x16" label={videoSec ? t('compose.videoChosen', { s: videoSec }) : t('compose.chooseVideo')} style={{ borderRadius: 16 }} />
              <div className="row"><Button variant="secondary" block onClick={() => setVideoSec(42)}><Video size={18} />{t('compose.pickVideo')}</Button></div>
              <p className="xs muted" style={{ margin: 0 }}>{t('compose.videoRules', { s: RULES.video.seconds, mb: RULES.video.mb })}</p>
              <TextField label={t('compose.caption')} value={caption} onChange={setCaption} max={RULES.pronode.chars} multiline rows={2} />
              {asCompany && companyJobs.length ? (
                <div className="field"><label>{t('compose.attachJob')}</label>
                  <div className="input"><select value={jobId} onChange={(e) => setJobId(e.target.value)}><option value="">{t('compose.noJob')}</option>{companyJobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}</select><ChevronDown size={18} /></div>
                  <div className="hint">{t('compose.attachJobHint')}</div></div>
              ) : null}
              <div className="row-sm small muted" aria-disabled="true"><span className="tag">{t('thiqa.soonShort')}</span>{t('compose.captionsSoon')}</div>
            </div>
          ) : null}

          <div className="card soft stack-sm">
            <div className="between"><span className="bold">{t('compose.quality')}</span><span className={`bold ${quality >= 60 ? 'green' : 'muted'}`}>{t(quality >= 80 ? 'compose.qGreat' : quality >= 50 ? 'compose.qGood' : 'compose.qStart')}</span></div>
            <div className="progress green"><i style={{ width: `${quality}%` }} /></div>
            <div className="small muted">{t('compose.tip')}</div>
          </div>
          <div>
            <div className="label mb-8">{t('compose.addTo')}</div>
            <div className="row-sm wrap">
              {format === 'pronode' ? <>
                <AttachBtn icon={<ImageIcon />} label={t('compose.photo')} onClick={() => setNode(active, { media: 'image', mediaCount: Math.min(RULES.pronode.maxImages, (nodes[active].media === 'image' ? (nodes[active].mediaCount ?? 0) : 0) + 1) })} />
                <AttachBtn icon={<Video />} label={t('compose.videoBtn')} onClick={() => setNode(active, { media: 'video', mediaCount: 1 })} />
                <AttachBtn icon={<FileText />} label={t('compose.document')} onClick={() => setNode(active, { doc: { name: 'Project-report.pdf', mb: 2.4 } })} />
                <AttachBtn icon={<BarChart3 />} label={t('compose.poll')} onClick={() => setNode(active, { poll: nodes[active].poll ?? { options: [{ label: '', votes: 0 }, { label: '', votes: 0 }] } })} />
                {recruiter && verified ? <AttachBtn icon={<CalendarClock />} label={t('compose.event')} onClick={() => setTab('event')} /> : null}
              </> : null}
              <AttachBtn icon={<AtSign />} label={t('compose.mention')} onClick={() => insert('@')} />
              <AttachBtn icon={<Hash />} label={t('compose.topic')} onClick={() => insert('#')} />
            </div>
            {format === 'pronode' ? <div className="xs muted mt-8">{t('compose.mediaRule', { n: RULES.pronode.maxImages })}</div> : null}
          </div>
          <div className="field"><label>{t('compose.whoSees')}</label>
            <Seg value={vis} onChange={setVis} options={[{ value: 'anyone', label: <><Globe size={16} />{t('compose.anyone')}</> }, { value: 'connections', label: <><Users size={16} />{t('compose.connectionsOnly')}</> }]} />
          </div>
          <p className="xs muted" style={{ margin: 0 }}>{t('compose.editRule', { h: RULES.editWindowHours })}</p>
        </div>
      )}
    </Screen>
  );
}
function AttachBtn({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="card" style={{ minWidth: 72, minHeight: 72, padding: 8, display: 'grid', justifyItems: 'center', gap: 4, fontSize: 13 }}>{icon}{label}</button>;
}

/* ---------------- HM-04 · Notifications (Career actions / Social alerts) ---------------- */
const CAREER_FILTERS: Record<string, Notif['kind'][]> = {
  all: [], applications: ['status', 'new_applicant', 'company_decision'], interviews: ['interview'], invitations: ['opp_invite'],
  jobs: ['job_match', 'docv_views'], learning: ['course', 'event'],
};
const SOCIAL_FILTERS: Record<string, Notif['kind'][]> = {
  all: [], connections: ['connection'], vouches: ['vouch'], reactions: ['like', 'comment', 'repost'], mentions: ['mention'], followers: ['follower'],
};
const NOTIF_ICON: Partial<Record<Notif['kind'], typeof Bell>> = {
  vouch: ShieldCheck, status: Briefcase, course: BookOpen, connection: UserPlus, event: CalendarClock, like: Sparkles, comment: MessageSquare,
  mention: AtSign, follower: UserPlus, repost: Sparkles, job_match: Briefcase, docv_views: CheckCheck, new_applicant: Briefcase, company_decision: ShieldCheck,
};

export function Notifications() {
  const { t, tp, ago } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const list = isRecruiterPersona(s) ? s.recruiterNotifs : s.notifs;
  const [tab, setTab] = useState<'career' | 'social'>('career');
  const [filter, setFilter] = useState('all');
  const q = useLoad(`notifs-${tab}`);
  const filters = tab === 'career' ? CAREER_FILTERS : SOCIAL_FILTERS;
  const inTab = list.filter((n) => n.tab === tab && (filter === 'all' || filters[filter].includes(n.kind)));
  const pinned = inTab.filter((n) => n.pinned && n.unread);
  const rest = inTab.filter((n) => !pinned.includes(n));
  const bucket = (iso: string) => { const h = hoursSince(iso); return h < 24 ? 'today' : h < 48 ? 'yesterday' : 'earlier'; };
  const open = (n: Notif) => { markNotifRead(n.id); nav(n.link); };
  const counts = { career: list.filter((n) => n.tab === 'career' && n.unread).length, social: list.filter((n) => n.tab === 'social' && n.unread).length };
  return (
    <Screen header={<Header back title={t('nav.notifications')} end={<IconButton label={t('notifs.settings')} onClick={() => nav('/settings/career')}><Settings /></IconButton>} />}>
      <div className="pad-x" style={{ paddingTop: 12, position: 'sticky', top: 0, background: 'var(--bg)', zIndex: 1 }}>
        <Seg className="teal" value={tab} onChange={(v) => { setTab(v); setFilter('all'); }} options={[
          { value: 'career', label: <>{t('notifs.career')}{counts.career ? ` · ${counts.career}` : ''}</> },
          { value: 'social', label: <>{t('notifs.social')}{counts.social ? ` · ${counts.social}` : ''}</> },
        ]} />
      </div>
      <Chips>{Object.keys(filters).map((f) => <Chip key={f} on={filter === f} onClick={() => setFilter(f)}>{t(`notifs.f.${f}`)}</Chip>)}</Chips>
      <DataState q={q} empty={inTab.length === 0} emptyIcon={<Bell />} emptyTitle={t('notifs.emptyTitle')} emptyBody={t(tab === 'career' ? 'notifs.emptyBodyCareer' : 'notifs.emptyBody')}
        emptyAction={<div className="stack-sm" style={{ justifyItems: 'center' }}>
          <Button size="md" onClick={() => nav(isRecruiterPersona(s) ? '/workspace' : '/opportunities')}>{t(isRecruiterPersona(s) ? 'notifs.goWorkspace' : 'notifs.findOpps')}</Button>
          <button type="button" className="link-btn" onClick={() => nav(tab === 'career' ? '/settings/career' : '/settings/social')}>{t('notifs.settingsLink')}</button>
        </div>}>
        {pinned.length ? (
          <div className="pad-x"><div className="card" style={{ borderColor: 'var(--line-2)' }}>
            <div className="overline red" style={{ color: 'var(--red)' }}>⚡ {t('notifs.needsAction')}</div>
            {pinned.map((n) => {
              const actorCo = n.actorId ? companyById(s, n.actorId) : undefined;
              return (
                <div key={n.id} className="row" style={{ marginTop: 12 }}>
                  {actorCo ? <CompanyLogo company={actorCo} size={48} /> : <Avatar user={userById(s, n.actorId ?? '')} size={48} />}
                  <div className="grow"><div className="bold">{tp(n.text)}</div><div className="xs muted">{ago(n.at)}</div></div>
                  <Button size="sm" variant="green" onClick={() => open(n)}>{t('notifs.respond')}</Button>
                </div>
              );
            })}
          </div></div>
        ) : null}
        {(['today', 'yesterday', 'earlier'] as const).map((b) => {
          const items = rest.filter((n) => bucket(n.at) === b);
          if (!items.length) return null;
          return (
            <section key={b}>
              <div className="overline pad-x" style={{ paddingTop: 16, paddingBottom: 4 }}>{t(`time.${b}`)}</div>
              {items.map((n) => {
                const Ic = NOTIF_ICON[n.kind] ?? Bell;
                return (
                  <button key={n.id} type="button" className="list-row tap no-line" onClick={() => open(n)} aria-label={`${n.unread ? t('a11y.unread') + ', ' : ''}${tp(n.text)}`}>
                    <span className="state ic" style={{ width: 44, height: 44, padding: 0, flex: 'none', background: 'var(--bg-2)', borderRadius: '50%', display: 'grid', placeItems: 'center' }}><Ic size={20} /></span>
                    <span className="grow" style={{ fontWeight: n.unread ? 600 : 400 }}>{tp(n.text)}</span>
                    <span className="stack-sm" style={{ justifyItems: 'end' }}><span className="xs muted">{ago(n.at)}</span>{n.unread ? <span style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--teal-bright)' }} aria-hidden /> : null}</span>
                  </button>
                );
              })}
            </section>
          );
        })}
        <div className="pad center"><Button variant="ghost" onClick={markAllRead}><CheckCheck size={18} />{t('notifs.markAll')}</Button></div>
        <p className="xs muted center pad-x" style={{ marginTop: 0 }}>{t('notifs.quiet', { from: RULES.quietHours.from, to: RULES.quietHours.to })}</p>
      </DataState>
    </Screen>
  );
}

export function useScrollRef() { return useRef<HTMLDivElement>(null); }
