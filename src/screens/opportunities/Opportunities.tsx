import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Bookmark, Calendar, CalendarPlus, Check, ChevronRight, Clock, FileText, Flame, Link2, MapPin, MoreHorizontal, Play, Star, Video, X, Info, MessageCircle, UserPlus, Briefcase, Users } from 'lucide-react';
import { useT } from '@/i18n';
import { toast, useStore } from '@/store/store';
import { companyById, docvOf, fullName, isFollowing, me, myApplication, profileStrength, skillName, userById } from '@/lib/selectors';
import { matchScore, scoreWithSkill } from '@/lib/match';
import { daysSince } from '@/lib/rules';
import { track } from '@/lib/analytics';
import { applyToJob, completeCourse, follow, registerEvent, startCourse, toggleSaveJob, unfollow, withdrawApplication } from '@/store/actions';
import type { AppStatus, Job } from '@/types';
import { Avatar, CompanyLogo } from '@/components/Avatar';
import { DataState, useLoad } from '@/components/DataState';
import { Header, Screen, TabScreen } from '@/components/Layout';
import { FLOW, JobRow, MatchRing, MatchedJobCard, StatusPill, StatusSteps, noResponse, payLabel } from '@/components/Opp';
import { Button, Chip, Chips, IconButton, Notice, Placeholder, Switch, TextField } from '@/components/ui';
import { Modal, Sheet, useSheets } from '@/components/Overlays';

type OppChip = 'all' | 'jobs' | 'internship' | 'part_time' | 'full_time' | 'gig' | 'freelance' | 'courses' | 'events';
const TRACK_TILES: { key: AppStatus | 'all' | 'saved' | 'referred'; cls: string }[] = [
  { key: 'all', cls: 'st-applied' }, { key: 'in_review', cls: 'st-in_review' }, { key: 'shortlisted', cls: 'st-shortlisted' },
  { key: 'interview', cls: 'st-interview' }, { key: 'accepted', cls: 'st-accepted' }, { key: 'hired', cls: 'st-accepted' },
  { key: 'saved', cls: 'st-withdrawn' }, { key: 'referred', cls: 'st-withdrawn' }, { key: 'not_selected', cls: 'st-not_selected' },
];

function useMyApps() {
  return useStore((s) => s.applications.filter((a) => a.userId === me(s).id));
}

