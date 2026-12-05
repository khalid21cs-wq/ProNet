import { useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Pin, Play, Search as SearchIcon, Send, X, Compass, Hand } from 'lucide-react';
import { useT } from '@/i18n';
import { toast, useStore } from '@/store/store';
import { actingAsCompany, companyById, fullName, isConnected, isFollowing, me, meId, myCompany, pendingSentTo, skillName } from '@/lib/selectors';
import { matchScore } from '@/lib/match';
import { matches } from '@/lib/search';
import { follow, unfollow } from '@/store/actions';
import type { Post } from '@/types';
import { Avatar, CompanyLogo, Name } from '@/components/Avatar';
import { DataState, EmptyState, useLoad } from '@/components/DataState';
import { useBack, TabScreen, Screen } from '@/components/Layout';
import { Button, Chip, Chips, IconButton } from '@/components/ui';
import { useSheets } from '@/components/Overlays';
import { useStore as useS } from '@/store/store';

const TOPICS = ['forYou', 'tech', 'aerospace', 'business', 'design', 'engineering', 'careers'] as const;

/* ---------------- EX-01 · Explore grid ---------------- */
export function Explore() {
  const { t, compact } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const goals = useS((st) => st.signup.goals ?? []);
  const sheets = useSheets();
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>('forYou');
  const q = useLoad(`explore-${topic}`);
  const live = s.settings.features.liveEvents ? s.events.filter((e) => e.live) : [];
  const posts = s.posts.filter((p) => !s.blocked.includes(p.authorId) && !p.hiddenByReports && (topic === 'forYou' || p.topic === topic || (topic === 'careers' && /#Jobs/i.test(JSON.stringify(p.nodes ?? '')))));
  const ordered = topic === 'forYou' && goals.includes('jobs') ? [...posts].sort((a) => (a.authorKind === 'company' ? -1 : 1)) : posts;
  return (
    <TabScreen placeholder={t('search.explore')}>
      <Chips label={t('explore.topics')}>{TOPICS.map((tp) => <Chip key={tp} on={topic === tp} onClick={() => setTopic(tp)}>{t(`explore.t.${tp}`)}</Chip>)}</Chips>
      {live.length ? (
        <>
          <div className="between pad-x"><h2 className="subtitle">{t('explore.live')}</h2><button type="button" className="link small" onClick={() => nav('/opportunities')}>{t('act.seeAll')}</button></div>
          <div className="hscroll">
            {live.map((e) => (
              <button key={e.id} type="button" className="live-card" onClick={() => nav(`/live/${e.id}`)}>
                <div className="thumb"><div className="xbox" /><div className="pills"><span className="tag live">● LIVE</span><span className="tag dark">{t('explore.watching', { n: compact(e.viewers ?? 0) })}</span></div></div>
                <div className="bold ellipsis">{e.title}</div>
              </button>
            ))}
          </div>
        </>
      ) : null}
      <DataState q={q} skeleton="grid" empty={ordered.length === 0} emptyIcon={<Compass />} emptyTitle={t('explore.emptyTopic', { topic: t(`explore.t.${topic === 'forYou' ? 'tech' : topic}`) })} emptyBody={t('explore.emptyTopicBody')}
        emptyAction={<div className="stack-sm" style={{ justifyItems: 'center' }}>
          <Button size="md" onClick={() => nav('/compose')}>{t('explore.createPost')}</Button>
          <button type="button" className="link-btn" onClick={() => toast('explore.topicFollowed')}>{t('explore.followTopic')}</button>
        </div>}>
        <div className="grid3">
          {ordered.flatMap((p, i) => [p, ...(i % 3 === 1 ? [p] : [])]).map((p, i) => <Tile key={`${p.id}-${i}`} post={p} variant={i} onClick={() => nav(`/post/${p.id}`)}
            onLongPress={() => sheets.open({ type: 'report', target: 'post', id: p.id })} />)}
        </div>
      </DataState>
    </TabScreen>
  );
}

/** Long-press (or right-click) a tile → Report (SAFE-01). */
function useLongPress(cb: () => void) {
  const timer = useRef<number | null>(null);
  const fired = useRef(false);
  const clear = () => { if (timer.current) window.clearTimeout(timer.current); timer.current = null; };
  return {
    onPointerDown: () => { fired.current = false; clear(); timer.current = window.setTimeout(() => { fired.current = true; cb(); }, 550); },
    onPointerUp: clear, onPointerLeave: clear,
    onContextMenu: (e: React.MouseEvent) => { e.preventDefault(); clear(); fired.current = true; cb(); },
    onClickCapture: (e: React.MouseEvent) => { if (fired.current) { e.stopPropagation(); e.preventDefault(); fired.current = false; } },
  };
}

function Tile({ post, variant, onClick, onLongPress }: { post: Post; variant: number; onClick: () => void; onLongPress: () => void }) {
  const { t } = useT();
  const lp = useLongPress(onLongPress);
  const isVideo = post.format === 'video' || post.nodes?.some((n) => n.media === 'video');
  const quote = post.format === 'pronode' && !post.nodes?.[0].media && variant % 2 === 1;
  if (quote) {
    return (
      <button type="button" className="tile quote" onClick={onClick} {...lp} aria-label={post.nodes?.[0].text}>
        <span className="clamp-3" dir="auto">“{post.nodes?.[0].text.slice(0, 70)}”</span>
        <span className="tag" style={{ background: '#fff', alignSelf: 'flex-start' }}>ProNode</span>
      </button>
    );
  }
  return (
    <button type="button" className={`tile ${isVideo ? 'tall' : ''}`} onClick={onClick} {...lp} aria-label={post.title ?? post.caption ?? post.nodes?.[0].text}>
      <span className="xbox" />
      {isVideo ? <span className="dur"><Play size={12} fill="#fff" /> 0:{String(post.videoSeconds ?? 45).padStart(2, '0')}</span> : null}
      {post.format === 'long' ? <span className="label clamp-2 bold">{post.title}</span> : null}
      <span className="sr-only">{t('post.a11y')}</span>
    </button>
  );
}

/* ---------------- EX-02 · Live event viewer (v1: embedded external stream) ---------------- */
export function LiveViewer() {
  const { id } = useParams();
  const { t, compact } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const e = s.events.find((x) => x.id === id);
  const [qs, setQs] = useState([
    { id: 'q1', who: 'Muna', text: t('explore.sampleQ1'), pinned: true },
    { id: 'q2', who: 'Salim', text: t('explore.sampleQ2') },
    { id: 'q3', who: 'Aisha', text: t('explore.sampleQ3') },
  ]);
  const [text, setText] = useState('');
  const [params] = useSearchParams();
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [muted, setMuted] = useState<string[]>([]);
  const [hand, setHand] = useState(false);
  if (!e) return null;
  const host = s.companies.find((c) => c.name === e.host);
  // Host tools: the hosting company's team can pin, remove questions and mute people (?host=1 previews it).
  const isHost = params.get('host') === '1' || (!!host && actingAsCompany(s) && myCompany(s)?.id === host.id);
  const pinned = qs.find((q) => q.pinned);
  return (
    <div className="screen" style={{ background: '#3a3b3f', color: '#fff' }}>
      <div className="row" style={{ padding: '12px 8px 0' }}>
        <IconButton label={t('nav.close')} className="on-dark" onClick={() => nav(-1)}><X /></IconButton>
        <span className="tag live lg">● LIVE</span><span className="tag dark lg">{t('explore.watching', { n: compact(e.viewers ?? 0) })}</span>
      </div>
      <div className="row pad">
        <span className="logo-sq" style={{ width: 48, height: 48 }}>{e.host.slice(0, 2).toUpperCase()}</span>
        <div className="grow"><div className="bold">{e.title}</div><div className="small" style={{ opacity: 0.75 }}>{t('opp.hostedBy', { h: e.host })}</div></div>
        <Button size="sm" variant="secondary" onClick={() => { if (host) follow(host.id); toast('toast.followed', { name: e.host }); }}>{t('act.follow')}</Button>
      </div>
      <div className="grow" style={{ display: 'grid', placeItems: 'center', position: 'relative' }}>
        <div className="stack-sm center" style={{ opacity: 0.85 }}>
          <span>{t('explore.liveVideo')}</span>
          <a href={e.streamUrl} target="_blank" rel="noreferrer" className="row-sm" style={{ color: '#7fd9cf', justifyContent: 'center' }}><ExternalLink size={16} />{t('explore.openStream')}</a>
          <span className="xs" style={{ opacity: 0.7 }}>{t('explore.externalNote')}</span>
        </div>
        {pinned ? <div className="card" style={{ position: 'absolute', top: 10, insetInline: 16, background: 'rgba(255,255,255,.95)', color: 'var(--ink)', padding: 10 }}><div className="row-sm xs muted"><Pin size={12} />{t('explore.pinned')}</div><div className="small"><b>{pinned.who}</b> {pinned.text}</div></div> : null}
      </div>
      <div className="stack-sm" style={{ padding: '0 16px 8px' }} aria-live="polite">
        {qs.filter((q) => !q.pinned && !muted.includes(q.who)).slice(-4).map((q) => (
          <div key={q.id} className="row-sm" style={{ alignItems: 'flex-start', position: 'relative' }}>
            <span className="avatar" style={{ width: 32, height: 32, background: '#5d5f64', borderRadius: '50%' }} />
            <button type="button" className="grow" style={{ textAlign: 'start', color: 'inherit' }} onClick={() => setMenuFor(menuFor === q.id ? null : q.id)} aria-haspopup="menu" aria-expanded={menuFor === q.id}>
              <div className="small bold">{q.who}</div><div className="small" style={{ opacity: 0.9 }} dir="auto">{q.text}</div>
            </button>
            {menuFor === q.id ? (
              <div className="host-menu" role="menu">
                {isHost ? <>
                  <div className="overline">{t('explore.hostTools')}</div>
                  <button type="button" role="menuitem" onClick={() => { setQs(qs.map((x) => ({ ...x, pinned: x.id === q.id }))); setMenuFor(null); }}>{t('explore.pinQ')}</button>
                  <button type="button" role="menuitem" className="red" onClick={() => { setQs(qs.filter((x) => x.id !== q.id)); setMenuFor(null); }}>{t('explore.removeQ')}</button>
                  <button type="button" role="menuitem" onClick={() => { setMuted([...muted, q.who]); setMenuFor(null); }}>{t('explore.mute', { name: q.who })}</button>
                </> : <button type="button" role="menuitem" className="red" onClick={() => { setMenuFor(null); toast('toast.reported'); }}>{t('act.report')}</button>}
              </div>
            ) : null}
          </div>
        ))}
      </div>
      <div className="row" style={{ padding: '8px 12px 18px' }}>
        <label className="grow" style={{ background: 'rgba(255,255,255,.12)', borderRadius: 24, minHeight: 48, display: 'flex', alignItems: 'center', padding: '0 16px' }}>
          <input aria-label={t('explore.ask')} placeholder={t('explore.ask')} value={text} onChange={(ev) => setText(ev.target.value)} style={{ background: 'transparent', border: 0, outline: 'none', color: '#fff', flex: 1 }} dir="auto" />
        </label>
        <button type="button" className={`round-dark ${hand ? 'on' : ''}`} aria-label={t('explore.raiseHand')} aria-pressed={hand} onClick={() => { setHand(!hand); if (!hand) toast('explore.handRaised'); }}><Hand size={20} /></button>
        <button type="button" className="round-dark" aria-label={t('act.send')} disabled={!text.trim()} onClick={() => { setQs([...qs, { id: String(Date.now()), who: me(s).firstName, text }]); setText(''); }}><Send size={20} className="flip" /></button>
      </div>
    </div>
  );
}

/* ---------------- EX-03 · Search results ---------------- */
type Kind = 'all' | 'people' | 'jobs' | 'posts' | 'courses' | 'companies';
export function SearchScreen() {
  const { t, lang } = useT();
  const nav = useNavigate();
  const back = useBack();
  const sheets = useSheets();
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get('q') ?? '');
  const [kind, setKind] = useState<Kind>('all');
  const s = useStore((st) => st);
  const qy = params.get('q') ?? '';
  const q = useLoad(`search-${qy}-${kind}`, 300);
  const res = useMemo(() => {
    if (!qy.trim()) return { people: [], jobs: [], posts: [], courses: [], companies: [] };
    return {
      people: s.users.filter((u) => u.id !== meId(s) && !s.blocked.includes(u.id) && (!u.hideFromSearch || isConnected(s, u.id))
        && matches(qy, u.firstName, u.lastName, u.nameAlt, u.username, u.headline, ...u.skills.map((k) => skillName(s, k.skillId, 'en')), ...u.skills.map((k) => skillName(s, k.skillId, 'ar')))),
      jobs: s.jobs.filter((j) => j.status === 'open' && !j.hiddenByReports && matches(qy, j.title, companyById(s, j.companyId)?.name, ...j.skills.map((k) => skillName(s, k, lang)))),
      posts: s.posts.filter((p) => !p.hiddenByReports && !s.blocked.includes(p.authorId) && matches(qy, p.title, p.body, p.caption, ...(p.nodes ?? []).map((n) => n.text))),
      courses: s.courses.filter((c) => matches(qy, c.title, skillName(s, c.skillId, 'en'), skillName(s, c.skillId, 'ar'))),
      companies: s.companies.filter((c) => c.status === 'approved' && matches(qy, c.name, c.industry, c.tagline)),
    };
  }, [qy, s, lang]);
  const total = res.people.length + res.jobs.length + res.posts.length + res.courses.length + res.companies.length;
  const show = (k: Kind) => kind === 'all' || kind === k;
  const limit = kind === 'all' ? 3 : 50;
  return (
    <Screen header={
      <div className="topbar" style={{ gap: 8 }}>
        <IconButton label={t('nav.back')} onClick={back}><ArrowLeft className="flip" /></IconButton>
        <form className="searchbox focus" role="search" onSubmit={(e) => { e.preventDefault(); setParams({ q: text }); }}>
          <SearchIcon size={18} aria-hidden />
          <input autoFocus aria-label={t('nav.search')} placeholder={t('nav.search')} value={text} onChange={(e) => { setText(e.target.value); setParams({ q: e.target.value }, { replace: true }); }} dir="auto" />
          {text ? <button type="button" aria-label={t('act.clear')} onClick={() => { setText(''); setParams({}); }}><X size={18} /></button> : null}
        </form>
      </div>}>
      <Chips>{(['all', 'people', 'jobs', 'posts', 'courses', 'companies'] as Kind[]).map((k) => <Chip key={k} on={kind === k} onClick={() => setKind(k)}>{t(`explore.k.${k}`)}</Chip>)}</Chips>
      {!qy.trim() ? (
        <div className="pad stack">
          <div className="overline">{t('explore.try')}</div>
          <div className="row-sm wrap">{['UX design', '#Jobs', 'Python', 'سالم', 'Northstar', 'React'].map((x) => <Chip key={x} onClick={() => { setText(x); setParams({ q: x }); }}>{x}</Chip>)}</div>
          <p className="small muted" style={{ margin: 0 }}>{t('explore.searchHint')}</p>
        </div>
      ) : (
        <DataState q={q} empty={total === 0} emptyIcon={<SearchIcon />} emptyTitle={t('explore.noResults2')} emptyBody={t('explore.noResultsBody')}
          emptyAction={<div className="stack-sm" style={{ justifyItems: 'start', width: '100%', textAlign: 'start', paddingTop: 16 }}>
            <div className="small muted">{t('explore.tryInstead')}</div>
            <div className="row-sm wrap">{[qy.trim().split(/\s+/)[0], ...(/[\u0600-\u06FF]/.test(qy) ? ['Engineer', 'Design'] : ['مصمم', 'Engineer', 'Internship'])].filter((x, i, a) => x && a.indexOf(x) === i && x !== qy.trim()).map((x) => <Chip key={x} onClick={() => { setText(x); setParams({ q: x }); }}><bdi>{x}</bdi></Chip>)}</div>
          </div>}>
          {show('people') && res.people.length ? (
            <section><div className="between pad-x" style={{ paddingTop: 12 }}><h2 className="subtitle">{t('explore.k.people')}</h2>{kind === 'all' && res.people.length > limit ? <button type="button" className="link small" onClick={() => setKind('people')}>{t('act.seeAll')}</button> : null}</div>
              {res.people.slice(0, limit).map((u) => {
                const rec = !!u.companyId; const conn = isConnected(s, u.id); const req = pendingSentTo(s, u.id); const fol = isFollowing(s, u.id);
                const mutual = (u.connections % 13) + 1;
                return (
                  <div key={u.id} className="list-row">
                    <button type="button" onClick={() => nav(`/u/${u.username}`)}><Avatar user={u} size={56} /></button>
                    <button type="button" className="grow" style={{ textAlign: 'start' }} onClick={() => nav(`/u/${u.username}`)}><Name user={u} /><div className="small muted ellipsis">{u.headline}</div><div className="xs muted">{t('explore.mutual', { n: mutual })}</div></button>
                    {conn ? <span className="tag teal">{t('explore.connected')}</span>
                      : rec ? <Button size="sm" variant={fol ? 'secondary' : 'outline'} onClick={() => (fol ? unfollow(u.id) : follow(u.id))}>{fol ? t('act.following') : t('act.follow')}</Button>
                      : <Button size="sm" variant="outline" disabled={req} onClick={() => sheets.open({ type: 'connect', userId: u.id })}>{req ? t('act.requested') : t('act.connect')}</Button>}
                  </div>
                );
              })}
            </section>
          ) : null}
          {show('jobs') && res.jobs.length ? (
            <section className="pad stack-sm"><h2 className="subtitle">{t('explore.k.jobs')}</h2>
              {res.jobs.slice(0, limit).map((j) => (
                <button key={j.id} type="button" className="card tap row" onClick={() => nav(`/job/${j.id}`)}>
                  <CompanyLogo company={companyById(s, j.companyId)} size={52} badge={false} />
                  <div className="grow"><div className="bold">{j.title}</div><div className="small muted">{companyById(s, j.companyId)?.name} · {j.remote ? t('opp.remote') : j.city} · {t(`jobType.${j.type}`)}</div>
                    <span className="tag teal" style={{ marginTop: 6 }}>{t('opp.matchN', { n: matchScore(s, j, me(s)).score })}</span></div>
                </button>
              ))}
            </section>
          ) : null}
          {show('companies') && res.companies.length ? (
            <section className="pad stack-sm"><h2 className="subtitle">{t('explore.k.companies')}</h2>
              {res.companies.slice(0, limit).map((c) => (
                <div key={c.id} className="row"><button type="button" onClick={() => nav(`/company/${c.id}`)}><CompanyLogo company={c} size={48} /></button>
                  <button type="button" className="grow" style={{ textAlign: 'start' }} onClick={() => nav(`/company/${c.id}`)}><div className="bold">{c.name}</div><div className="small muted">{c.industry} · {c.city}</div></button>
                  <Button size="sm" variant={isFollowing(s, c.id) ? 'secondary' : 'outline'} onClick={() => (isFollowing(s, c.id) ? unfollow(c.id) : follow(c.id))}>{isFollowing(s, c.id) ? t('act.following') : t('act.follow')}</Button></div>
              ))}
            </section>
          ) : null}
          {show('courses') && res.courses.length ? (
            <section className="pad stack-sm"><h2 className="subtitle">{t('explore.k.courses')}</h2>
              {res.courses.slice(0, limit).map((c) => <button key={c.id} type="button" className="card tap" onClick={() => nav(`/course/${c.id}`)}><div className="bold">{c.title}</div><div className="small muted">{c.provider} · {t('time.minutes', { n: c.minutes })}</div></button>)}
            </section>
          ) : null}
          {show('posts') && res.posts.length ? (
            <section className="pad stack-sm"><h2 className="subtitle">{t('explore.k.posts')}</h2>
              {res.posts.slice(0, limit).map((p) => {
                const author = p.authorKind === 'user' ? s.users.find((u) => u.id === p.authorId) : undefined;
                return (
                  <button key={p.id} type="button" className="row" style={{ alignItems: 'flex-start', textAlign: 'start' }} onClick={() => nav(`/post/${p.id}`)}>
                    {author ? <Avatar user={author} size={44} /> : <CompanyLogo company={companyById(s, p.authorId)} size={44} />}
                    <div className="grow"><div className="bold">{author ? fullName(author) : companyById(s, p.authorId)?.name}</div><div className="small clamp-2" dir="auto">{p.title ?? p.caption ?? p.nodes?.[0].text}</div></div>
                  </button>
                );
              })}
            </section>
          ) : null}
          {total > 0 && ((kind === 'people' && !res.people.length) || (kind === 'jobs' && !res.jobs.length) || (kind === 'posts' && !res.posts.length) || (kind === 'courses' && !res.courses.length) || (kind === 'companies' && !res.companies.length))
            ? <EmptyState icon={<SearchIcon />} title={t('explore.noResults', { q: qy })} /> : null}
        </DataState>
      )}
    </Screen>
  );
}
