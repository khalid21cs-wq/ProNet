import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Bookmark, ChevronDown, Eye, Heart, Link2, MoreHorizontal, Send, Star, Type, X, Flag } from 'lucide-react';
import { useT } from '@/i18n';
import { toast, useStore } from '@/store/store';
import { authorOf, companyById, companyVerified, fullName, isConnected, me, meId, myCompany, skillName, userById } from '@/lib/selectors';
import { matchScore } from '@/lib/match';
import { RULES, hoursSince } from '@/lib/rules';
import { createBloom, markBloomSeen, replyToBloom, toggleBloomLike, toggleBloomSave, votePoll } from '@/store/actions';
import type { Audience, Bloom, BloomType, Company, User } from '@/types';
import { Avatar, CompanyLogo } from '@/components/Avatar';
import { MatchRing, payLabel } from '@/components/Opp';
import { Button, IconButton, Notice, Placeholder, Switch, useNow } from '@/components/ui';
import { Sheet, useSheets } from '@/components/Overlays';
import { bloomGroups } from '../home/Home';

const TYPE_EMOJI: Record<BloomType, string> = { win: '🎉', day: '☕', ask: '🙋', build: '🛠️', open_seat: '📣' };
const DURATION = 6000;

/* ---------------- BL-01 / BL-02 / BL-04 / BL-05 · Viewer ---------------- */
export function BloomViewer() {
  const { authorId } = useParams();
  const { t, ago } = useT();
  const nav = useNavigate();
  const sheets = useSheets();
  const s = useStore((st) => st);
  const list = useMemo(() => s.blooms.filter((b) => b.authorId === authorId && hoursSince(b.createdAt) < RULES.bloom.hours).sort((a, b) => a.createdAt.localeCompare(b.createdAt)), [s.blooms, authorId]);
  const [params] = useSearchParams();
  const startIdx = list.findIndex((b) => b.id === params.get('start'));
  const firstUnseen = startIdx >= 0 ? startIdx : Math.max(0, list.findIndex((b) => !b.seen));
  const [i, setI] = useState(firstUnseen);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [reply, setReply] = useState('');
  const [viewers, setViewers] = useState(false);
  const [confirmVO, setConfirmVO] = useState(false);
  const b = list[i];
  const mine = authorId === meId(s) || authorId === me(s).companyId;
  const voLocked = b?.viewOnce && !mine && !confirmVO;
  const voOpened = b?.viewOnce && !mine && (b.openedBy ?? []).includes(meId(s)) && !confirmVO;
  const { groups } = bloomGroups(s);
  const next = () => {
    if (i < list.length - 1) { setI(i + 1); setElapsed(0); setConfirmVO(false); return; }
    const idx = groups.findIndex((g) => g.authorId === authorId);
    const nxt = groups[idx + 1];
    if (nxt && !mine) nav(`/bloom/${nxt.authorId}`, { replace: true }); else nav('/home', { replace: true });
  };
  const prev = () => { if (i > 0) { setI(i - 1); setElapsed(0); } };
  useEffect(() => { if (b && !voLocked && !mine) markBloomSeen(b.id); }, [b?.id, voLocked]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!b || paused || voLocked || voOpened || reply || viewers) return;
    const id = setInterval(() => setElapsed((e) => { if (e + 100 >= DURATION) { next(); return 0; } return e + 100; }), 100);
    return () => clearInterval(id);
  }); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setI(firstUnseen); setElapsed(0); }, [authorId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!b) return <div className="screen bloom-view"><div className="state" style={{ color: '#fff' }}><h3 style={{ color: '#fff' }}>{t('bloom.none')}</h3><Button onClick={() => nav('/home')}>{t('act.close')}</Button></div></div>;
  const author = authorOf(s, b.authorId, b.authorKind);
  const isCo = b.authorKind === 'company';
  const name = isCo ? (author as Company).name : fullName(author as User);
  const firstName = isCo ? (author as Company).name : (author as User).firstName;
  const send = () => {
    if (!reply.trim()) return;
    const r = replyToBloom(b.authorId, reply.trim());
    setReply('');
    toast(r === 'message' ? 'bloom.replySent' : 'bloom.replyAsRequest');
  };
  return (
    <div className={`screen bloom-view ${b.type}`} onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)}>
      <div className="seg-progress" aria-hidden>{list.map((x, k) => <i key={x.id}><b style={{ width: k < i ? '100%' : k === i ? `${(elapsed / DURATION) * 100}%` : '0%' }} /></i>)}</div>
      <div className="row" style={{ padding: '10px 8px 0 12px' }}>
        {isCo ? <CompanyLogo company={author as Company} size={44} /> : <Avatar user={author as User} size={44} />}
        <div className="grow">
          <div className="bold">{name}</div>
          <div className="small" style={{ opacity: 0.85 }}>{b.viewOnce ? `1 · ${t('bloom.viewOnce')}` : `${TYPE_EMOJI[b.type]} ${t(`bloom.types.${b.type}`)}`} · {b.type === 'open_seat' ? t('bloom.endsIn', { t: `${Math.max(0, Math.round(RULES.bloom.hours - hoursSince(b.createdAt)))}h` }) : ago(b.createdAt)}</div>
        </div>
        {!mine ? <IconButton label={t('act.report')} className="on-dark" onClick={() => sheets.open({ type: 'report', target: 'bloom', id: b.id, preview: b.title })}>{b.viewOnce ? <Flag /> : <MoreHorizontal />}</IconButton> : null}
        <IconButton label={t('nav.close')} className="on-dark" onClick={() => nav('/home')}><X /></IconButton>
      </div>

      <div className="grow" style={{ position: 'relative', display: 'grid', alignContent: 'center' }}>
        {/* tap zones: left = previous, right = next (flipped for RTL) */}
        <button type="button" aria-label={t('bloom.prev')} onClick={() => (document.dir === 'rtl' ? next() : prev())} style={{ position: 'absolute', insetBlock: 0, left: 0, width: '30%' }} />
        <button type="button" aria-label={t('bloom.next')} onClick={() => (document.dir === 'rtl' ? prev() : next())} style={{ position: 'absolute', insetBlock: 0, right: 0, width: '30%' }} />
        {voOpened ? (
          <div className="state" style={{ color: '#e5e7eb' }}><span className="ic" style={{ background: '#5b5d62', color: '#fff' }}><Eye /></span><h3 style={{ color: '#fff' }}>{t('bloom.opened')}</h3><p style={{ margin: 0 }}>{t('bloom.openedBody')}</p></div>
        ) : voLocked ? (
          <div className="state" style={{ color: '#e5e7eb', position: 'relative', zIndex: 1 }}>
            <span style={{ width: 120, height: 120, borderRadius: '50%', background: '#6b6d72', display: 'grid', placeItems: 'center' }}><span style={{ width: 80, height: 80, borderRadius: '50%', background: '#111', display: 'grid', placeItems: 'center', fontSize: 40, fontWeight: 700, color: '#fff' }}>1</span></span>
            <h3 style={{ color: '#fff', fontSize: 24 }}>{t('bloom.voTitle')}</h3>
            <p style={{ margin: 0 }}>{t('bloom.voBody', { name: firstName })}</p>
            <Button onClick={() => setConfirmVO(true)}>{t('bloom.tapToView')}</Button>
          </div>
        ) : <BloomCard b={b} />}
      </div>

      {mine ? (
        <div className="bloom-bar">
          <button type="button" className="dark-pill" onClick={() => setViewers(true)}><Eye size={18} />{t('bloom.viewers', { n: b.viewers.length })}</button>
          <span className="grow" />
          <span className="small" style={{ opacity: 0.8 }}>{t(`bloom.aud.${b.audience}`)}</span>
        </div>
      ) : (
        <div className="bloom-bar">
          <label className="discuss">
            <input aria-label={t('bloom.discuss')} placeholder={b.type === 'ask' ? t('bloom.giveAdvice') : b.type === 'open_seat' ? t('bloom.askRecruiter') : t('bloom.discuss')} value={reply} onChange={(e) => setReply(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} onFocus={() => setPaused(true)} />
            {reply ? <button type="button" aria-label={t('act.send')} onClick={send}><Send size={18} className="flip" /></button> : null}
          </label>
          <button type="button" className={`round-dark ${b.liked ? 'on' : ''}`} aria-label={t('post.like')} aria-pressed={!!b.liked} onClick={() => toggleBloomLike(b.id)}><Heart size={20} fill={b.liked ? 'currentColor' : 'none'} /></button>
          <button type="button" className={`round-dark ${b.saved ? 'on' : ''}`} aria-label={t('post.save')} aria-pressed={!!b.saved} onClick={() => toggleBloomSave(b.id)}><Bookmark size={20} fill={b.saved ? 'currentColor' : 'none'} /></button>
        </div>
      )}
      {!mine && !isConnected(s, b.authorId) && !isCo ? <div className="xs center" style={{ opacity: 0.7, paddingBottom: 10, marginTop: -10 }}>{t('bloom.notConnectedHint')}</div> : null}
      {viewers ? <ViewersSheet b={b} onClose={() => setViewers(false)} /> : null}
    </div>
  );
}