/* ---------------- OP-01 · Opportunities ---------------- */
export function Opportunities() {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const [chip, setChip] = useState<OppChip>(s.viewProfile === 'job_seeker' ? 'jobs' : 'all');
  const q = useLoad(`opp-${chip}`);
  const apps = useMyApps();
  const user = me(s);
  const counts = (k: string) => k === 'all' ? apps.length : k === 'saved' ? s.jobs.filter((j) => j.saved).length : k === 'referred' ? s.jobs.filter((j) => j.referredBy).length : apps.filter((a) => a.status === k).length;
  const jobs = useMemo(() => s.jobs
    .filter((j) => j.status === 'open' && !j.hiddenByReports && !s.applications.some((a) => a.jobId === j.id && a.userId === user.id))
    .filter((j) => chip === 'all' ? true : chip === 'jobs' ? ['part_time', 'full_time', 'freelance'].includes(j.type) : j.type === chip)
    .map((j) => ({ j, m: matchScore(s, j, user).score })).sort((a, b) => b.m - a.m), [s, chip, user]);
  const chips: OppChip[] = ['all', 'jobs', 'internship', 'part_time', 'full_time', 'gig', 'freelance', 'courses', 'events'];
  return (
    <TabScreen placeholder={t('search.opportunities')}>
      <Chips label={t('opp.filters')}>{chips.map((c) => <Chip key={c} on={chip === c} onClick={() => setChip(c)}>{t(`opp.chips.${c}`)}</Chip>)}</Chips>
      <div className="between pad-x"><span className="overline">{t('opp.tracking')}</span><button type="button" className="link small" onClick={() => nav('/applications')}>{t('act.seeAll')} <ChevronRight size={14} className="flip" /></button></div>
      {apps.length === 0 || q.forceEmpty ? (
        // EMPTY-OP · "No applications yet" replaces the zero tiles
        <div className="pad-x" style={{ paddingTop: 4 }}>
          <div className="card soft row" style={{ alignItems: 'flex-start' }}>
            <span className="circle-ic"><Briefcase size={20} /></span>
            <div className="grow"><div className="subtitle">{t('opp.noAppsTitle')}</div><div className="small muted">{t('opp.noAppsIntro')}</div></div>
          </div>
        </div>
      ) : <div className="hscroll" role="list">
        {TRACK_TILES.map((tile) => (
          <button key={tile.key} type="button" role="listitem" className={`track-tile ${tile.cls}`} style={{ background: 'var(--b)', color: 'var(--c)', width: 92 }} onClick={() => nav(`/applications?f=${tile.key}`)}>
            <span className="n">{counts(tile.key)}</span><span className="l">{tile.key === 'all' ? t('status.all') : t(`status.${tile.key}`)}</span>
          </button>
        ))}
      </div>}
      <DataState q={{ ...q, forceEmpty: false }} skeleton="cards" empty={chip === 'courses' ? s.courses.length === 0 : chip === 'events' ? s.events.length === 0 : jobs.length === 0}
        emptyIcon={<Briefcase />} emptyTitle={t('opp.emptyTitle')} emptyBody={t('opp.emptyBody')} emptyAction={<Button variant="secondary" size="md" onClick={() => nav('/me/edit')}>{t('opp.improveDocv')}</Button>}>
        {chip === 'courses' ? (
          <div className="pad stack">{s.courses.map((c) => <CourseRow key={c.id} id={c.id} />)}</div>
        ) : chip === 'events' ? (
          <div className="pad stack">{s.events.map((e) => (
            <button key={e.id} type="button" className="card tap stack-sm" onClick={() => nav(e.live ? `/live/${e.id}` : `/event/${e.id}`)}>
              <div className="row-sm">{e.live ? <span className="tag live">● LIVE</span> : <span className="tag purple">{t(`opp.eventKind.${e.kind}`)}</span>}{e.registered ? <span className="tag green"><Check size={12} />{t('opp.registered')}</span> : null}</div>
              <div className="subtitle">{e.title}</div><div className="small muted">{t('opp.hostedBy', { h: e.host })} · {e.venue}</div>
            </button>
          ))}</div>
        ) : (
          <>
            <h2 className="subtitle pad-x" style={{ paddingTop: 8 }}>{t('opp.matched')}</h2>
            {apps.length === 0 || q.forceEmpty ? <>
              <div className="pad stack">{jobs.slice(0, 3).map(({ j }) => <MatchedJobCard key={j.id} job={j} />)}</div>
              <div className="pad-x" style={{ paddingBottom: 16 }}><Button variant="outline" block onClick={() => setChip('jobs')}>{t('opp.seeAllMatches')}</Button></div>
            </> : <div className="pad stack">{jobs.slice(0, 6).map(({ j }) => <MatchedJobCard key={j.id} job={j} />)}</div>}
            <h2 className="subtitle pad-x"><Flame size={18} style={{ verticalAlign: -3, color: 'var(--red)' }} /> {t('opp.upskill')}</h2>
            <div className="hscroll">{s.courses.filter((c) => !c.completed).map((c) => (
              <button key={c.id} type="button" className="card stack-sm" style={{ width: 200, textAlign: 'start' }} onClick={() => nav(`/course/${c.id}`)}>
                <Placeholder ratio="r16x10" style={{ margin: '-16px -16px 4px', borderRadius: '16px 16px 0 0' }} />
                <div className="bold clamp-2">{c.title}</div><div className="xs muted">{t('time.minutes', { n: c.minutes })} · {t(`level.${c.level}`)}</div>
              </button>
            ))}</div>
          </>
        )}
      </DataState>
    </TabScreen>
  );
}

function CourseRow({ id }: { id: string }) {
  const { t, lang } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const c = s.courses.find((x) => x.id === id)!;
  return (
    <button type="button" className="card tap row" onClick={() => nav(`/course/${c.id}`)}>
      <span className="logo-sq" style={{ width: 52, height: 52 }}><Play size={20} /></span>
      <div className="grow"><div className="bold">{c.title}</div><div className="small muted">{t('time.minutes', { n: c.minutes })} · {skillName(s, c.skillId, lang)} · {c.free ? t('opp.free') : ''}</div></div>
      {c.completed ? <span className="tag green"><Check size={12} />{t('opp.done')}</span> : null}
    </button>
  );
}

