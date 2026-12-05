import { Fragment, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, Heart, Link2, MessageSquare, MoreHorizontal, Play, Repeat2, Send, EyeOff, UserMinus, XCircle, Pencil, Trash2, Image as ImageIcon, ShieldAlert, FileText } from 'lucide-react';
import { useT } from '@/i18n';
import { toast, useStore } from '@/store/store';
import { authorOf, companyById, fullName, isFollowing, jobById, meId, myConnections } from '@/lib/selectors';
import { hoursSince, RULES } from '@/lib/rules';
import { deletePost, ensureChat, hideAuthor, notInterested, repost, sendMessage, toggleLike, toggleSave, unfollow, votePostPoll } from '@/store/actions';
import type { Company, Post, User } from '@/types';
import { Avatar, CompanyLogo, Name } from './Avatar';
import { IconButton, Placeholder } from './ui';
import { ReportButtonRow, Sheet, useSheets } from './Overlays';

/** @mentions and #hashtags are tappable and searchable. Text direction follows the text (dir="auto"). */
export function RichText({ text, clamp, onMore }: { text: string; clamp?: boolean; onMore?: () => void }) {
  const { t } = useT();
  const parts = text.split(/([@#][\p{L}\p{N}_.]+)/u);
  return (
    <div className="post-text rich" dir="auto">
      <span className={clamp ? 'clamp-3' : undefined} style={clamp ? { display: '-webkit-box' } : undefined}>
        {parts.map((p, i) => p.startsWith('@')
          ? <Link key={i} to={`/u/${p.slice(1).replace(/\.$/, '')}`} className="mention" onClick={(e) => e.stopPropagation()}>{p}</Link>
          : p.startsWith('#')
            ? <Link key={i} to={`/search?q=${encodeURIComponent(p)}`} className="hashtag" onClick={(e) => e.stopPropagation()}>{p}</Link>
            : <Fragment key={i}>{p}</Fragment>)}
      </span>
      {clamp && onMore && text.length > 140 ? <button type="button" className="more" onClick={onMore}>… {t('act.more')}</button> : null}
    </div>
  );
}

export function AuthorHead({ post, onMenu }: { post: Post; onMenu?: () => void }) {
  const { t, ago } = useT();
  const nav = useNavigate();
  const author = useStore((s) => authorOf(s, post.authorId, post.authorKind));
  const isCompany = post.authorKind === 'company';
  const u = author as User; const c = author as Company;
  const go = () => nav(isCompany ? `/company/${c.id}` : `/u/${u.username}`);
  return (
    <div className="post-head">
      <button type="button" onClick={go} aria-label={isCompany ? c?.name : fullName(u)}>
        {isCompany ? <CompanyLogo company={c} size={48} /> : <Avatar user={u} size={48} />}
      </button>
      <button type="button" className="who" onClick={go}>
        <div className="name">{isCompany ? <span className="badge-inline">{c?.name}</span> : <Name user={u} />}</div>
        <div className="meta ellipsis">{isCompany ? c?.industry : <bdi>@{u?.username}</bdi>} · {ago(post.createdAt)}{post.editedAt ? ` · ${t('post.edited')}` : ''}</div>
        {!isCompany ? <div className="meta ellipsis">{u?.headline}</div> : null}
      </button>
      {onMenu ? <IconButton label={t('nav.more')} onClick={onMenu}><MoreHorizontal /></IconButton> : null}
    </div>
  );
}

export function PostActions({ post, onComment }: { post: Post; onComment?: () => void }) {
  const { t } = useT();
  const [send, setSend] = useState(false);
  return (
    <>
      <div className="actions">
        <IconButton label={t('post.like')} className={post.liked ? 'on' : ''} aria-pressed={!!post.liked} onClick={() => toggleLike(post.id)}><Heart fill={post.liked ? 'currentColor' : 'none'} /></IconButton>
        <IconButton label={t('post.comment')} onClick={onComment}><MessageSquare /></IconButton>
        <IconButton label={t('post.repost')} className={post.reposted ? 'on' : ''} aria-pressed={!!post.reposted} onClick={() => repost(post.id)}><Repeat2 /></IconButton>
        <IconButton label={t('post.send')} onClick={() => setSend(true)}><Send className="flip" /></IconButton>
        <span className="grow" />
        <IconButton label={t('post.save')} className={post.saved ? 'on' : ''} aria-pressed={!!post.saved} onClick={() => toggleSave(post.id)}><Bookmark fill={post.saved ? 'currentColor' : 'none'} /></IconButton>
      </div>
      {send ? <SendSheet postId={post.id} onClose={() => setSend(false)} /> : null}
    </>
  );
}

/** Send a post in a message — only to people you can message (connections). */
function SendSheet({ postId, onClose }: { postId: string; onClose: () => void }) {
  const { t } = useT();
  const people = useStore((s) => myConnections(s).map((c) => s.users.find((u) => u.id === c.userId)!).filter(Boolean));
  return (
    <Sheet open onClose={onClose} title={t('post.sendTitle')}>
      <div>
        {people.map((u) => (
          <button key={u.id} type="button" className="list-row tap" onClick={() => {
            const cid = ensureChat(u.id); sendMessage(cid, { kind: 'text', text: `${t('post.sharedPost')} · pronet.om/p/${postId}` }); toast('toast.sentInMessage'); onClose();
          }}>
            <Avatar user={u} size={40} /><div className="grow"><Name user={u} /><div className="small muted ellipsis">{u.headline}</div></div><Send size={18} className="teal flip" />
          </button>
        ))}
      </div>
    </Sheet>
  );
}

/** HM-06 · Post menu (⋯). Destructive / safety action last and in red. */
export function PostMenu({ post, onClose, onEdit }: { post: Post; onClose: () => void; onEdit?: () => void }) {
  const { t } = useT();
  const sheets = useSheets();
  const mine = useStore((s) => post.authorId === meId(s) || post.authorId === s.users.find((u) => u.id === meId(s))?.companyId);
  const author = useStore((s) => authorOf(s, post.authorId, post.authorKind));
  const following = useStore((s) => isFollowing(s, post.authorId));
  const name = post.authorKind === 'company' ? (author as Company)?.name : (author as User)?.firstName;
  const handle = post.authorKind === 'company' ? (author as Company)?.name : `@${(author as User)?.username}`;
  const canEdit = mine && hoursSince(post.createdAt) < RULES.editWindowHours && post.format === 'pronode';
  const row = (icon: ReactNode, label: string, fn: () => void, cls = '') => (
    <button type="button" className={`menu-row ${cls}`} onClick={() => { fn(); onClose(); }}>{icon}{label}</button>
  );
  return (
    <Sheet open onClose={onClose} label={t('nav.more')}>
      {row(<Bookmark size={20} />, post.saved ? t('post.menu.unsave') : t('post.menu.save'), () => toggleSave(post.id))}
      {row(<Link2 size={20} />, t('act.copyLink'), () => { navigator.clipboard?.writeText(`https://pronet.om/p/${post.id}`).catch(() => {}); toast('toast.linkCopied'); })}
      {mine ? (
        <>
          {canEdit && onEdit ? row(<Pencil size={20} />, t('post.menu.edit'), onEdit) : null}
          {row(<Trash2 size={20} />, t('post.menu.delete'), () => deletePost(post.id), 'red')}
        </>
      ) : (
        <>
          {row(<XCircle size={20} />, t('post.menu.notInterested'), () => notInterested(post.id))}
          {row(<EyeOff size={20} />, t('post.menu.hideFrom', { name: name ?? '' }), () => { hideAuthor(post.authorId); toast('toast.hidden', { name: name ?? '' }); })}
          {following ? row(<UserMinus size={20} />, t('post.menu.unfollow', { handle: handle ?? '' }), () => { unfollow(post.authorId); toast('toast.unfollowed', { name: name ?? '' }); }) : null}
          <ReportButtonRow label={t('post.menu.report')} onClick={() => { onClose(); sheets.open({ type: 'report', target: 'post', id: post.id, preview: post.title ?? post.nodes?.[0]?.text ?? post.caption }); }} />
        </>
      )}
    </Sheet>
  );
}

export function FormatTag({ post, onClick }: { post: Post; onClick?: () => void }) {
  const { t } = useT();
  const label = post.format === 'pronode'
    ? t('post.pronodeTag', { i: 1, n: post.nodes?.length ?? 1 })
    : post.format === 'long' ? t('post.longTag', { n: post.readMinutes ?? 1 }) : t('post.videoTag', { t: `0:${String(post.videoSeconds ?? 0).padStart(2, '0')}` });
  return <button type="button" className="format-tag" onClick={onClick}>{label} <span className="flip" aria-hidden>→</span></button>;
}

export function PostCard({ post }: { post: Post }) {
  const { t, num } = useT();
  const nav = useNavigate();
  const [menu, setMenu] = useState(false);
  const job = useStore((s) => (post.jobId ? jobById(s, post.jobId) : undefined));
  const jobCo = useStore((s) => (job ? companyById(s, job.companyId) : undefined));
  const open = () => nav(`/post/${post.id}`);
  if (post.hiddenByReports) {
    return <article className="post pad"><div className="notice grey"><ShieldAlert size={18} />{t('post.hiddenReview')}</div></article>;
  }
  const first = post.nodes?.[0];
  return (
    <article className="post" aria-label={t('post.a11y')}>
      <AuthorHead post={post} onMenu={() => setMenu(true)} />
      <FormatTag post={post} onClick={open} />
      {post.format === 'pronode' && first ? (
        <>
          <div onClick={open} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && open()} style={{ cursor: 'pointer' }}>
            <RichText text={first.text} clamp onMore={open} />
          </div>
          {first.media ? (
            <Placeholder ratio={first.media === 'video' ? 'r4x5' : 'r16x10'} label={first.media === 'video' ? t('post.video') : t('post.imageCarousel', { i: 1, n: first.mediaCount ?? 1 })}>
              {first.media === 'video' ? <span className="corner tag dark"><Play size={12} /> 0:{post.videoSeconds ?? 45}</span> : null}
            </Placeholder>
          ) : null}
          <NodeExtras post={post} idx={0} />
        </>
      ) : null}
      {post.format === 'long' ? (
        <button type="button" onClick={open} style={{ display: 'block', width: '100%', textAlign: 'start' }}>
          <div className="pad-x" style={{ paddingTop: 8 }}><h3 className="subtitle" dir="auto">{post.title}</h3></div>
          <div className="post-text clamp-2" dir="auto">{post.body?.replace(/##\s/g, '').slice(0, 220)}</div>
          {post.hasCover ? <Placeholder label={t('post.cover')} /> : null}
        </button>
      ) : null}
      {post.format === 'video' ? (
        <>
          {post.caption ? <RichText text={post.caption} /> : null}
          <Placeholder ratio="r9x16" label={t('post.verticalVideo')}>
            <span className="corner tag dark"><Play size={12} /> 0:{String(post.videoSeconds ?? 0).padStart(2, '0')}</span>
          </Placeholder>
          {job ? (
            <button type="button" className="list-row tap" style={{ background: 'var(--bg-2)' }} onClick={() => nav(`/job/${job.id}`)}>
              <CompanyLogo company={jobCo} size={40} badge={false} />
              <div className="grow"><div className="bold">{job.title}</div><div className="small teal">{t('post.tapToApply')}</div></div>
            </button>
          ) : null}
        </>
      ) : null}
      <div className="stats">
        <span><Heart size={13} style={{ verticalAlign: -2 }} /> {num(post.likes)}</span>·
        <button type="button" onClick={open}>{t('post.commentsN', { n: num(post.comments) })}</button>·
        <span>{t('post.repostsN', { n: num(post.reposts) })}</span>
      </div>
      <PostActions post={post} onComment={open} />
      {menu ? <PostMenu post={post} onClose={() => setMenu(false)} /> : null}
    </article>
  );
}

/** Document + poll attached to a ProNode. Poll results appear after you vote (bar + %, not colour only). */
export function NodeExtras({ post, idx }: { post: Post; idx: number }) {
  const { t } = useT();
  const n = post.nodes?.[idx];
  if (!n || (!n.doc && !n.poll)) return null;
  const total = n.poll ? n.poll.options.reduce((a, o) => a + o.votes, 0) : 0;
  return (
    <div className="pad-x stack-sm" style={{ paddingTop: 8 }}>
      {n.doc ? <div className="file-chip"><FileText size={20} aria-hidden /><span className="grow ellipsis" dir="auto">{n.doc.name}</span><span className="xs muted">{t('units.mb', { n: n.doc.mb })}</span></div> : null}
      {n.poll ? (
        <div className="stack-sm" role="group" aria-label={t('post.poll')}>
          {n.poll.options.map((o, i) => {
            const pct = total ? Math.round((o.votes / total) * 100) : 0;
            return n.poll!.voted === undefined ? (
              <button key={i} type="button" className="poll-opt" onClick={() => votePostPoll(post.id, idx, i)} dir="auto">{o.label}</button>
            ) : (
              <div key={i} className={`poll-opt done ${n.poll!.voted === i ? 'mine' : ''}`}><i style={{ width: `${pct}%` }} /><span className="grow" dir="auto">{o.label}{n.poll!.voted === i ? ' ✓' : ''}</span><span className="bold">{pct}%</span></div>
            );
          })}
          <div className="xs muted">{t('post.votes', { n: total })}</div>
        </div>
      ) : null}
    </div>
  );
}

export function MediaHint() {
  return <ImageIcon size={16} aria-hidden />;
}