function BloomCard({ b }: { b: Bloom }) {
  const { t, lang, until } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  useNow(1000);
  const job = b.jobId ? s.jobs.find((j) => j.id === b.jobId) : undefined;
  const author = userById(s, b.authorId);
  const total = b.poll?.options.reduce((a, o) => a + o.votes, 0) ?? 0;
  return (
    <div className="bloom-card stack" style={{ position: 'relative', zIndex: 1 }}>
      <span className={`bloom-type bt-${b.type}`} style={{ justifySelf: 'start' }}>{TYPE_EMOJI[b.type]} {t(`bloom.types.${b.type}`).toUpperCase()}</span>
      <h2 className="title-lg" dir="auto">{b.type === 'open_seat' && job ? job.title : b.title}</h2>
      {b.type === 'win' ? <><Placeholder label={t('bloom.certificate')} style={{ borderRadius: 12 }} /><div className="teal bold small">♥ {t('bloom.likes', { n: b.likes })}</div></> : null}
      {b.type === 'day' ? <Placeholder ratio="r4x5" label={t('bloom.clip')} style={{ borderRadius: 12 }} /> : null}
      {b.type === 'build' ? (
        <>
          <Placeholder label={t('bloom.progressShot')} style={{ borderRadius: 12 }} />
          {b.docvLink && author ? <button type="button" className="tag teal lg" style={{ justifySelf: 'start' }} onClick={() => nav(`/u/${author.username}#projects`)}><Link2 size={14} />{t('bloom.docvSticker', { p: b.docvLink })}</button> : null}
        </>
      ) : null}
      {b.type === 'ask' && b.poll ? (
        <div>
          {b.poll.options.map((o, k) => {
            const pct = total ? Math.round((o.votes / total) * 100) : 0;
            const voted = b.poll!.voted !== undefined;
            return (
              <button key={k} type="button" className="poll-opt" disabled={voted} onClick={() => votePoll(b.id, k)} aria-label={voted ? `${o.label} ${pct}%` : o.label}>
                {voted ? <span className="fill" style={{ width: `${pct}%` }} /> : null}
                <span>{o.label}{b.poll!.voted === k ? ' ✓' : ''}</span>{voted ? <span className="teal">{pct}%</span> : null}
              </button>
            );
          })}
          <div className="small muted mt-8">{b.poll.voted !== undefined ? t('bloom.votes', { n: total, h: b.poll.endsInHours }) : t('bloom.voteToSee')}</div>
        </div>
      ) : null}
      {b.type === 'open_seat' && job ? (
        <>
          <div className="small muted">{t(`jobType.${job.type}`)} · {payLabel(t, job)}</div>
          <div className="row-sm wrap">{job.skills.map((sk) => <span key={sk} className="tag outline">{skillName(s, sk, lang)}</span>)}</div>
          <div className="row"><MatchRing value={matchScore(s, job, me(s)).score} size={84} /><div className="bold">{t('bloom.matches', { n: matchScore(s, job, me(s)).score })}</div></div>
          <Button block onClick={() => nav(`/job/${job.id}?apply=1`)}>{t('bloom.apply1')}</Button>
          <div className="small muted center">⏱ {t('time.left', { t: until(new Date(new Date(b.createdAt).getTime() + RULES.bloom.hours * 36e5).toISOString()) })}</div>
        </>
      ) : null}
    </div>
  );
}