/* ---------------- OP-02 · Job detail (+ OP-03 apply sheet) ---------------- */
export function JobDetail() {
  const { id } = useParams();
  const { t, ago, month, date, lang } = useT();
  const nav = useNavigate();
  const sheets = useSheets();
  const [params, setParams] = useSearchParams();
  const s = useStore((st) => st);
  const job = s.jobs.find((j) => j.id === id);
  const [tab, setTab] = useState<'overview' | 'requirements' | 'company'>('overview');
  const [ask, setAsk] = useState(false);
  const [menu, setMenu] = useState(false);
  const q = useLoad(`job-${id}`);
  useEffect(() => { if (job) track('job_viewed'); }, [job?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!job) return <Screen header={<Header back />}><DataState q={q} empty emptyTitle={t('opp.jobGone')}><span /></DataState></Screen>;
  const co = companyById(s, job.companyId);
  const user = me(s);
  const m = matchScore(s, job, user);
  const app = myApplication(s, job.id);
  const applyOpen = params.get('apply') === '1' && !app && job.status === 'open';
  const recruiter = userById(s, job.recruiterId);
  const chat = s.chats.find((c) => c.withId === job.recruiterId);
  const skillLines = m.lines.filter((l) => l.part === 'skills');
  const other = m.lines.filter((l) => l.part !== 'skills');
  return (
    <Screen header={<Header back end={<div className="row-sm" style={{ gap: 0 }}>
      <IconButton label={t('act.copyLink')} onClick={() => { navigator.clipboard?.writeText(`https://pronet.om/j/${job.id}`).catch(() => {}); toast('toast.linkCopied'); }}><Link2 /></IconButton>
      <IconButton label={t('act.save')} aria-pressed={!!job.saved} onClick={() => toggleSaveJob(job.id)}><Bookmark fill={job.saved ? 'currentColor' : 'none'} className={job.saved ? 'teal' : ''} /></IconButton>
      <IconButton label={t('nav.more')} onClick={() => setMenu(true)}><MoreHorizontal /></IconButton>
    </div>} />}
      footer={app ? (
        <button type="button" className="between card" onClick={() => nav('/applications')}><span className="row-sm"><StatusPill status={app.status} app={app} /></span><span className="link">{t('opp.viewStatus')}</span></button>
      ) : job.status !== 'open' ? <Button block disabled>{job.status === 'draft' ? t('opp.draftJob') : t('opp.closed')}</Button> : (
        <div className="row"><Button block onClick={() => setParams({ apply: '1' })}>{t('opp.applyDocv')}</Button><Button variant="secondary" onClick={() => (chat ? nav(`/chat/${chat.id}`) : setAsk(true))} style={{ minWidth: 110 }}>{t('opp.ask')}</Button></div>
      )}>
      <DataState q={q} skeleton="detail">
        <div className="pad stack">
          <button type="button" style={{ justifySelf: 'start' }} onClick={() => nav(`/company/${co?.id}`)}><CompanyLogo company={co} size={72} /></button>
          <h1 className="title-xl">{job.title}</h1>
          <div className="muted">{co?.name} · {job.remote ? t('opp.remote') : job.city} · {t('opp.posted', { t: ago(job.postedAt) })} · {t('opp.applicants', { n: job.applicants })}</div>
          {job.status === 'draft' ? <Notice tone="amber" icon={<Info size={18} />}>{t('opp.draftNotice')}</Notice> : null}
        </div>
        <div className="pad-x"><div className="seg">{(['overview', 'requirements', 'company'] as const).map((k) => <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t(`opp.tabs.${k}`)}</button>)}</div></div>
        {tab === 'overview' ? (
          <div className="pad stack-lg">
            <div className="fact-grid">
              <div className="fact"><div className="k">{t('opp.type')}</div><div className="v">{t(`jobType.${job.type}`)}</div></div>
              <div className="fact"><div className="k">{t('opp.pay')}</div><div className={`v ${job.unpaid ? 'red' : ''}`}>{payLabel(t, job)}</div></div>
              <div className="fact"><div className="k">{t('opp.hours')}</div><div className="v">{t('units.hoursWeek', { n: job.hoursPerWeek })}</div></div>
              <div className="fact"><div className="k">{t('opp.starts')}</div><div className="v">{month(job.startDate)}</div></div>
              <div className="fact"><div className="k">{t('opp.duration')}</div><div className="v">{job.durationMonths ? (job.durationMonths === 1 ? t('units.month') : t('units.months', { n: job.durationMonths })) : t('opp.permanent')}</div></div>
              <div className="fact"><div className="k">{t('opp.location')}</div><div className="v">{job.remote ? t('opp.remote') : job.hybrid ? `${job.city} · ${t('opp.hybrid')}` : job.city}</div></div>
            </div>
            <section>
              <div className="between"><h2 className="subtitle">{t('opp.whyMatch', { n: m.score })}</h2><MatchRing value={m.score} size={52} label="" /></div>
              <p className="xs muted" style={{ margin: '4px 0 8px' }}>{t('opp.whyExplain')}</p>
              {skillLines.map((l) => {
                const sk = l.skill!;
                const course = sk.courseId ? s.courses.find((c) => c.id === sk.courseId) : undefined;
                return (
                  <div key={sk.id} className="why">
                    <span className={`ic ${l.ok === 'full' ? 'ok' : l.ok === 'half' ? 'half' : 'no'}`}>{l.ok === 'none' ? <X size={14} /> : <Check size={14} />}</span>
                    <div>
                      <div><b>{skillName(s, sk.id, lang)}</b> — {sk.state === 'vouched' ? t('opp.vouchedBy', { n: sk.vouches }) : sk.state === 'unvouched' ? t('opp.unvouched') : t('opp.missing')}</div>
                      {sk.state !== 'vouched' ? (course
                        ? <button type="button" className="link small" style={{ minHeight: 32 }} onClick={() => nav(`/course/${course.id}?job=${job.id}`)}>{t('opp.fixCourse', { c: course.title, n: Math.round(sk.gain) })}</button>
                        : <span className="small muted">{t('opp.fixVouch', { n: Math.round(sk.gain) })}</span>) : null}
                    </div>
                    <span className="small muted">+{Math.round(l.points)}</span>
                  </div>
                );
              })}
              {other.map((l) => (
                <div key={l.part} className="why">
                  <span className={`ic ${l.ok === 'full' ? 'ok' : l.ok === 'half' ? 'half' : 'no'}`}>{l.ok === 'none' ? <X size={14} /> : <Check size={14} />}</span>
                  <div>{t(`opp.part.${l.part}.${l.ok}`, { n: profileStrength(s, user.id).pct })}</div>
                  <span className="small muted">+{Math.round(l.points)}</span>
                </div>
              ))}
            </section>
            <section className="stack-sm"><h2 className="subtitle">{t('opp.aboutRole')}</h2><p style={{ margin: 0 }} dir="auto">{job.description}</p>
              <div className="small muted">{t('opp.closes', { d: date(job.endsAt) })}</div></section>
          </div>
        ) : tab === 'requirements' ? (
          <div className="pad stack-lg">
            {job.requirements ? <section className="stack-sm"><h2 className="subtitle">{t('ws.requirements')}</h2><div style={{ whiteSpace: 'pre-line' }} dir="auto">{job.requirements}</div></section> : null}
            <section className="stack-sm"><h2 className="subtitle">{t('opp.reqSkills')}</h2>
              {skillLines.map((l) => <div key={l.skill!.id} className="between"><span>{skillName(s, l.skill!.id, lang)}</span>
                <span className={`tag ${l.ok === 'full' ? 'green' : l.ok === 'half' ? 'amber' : 'red'}`}>{l.ok === 'full' ? t('opp.youVouched') : l.ok === 'half' ? t('opp.youUnvouched') : t('opp.youMissing')}</span></div>)}
            </section>
            {job.screening.length ? <section className="stack-sm"><h2 className="subtitle">{t('opp.screening')}</h2>{job.screening.map((sq) => <div key={sq.id} className="card soft small">{sq.text}{sq.required ? <span className="red"> *</span> : <span className="muted"> · {t('opp.optional')}</span>}</div>)}</section> : null}
            <section className="stack-sm"><h2 className="subtitle">{t('opp.field')}</h2><div>{t(`fields.${job.field}`)}</div></section>
            <Notice tone="blue" icon={<Info size={18} />}>{t('opp.noPayRule')}</Notice>
          </div>
        ) : (
          <div className="pad stack-lg">
            <div className="row"><CompanyLogo company={co} size={56} /><div className="grow"><div className="bold">{co?.name}</div><div className="small muted">{co?.industry} · {co?.size} · {co?.city}</div></div>
              <Button size="sm" variant={isFollowing(s, co!.id) ? 'secondary' : 'outline'} onClick={() => (isFollowing(s, co!.id) ? unfollow(co!.id) : follow(co!.id))}>{isFollowing(s, co!.id) ? t('act.following') : t('act.follow')}</Button></div>
            <p style={{ margin: 0 }}>{co?.about}</p>
            {recruiter ? <div className="row"><Avatar user={recruiter} size={40} /><div className="grow"><div className="bold">{fullName(recruiter)}</div><div className="small muted">{t('opp.recruiterFor')}</div></div></div> : null}
            <Button variant="secondary" onClick={() => nav(`/company/${co?.id}`)}>{t('opp.viewCompany')}</Button>
          </div>
        )}
      </DataState>
      {applyOpen ? <ApplySheet job={job} onClose={() => setParams({})} /> : null}
      {ask ? (
        <Sheet open onClose={() => setAsk(false)} title={t('opp.askTitle')}>
          <div className="stack">
            <p className="muted" style={{ margin: 0 }}>{t('opp.askBody', { name: recruiter?.firstName ?? '' })}</p>
            <Button block onClick={() => { setAsk(false); setParams({ apply: '1' }); }}>{t('opp.applyDocv')}</Button>
            {recruiter ? <Button block variant="secondary" onClick={() => { setAsk(false); sheets.open({ type: 'connect', userId: recruiter.id }); }}><UserPlus size={18} />{t('opp.connectRecruiter', { name: recruiter.firstName })}</Button> : null}
          </div>
        </Sheet>
      ) : null}
      {menu ? (
        <Sheet open onClose={() => setMenu(false)} label={t('nav.more')}>
          <button type="button" className="menu-row" onClick={() => { toggleSaveJob(job.id); setMenu(false); }}><Bookmark size={20} />{job.saved ? t('post.menu.unsave') : t('act.save')}</button>
          <button type="button" className="menu-row red" onClick={() => { setMenu(false); sheets.open({ type: 'report', target: 'job', id: job.id, preview: job.title }); }}>⚑ {t('opp.reportJob')}</button>
        </Sheet>
      ) : null}
    </Screen>
  );
}

/* OP-03 · Apply slide-up: DOCV attached by default (one-tap), optional pitch, screening answers, privacy control. */
function ApplySheet({ job, onClose }: { job: Job; onClose: () => void }) {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const co = companyById(s, job.companyId);
  const user = me(s);
  const dv = docvOf(s, user.id);
  const ps = profileStrength(s, user.id).pct;
  const [pitch, setPitch] = useState(!!dv?.hasPitch);
  const [phone, setPhone] = useState(s.prefs.includePhoneOnPdf);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const missing = job.screening.some((q) => q.required && !answers[q.id]?.trim());
  const submit = () => {
    const r = applyToJob(job.id, answers, pitch, phone);
    if (!r.ok) return;
    toast('toast.applicationSent'); onClose(); nav('/applications?f=all');
  };
  return (
    <Sheet open onClose={onClose} title={t('opp.applyTo', { c: co?.name ?? '' })} footer={<Button block disabled={missing} onClick={submit}>{t('opp.submit')}</Button>}>
      <div className="stack">
        <div className="choice on" style={{ cursor: 'default' }}>
          <FileText size={22} className="teal" />
          <div className="grow"><div className="bold">{t('opp.myDocv', { name: fullName(user) })}</div><div className="small muted">{t('opp.docvMeta', { n: ps })}</div></div>
          <button type="button" className="link" onClick={() => nav('/me')}>{t('act.change')}</button>
        </div>
        <div className="choice" style={{ cursor: 'default' }}>
          <Video size={22} />
          <div className="grow"><div>{t('opp.attachPitch')}</div>{!dv?.hasPitch ? <div className="xs muted">{t('opp.noPitch')}</div> : null}</div>
          <Switch checked={pitch} disabled={!dv?.hasPitch} onChange={setPitch} label={t('opp.attachPitch')} />
        </div>
        {job.screening.map((sq) => (
          <TextField key={sq.id} label={`${sq.text}${sq.required ? ' *' : ` (${t('opp.optional')})`}`} value={answers[sq.id] ?? ''} onChange={(v) => setAnswers({ ...answers, [sq.id]: v })} multiline rows={3} max={1000} />
        ))}
        <div className="between" style={{ minHeight: 56 }}>
          <div><div>{t('opp.includePhone')}</div><div className="xs muted">{t('opp.includePhoneHint')}</div></div>
          <Switch checked={phone} onChange={setPhone} label={t('opp.includePhone')} />
        </div>
        <p className="xs muted" style={{ margin: 0 }}>{t('opp.oneApp')}</p>
      </div>
    </Sheet>
  );
}