/** Viewers list is visible to the author only. For view-once Blooms the author sees who opened it. */
function ViewersSheet({ b, onClose }: { b: Bloom; onClose: () => void }) {
  const { t } = useT();
  const s = useStore((st) => st);
  return (
    <Sheet open onClose={onClose} title={t('bloom.viewersTitle', { n: b.viewers.length })}>
      {b.viewers.length === 0 ? <p className="muted">{t('bloom.noViewers')}</p> : b.viewers.map((v) => {
        const u = userById(s, v);
        return u ? <div key={v} className="list-row"><Avatar user={u} size={40} /><div className="grow"><div className="bold">{fullName(u)}</div><div className="small muted"><bdi>@{u.username}</bdi></div></div>{b.viewOnce ? <span className="tag">{t('bloom.opened')}</span> : null}</div> : null;
      })}
      <p className="xs muted">{t('bloom.viewersPrivate')}</p>
    </Sheet>
  );
}

/* ---------------- BL-03 · Create a Bloom ---------------- */
export function CreateBloom() {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const verified = companyVerified(s);
  const company = myCompany(s);
  const types: BloomType[] = ['win', 'day', 'ask', 'build', ...(verified ? (['open_seat'] as BloomType[]) : [])];
  const [qp] = useSearchParams();
  const [type, setType] = useState<BloomType>(qp.get('type') === 'open_seat' && verified ? 'open_seat' : 'win');
  const [text, setText] = useState('');
  const [audience, setAudience] = useState<Audience>('connections');
  const [viewOnce, setViewOnce] = useState(false);
  const [poll, setPoll] = useState(['', '']);
  const [jobId, setJobId] = useState(qp.get('job') ?? s.jobs.find((j) => j.companyId === company?.id && j.status === 'open')?.id ?? '');
  const [docvLink, setDocvLink] = useState('');
  const [sticker, setSticker] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const projects = s.docvs.find((d) => d.userId === meId(s))?.sections.projects ?? [];
  const usedToday = s.limits.blooms;
  const valid = type === 'open_seat' ? !!jobId : text.trim().length > 0 && (type !== 'ask' || poll.filter((p) => p.trim()).length >= 2);
  const share = () => {
    const r = createBloom({ type, title: type === 'open_seat' ? (s.jobs.find((j) => j.id === jobId)?.title ?? '') : text.trim(), audience, viewOnce, poll: type === 'ask' ? poll : undefined, asCompany: type === 'open_seat', jobId: type === 'open_seat' ? jobId : undefined, docvLink: docvLink || undefined });
    if (!r.ok) { setErr(t(`bloom.err.${r.error}`, { n: RULES.bloom.maxPerDay })); return; }
    toast('toast.bloomShared'); nav('/home', { replace: true });
  };
  return (
    <div className="screen dark">
      <div className="cam">
        <IconButton label={t('nav.close')} className="on-dark" onClick={() => nav(-1)} style={{ position: 'absolute', top: 12, insetInlineStart: 8 }}><X /></IconButton>
        <span className="tag dark" style={{ position: 'absolute', top: 20, left: '50%', transform: 'translateX(-50%)' }}>{t('bloom.todayCount', { n: usedToday, max: RULES.bloom.maxPerDay })}</span>
        <div className="cam-tools">
          <button type="button" onClick={() => inputRef.current?.focus()}><span className="c">Aa</span>{t('bloom.text')}</button>
          <button type="button" onClick={() => setSticker(true)}><span className="c"><Star size={20} /></span>{t('bloom.sticker')}</button>
          <button type="button" onClick={() => setSticker(true)}><span className="c"><Link2 size={20} /></span>{t('bloom.docvLink')}</button>
        </div>
        <div className="bloom-compose">
          <span className="small center" style={{ opacity: 0.6 }}>{t('bloom.viewfinder')}</span>
          {type !== 'open_seat' ? (
            <textarea ref={inputRef} aria-label={t('bloom.text')} placeholder={t(`bloom.ph.${type}`)} value={text} onChange={(e) => setText(e.target.value)} maxLength={160} dir="auto"
              style={{ background: 'rgba(255,255,255,.95)', color: 'var(--ink)', borderRadius: 18, padding: 14, border: 0, outline: 'none', resize: 'none', fontSize: 18, fontWeight: 600, minHeight: 90 }} />
          ) : (
            <div className="field"><label style={{ color: '#fff' }}>{t('bloom.pickJob')}</label>
              <div className="input"><select value={jobId} onChange={(e) => setJobId(e.target.value)}>{s.jobs.filter((j) => j.companyId === company?.id && j.status === 'open').map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}</select><ChevronDown size={18} /></div></div>
          )}
          {type === 'ask' ? poll.map((p, k) => <input key={k} aria-label={t('bloom.option', { n: k + 1 })} placeholder={t('bloom.option', { n: k + 1 })} value={p} onChange={(e) => setPoll(poll.map((x, j) => (j === k ? e.target.value : x)))} style={{ background: 'rgba(255,255,255,.9)', borderRadius: 12, padding: '10px 12px', border: 0, color: 'var(--ink)' }} />) : null}
          {docvLink ? <span className="tag teal lg" style={{ justifySelf: 'start' }}><Link2 size={14} />{t('bloom.docvSticker', { p: docvLink })}</span> : null}
        </div>
      </div>
      <div style={{ background: '#1f2023', padding: '12px 16px 18px', display: 'grid', gap: 12 }}>
        {err ? <Notice tone="red">{err}</Notice> : null}
        <div className="row-sm wrap">
          <label className="dark-pill">
            <span className="vo-badge" style={{ position: 'static', border: 0, background: '#000' }}>1</span>{t('bloom.viewOnce')}
            <Switch checked={viewOnce && audience === 'connections'} disabled={audience !== 'connections'} label={t('bloom.viewOnce')} onChange={setViewOnce} />
          </label>
          <label className="dark-pill" style={{ position: 'relative' }}>
            <select aria-label={t('bloom.audience')} value={audience} onChange={(e) => { setAudience(e.target.value as Audience); if (e.target.value !== 'connections') setViewOnce(false); }} style={{ background: 'transparent', border: 0, color: '#fff', appearance: 'none', fontWeight: 600, paddingInlineEnd: 18 }}>
              {(['connections', 'followers', 'everyone'] as Audience[]).map((a) => <option key={a} value={a} style={{ color: '#111' }}>{t('bloom.audienceIs', { a: t(`bloom.aud.${a}`) })}</option>)}
            </select><ChevronDown size={16} style={{ position: 'absolute', insetInlineEnd: 12 }} />
          </label>
        </div>
        {audience !== 'connections' ? <div className="xs" style={{ color: '#c4c7cd' }}>{t('bloom.voOnlyConnections')}</div> : null}
        <div className="chips tight" style={{ padding: 0, overflowX: 'auto' }}>
          {types.map((ty) => <button key={ty} type="button" aria-pressed={type === ty} className={`chip dark ${type === ty ? 'on' : ''}`} onClick={() => setType(ty)}>{TYPE_EMOJI[ty]} {t(`bloom.types.${ty}`)}</button>)}
        </div>
        <Button block disabled={!valid || usedToday >= RULES.bloom.maxPerDay} onClick={share}>{t('bloom.share')}</Button>
      </div>
      {sticker ? (
        <Sheet open onClose={() => setSticker(false)} title={t('bloom.stickers')}>
          <div className="stack-sm">
            <button type="button" className="menu-row" onClick={() => { setType('ask'); setSticker(false); }}>🗳️ {t('bloom.pollSticker')}</button>
            <button type="button" className="menu-row" onClick={() => { setType('ask'); setText(t('bloom.questionPh')); setSticker(false); }}><Type size={20} />{t('bloom.questionSticker')}</button>
            <div className="label mt-8">{t('bloom.docvLinkTitle')}</div>
            {projects.map((p) => <button key={p.id} type="button" className="menu-row" onClick={() => { setDocvLink(String(p.title)); setSticker(false); }}><Link2 size={20} />{String(p.title)}</button>)}
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}

export function useCompanyName(id: string) { return useStore((s) => companyById(s, id)?.name); }