/* ---------------- OP-04 · Applications tracker ---------------- */
export function Applications() {
  const { t, dayTime, ago } = useT();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const s = useStore((st) => st);
  const apps = useMyApps();
  const f = params.get('f') ?? 'all';
  const [withdraw, setWithdraw] = useState<string | null>(null);
  const [legend, setLegend] = useState(false);
  const q = useLoad(`apps-${f}`);
  const filters = ['all', 'in_review', 'shortlisted', 'interview', 'accepted', 'hired', 'not_selected', 'withdrawn', 'saved', 'referred'];
  const count = (k: string) => k === 'all' ? apps.length : k === 'saved' ? s.jobs.filter((j) => j.saved).length : k === 'referred' ? s.jobs.filter((j) => j.referredBy).length : apps.filter((a) => a.status === k).length;
  const list = f === 'all' ? apps : apps.filter((a) => a.status === f);
  const sorted = [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <Screen header={<Header back title={t('opp.myApps')} fallback="/opportunities" end={<IconButton label={t('opp.legend')} onClick={() => setLegend(true)}><Info /></IconButton>} />}>
      <Chips>{filters.map((k) => <Chip key={k} on={f === k} onClick={() => setParams({ f: k })} count={count(k)}>{k === 'all' ? t('status.all') : t(`status.${k}`)}</Chip>)}</Chips>
      <DataState q={q} skeleton="cards" empty={f === 'saved' ? count('saved') === 0 : f === 'referred' ? count('referred') === 0 : sorted.length === 0}
        emptyIcon={<Briefcase />} emptyTitle={t('opp.noApps')} emptyBody={t('opp.noAppsBody')} emptyAction={<Button size="md" onClick={() => nav('/opportunities')}>{t('opp.browse')}</Button>}>
        <div className="pad stack">
          {f === 'saved' ? s.jobs.filter((j) => j.saved).map((j) => <JobRow key={j.id} job={j} />)
            : f === 'referred' ? s.jobs.filter((j) => j.referredBy).map((j) => (
              <div key={j.id} className="stack-sm"><div className="xs muted">{t('opp.referredBy', { name: fullName(userById(s, j.referredBy!)) })}</div><JobRow job={j} /></div>
            ))
            : sorted.map((a) => {
              const job = s.jobs.find((j) => j.id === a.jobId)!;
              const co = companyById(s, job.companyId);
              const final = ['accepted', 'hired', 'not_selected', 'withdrawn'].includes(a.status);
              const sub = a.status === 'interview' && a.interviewAt ? t('opp.interviewAt', { t: dayTime(a.interviewAt) }) : noResponse(a) ? t('status.noResponse') : t('opp.updated', { t: ago(a.updatedAt) });
              return (
                <div key={a.id} className="card stack-sm">
                  <button type="button" className="row" style={{ textAlign: 'start' }} onClick={() => nav(`/job/${job.id}`)}>
                    <CompanyLogo company={co} size={52} />
                    <div className="grow"><div className="bold">{job.title}</div><div className="small muted">{co?.name} · {sub}</div></div>
                  </button>
                  <div className="between"><StatusPill status={a.status} app={a} />
                    {!final ? <button type="button" className="link small red" style={{ minHeight: 32 }} onClick={() => setWithdraw(a.id)}>{t('act.withdraw')}</button> : null}</div>
                  <StatusSteps status={a.status} history={a.status === 'not_selected' ? 'in_review' : 'applied'} />
                </div>
              );
            })}
        </div>
      </DataState>
      <Modal open={!!withdraw} onClose={() => setWithdraw(null)} label={t('opp.withdrawTitle')}>
        <div className="stack"><h2 className="title">{t('opp.withdrawTitle')}</h2><p className="muted" style={{ margin: 0 }}>{t('opp.withdrawBody')}</p>
          <div className="row"><Button variant="secondary" block onClick={() => setWithdraw(null)}>{t('act.cancel')}</Button><Button variant="danger-fill" block onClick={() => { withdrawApplication(withdraw!); setWithdraw(null); }}>{t('act.withdraw')}</Button></div></div>
      </Modal>
      <Sheet open={legend} onClose={() => setLegend(false)} title={t('opp.legend')}>
        <div className="stack">
          <p className="small muted" style={{ margin: 0 }}>{t('opp.legendBody')}</p>
          {FLOW.map((st, i) => <div key={st} className="row"><span className="bold muted" style={{ width: 20 }}>{i + 1}</span><StatusPill status={st} /></div>)}
          <div className="row"><span style={{ width: 20 }} /><StatusPill status="not_selected" /><span className="xs muted">{t('opp.exitRecruiter')}</span></div>
          <div className="row"><span style={{ width: 20 }} /><StatusPill status="withdrawn" /><span className="xs muted">{t('opp.exitStudent')}</span></div>
          <p className="xs muted" style={{ margin: 0 }}>{t('opp.legendNote', { n: 30 })}</p>
        </div>
      </Sheet>
    </Screen>
  );
}

/* ---------------- OP-05 · Course detail ---------------- */
export function CourseDetail() {
  const { id } = useParams();
  const { t, num, lang } = useT();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const s = useStore((st) => st);
  const c = s.courses.find((x) => x.id === id);
  const q = useLoad(`course-${id}`);
  if (!c) return <Screen header={<Header back />}><DataState q={q} empty><span /></DataState></Screen>;
  const user = me(s);
  const related = s.jobs.filter((j) => j.skills.includes(c.skillId) && j.status === 'open');
  const focus = s.jobs.find((j) => j.id === params.get('job')) ?? related.find((j) => j.saved) ?? related[0];
  const savedRelated = related.filter((j) => j.saved || j.id === focus?.id);
  return (
    <div className="screen">
      <main className="body">
        <div style={{ position: 'relative' }}>
          <Placeholder ratio="r16x10" style={{ marginTop: 0 }}><span style={{ width: 64, height: 64, borderRadius: '50%', background: '#fff', display: 'grid', placeItems: 'center', position: 'relative' }}><Play /></span></Placeholder>
          <IconButton label={t('nav.back')} className="filled" style={{ position: 'absolute', top: 12, insetInlineStart: 12 }} onClick={() => nav(-1)}>←</IconButton>
        </div>
        <DataState q={q} skeleton="detail">
          <div className="pad stack-lg">
            <div className="stack-sm"><h1 className="title-lg">{c.title}</h1><div className="muted">{c.provider}</div>
              <div className="row-sm wrap"><span className="tag">{t('time.minutes', { n: c.minutes })}</span><span className="tag">{t(`level.${c.level}`)}</span>{c.free ? <span className="tag">{t('opp.free')}</span> : null}<span className="tag"><Star size={12} /> {c.rating} ({num(c.ratings)})</span><span className="tag teal">{skillName(s, c.skillId, lang)}</span></div></div>
            {focus && !user.skills.some((k) => k.skillId === c.skillId) ? (
              <div className="card teal">
                <div className="bold teal">{t('opp.raises', { n: savedRelated.length || 1 })}</div>
                <div className="small teal">{s.companies.find((x) => x.id === focus.companyId)?.name} {focus.title} {matchScore(s, focus, user).score}% → {scoreWithSkill(s, focus, c.skillId)}%</div>
                <div className="xs muted">{t('opp.raisesNote')}</div>
              </div>
            ) : null}
            <section className="stack-sm"><h2 className="subtitle">{t('opp.learn', { n: c.lessons.length })}</h2>
              {c.lessons.map((l, i) => <div key={i} className="card between" style={{ padding: '12px 14px' }}><span>{i + 1}  {l.title}</span><span className="small muted">{t('time.minutes', { n: l.minutes })}</span></div>)}</section>
            <div className="notice grey"><FileText size={18} />{c.completed ? t('opp.certInDocv') : t('opp.certNote')}</div>
            <p className="xs muted" style={{ margin: 0 }}>{t('opp.partnerNote')}</p>
          </div>
        </DataState>
      </main>
      <div className="footer">
        {c.completed ? <Button block variant="secondary" onClick={() => nav('/me')}><Check size={18} />{t('opp.viewCert')}</Button>
          : c.started ? <><Button block onClick={() => { completeCourse(c.id); nav('/me'); }}>{t('opp.finish')}</Button><div className="xs muted center">{t('opp.finishDemo')}</div></>
          : <Button block onClick={() => startCourse(c.id)}>{t('opp.startCourse')}</Button>}
      </div>
    </div>
  );
}

/* ---------------- OP-06 · Event detail ---------------- */
export function EventDetail() {
  const { id } = useParams();
  const { t, date, time } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const e = s.events.find((x) => x.id === id);
  const q = useLoad(`event-${id}`);
  if (!e) return <Screen header={<Header back />}><DataState q={q} empty><span /></DataState></Screen>;
  const going = e.connectionsGoing.map((u) => userById(s, u)).filter(Boolean);
  return (
    <div className="screen">
      <main className="body">
        <div style={{ position: 'relative' }}>
          <Placeholder ratio="r16x10" style={{ marginTop: 0 }} />
          <IconButton label={t('nav.back')} className="filled" style={{ position: 'absolute', top: 12, insetInlineStart: 12 }} onClick={() => nav(-1)}>←</IconButton>
        </div>
        <DataState q={q} skeleton="detail">
          <div className="pad stack-lg">
            <div className="stack-sm"><span className="tag purple" style={{ justifySelf: 'start' }}>{t(`opp.eventKind.${e.kind}`)}</span><h1 className="title-lg">{e.title}</h1><div className="muted">{t('opp.hostedBy', { h: e.host })}</div></div>
            <div className="stack">
              <div className="row"><Clock size={20} /><span>{date(e.startsAt, { weekday: 'short', day: 'numeric', month: 'short' })} · {time(e.startsAt)} – {time(e.endsAt)}</span></div>
              <div className="row"><MapPin size={20} /><span>{e.venue}</span></div>
              {e.streamUrl && s.settings.features.liveEvents ? <div className="row"><Video size={20} /><span>{t('opp.alsoLive')}</span></div> : null}
            </div>
            <section className="stack-sm"><h2 className="subtitle">{t('opp.whosGoing')}</h2>
              <div className="row"><div className="row" style={{ gap: 0 }}>{going.slice(0, 5).map((u, i) => <span key={u!.id} style={{ marginInlineStart: i ? -12 : 0 }}><Avatar user={u} size={40} badge={false} /></span>)}</div>
                <span className="small muted">{t('opp.goingCount', { c: going.length, n: e.going })}</span></div></section>
            <section className="stack-sm"><h2 className="subtitle">{t('opp.agenda')}</h2>
              {e.agenda.map((a) => <div key={a.time} className="row"><span className="teal bold" style={{ width: 56 }}>{a.time}</span><span>{a.title}</span></div>)}</section>
          </div>
        </DataState>
      </main>
      <div className="footer"><div className="row">
        <Button block disabled={e.registered} onClick={() => { registerEvent(e.id); }}>{e.registered ? <><Check size={18} />{t('opp.registered')}</> : t('opp.register')}</Button>
        <Button variant="secondary" onClick={() => toast('toast.calendar')}><CalendarPlus size={18} />{t('opp.addCal')}</Button>
      </div></div>
    </div>
  );
}

export function useDaysSince(iso: string) { return daysSince(iso); }
export const _icons = { Calendar, MessageCircle, Users };
