// Opportunities on the real backend (DECISIONS #112): JOBS-01 list + tracker tiles, JOBS-02 job detail,
// JOBS-03 apply, JOBS-04 applications tracker. Courses and events stay on the mock screens.
// Match scores aren't computed on the server yet (JOBS-05), so no match % is shown here.
import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Briefcase, ChevronRight, FileText, Info, Video } from 'lucide-react';
import { useT } from '@/i18n';
import { toast, useStore } from '@/store/store';
import { track } from '@/lib/analytics';
import { api, errorCode, useQuery, type Outputs } from '@/api/live';
import type { AppErrorCode } from '../../../shared/errors';
import type { AppStatus } from '@/types';
import { CompanyLogo } from '@/components/Avatar';
import { DataState } from '@/components/DataState';
import { Header, Screen, TabScreen } from '@/components/Layout';
import { StatusPill, StatusSteps, payLabel } from '@/components/Opp';
import { Button, Chip, Chips, Notice, Switch, TextField } from '@/components/ui';
import { Sheet } from '@/components/Overlays';

type Card = Outputs['job']['list'][number];
type Detail = Outputs['job']['get'];
type MyApp = Outputs['job']['myApplications'][number];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const pay = (j: { payMin: number | null; payMax: number | null; unpaid: boolean }) => ({ payMin: j.payMin ?? undefined, payMax: j.payMax ?? undefined, unpaid: j.unpaid });
const skillLabel = (s: { name: string; nameAr: string | null }, lang: string) => (lang === 'ar' && s.nameAr ? s.nameAr : s.name);

/** "Updated 3h ago" / "Updated just now" / "Updated 14 Dec": ago() gives "now" or a date at the ends. */
function useSince() {
  const { t, ago } = useT();
  return (kind: 'updated' | 'posted', d: Date) => {
    const s = (Date.now() - d.getTime()) / 1000;
    if (s < 60) return t(kind === 'updated' ? 'opp.justNowUpdated' : 'opp.postedJustNow');
    if (s >= 7 * 86400) return t(kind === 'updated' ? 'opp.updatedOn' : 'opp.postedOn', { t: ago(d.toISOString()) });
    return t(kind === 'updated' ? 'opp.updated' : 'opp.posted', { t: ago(d.toISOString()) });
  };
}

type JobChip = 'all' | 'jobs' | 'internship' | 'part_time' | 'full_time' | 'gig' | 'freelance';
const CHIPS: JobChip[] = ['all', 'jobs', 'internship', 'part_time', 'full_time', 'gig', 'freelance'];
const TILES: (AppStatus | 'all')[] = ['all', 'in_review', 'shortlisted', 'interview', 'accepted', 'hired', 'not_selected'];

/* ---------------- OP-01 · Opportunities (JOBS-01) ---------------- */
export function LiveOpportunities() {
  const { t } = useT();
  const nav = useNavigate();
  const [chip, setChip] = useState<JobChip>('all');
  // One HTTP request: both calls start together and httpBatchLink sends them as a batch.
  const q = useQuery('opportunities', () => Promise.all([api.job.list.query(), api.job.myApplications.query()]));
  const [jobs = [], apps = []] = q.data ?? [];
  const shown = jobs.filter((j) => chip === 'all' || (chip === 'jobs' ? ['part_time', 'full_time', 'freelance'].includes(j.type) : j.type === chip));
  const count = (k: AppStatus | 'all') => (k === 'all' ? apps.length : apps.filter((a) => a.status === k).length);
  return (
    <TabScreen placeholder={t('search.opportunities')}>
      <Chips label={t('opp.filters')}>{CHIPS.map((c) => <Chip key={c} on={chip === c} onClick={() => setChip(c)}>{t(`opp.chips.${c}`)}</Chip>)}</Chips>
      <div className="between pad-x"><span className="overline">{t('opp.tracking')}</span><button type="button" className="link small" onClick={() => nav('/applications')}>{t('act.seeAll')} <ChevronRight size={14} className="flip" /></button></div>
      {q.status === 'ready' && apps.length === 0 ? (
        <div className="pad-x" style={{ paddingTop: 4 }}>
          <div className="card soft row" style={{ alignItems: 'flex-start' }}>
            <span className="circle-ic"><Briefcase size={20} /></span>
            <div className="grow"><div className="subtitle">{t('opp.noAppsTitle')}</div><div className="small muted">{t('opp.noAppsIntro')}</div></div>
          </div>
        </div>
      ) : q.status === 'ready' ? (
        <div className="hscroll" role="list">
          {TILES.map((k) => (
            <button key={k} type="button" role="listitem" className={`track-tile st-${k === 'all' ? 'applied' : k}`} style={{ background: 'var(--b)', color: 'var(--c)', width: 92 }} onClick={() => nav(`/applications?f=${k}`)}>
              <span className="n">{count(k)}</span><span className="l">{k === 'all' ? t('status.all') : t(`status.${k}`)}</span>
            </button>
          ))}
        </div>
      ) : null}
      <DataState q={q} skeleton="cards" empty={shown.length === 0} emptyIcon={<Briefcase />} emptyTitle={t('opp.emptyTitle')} emptyBody={t('opp.emptyBody')}>
        <h2 className="subtitle pad-x" style={{ paddingTop: 8 }}>{t('opp.matched')}</h2>
        <div className="pad stack">{shown.map((j) => <LiveJobCard key={j.id} job={j} />)}</div>
      </DataState>
    </TabScreen>
  );
}

function LiveJobCard({ job }: { job: Card }) {
  const { t, lang } = useT();
  const nav = useNavigate();
  return (
    <div className="card stack" style={{ padding: 16 }}>
      <button type="button" className="row" style={{ textAlign: 'start', alignItems: 'flex-start' }} onClick={() => nav(`/job/${job.id}`)}>
        <CompanyLogo company={job.company} size={52} />
        <div className="grow"><div className="bold">{job.company.name}</div><div className="small muted">{job.workMode === 'remote' ? t('opp.remote') : job.city}, {t('opp.oman')}</div></div>
      </button>
      <button type="button" className="stack-sm" style={{ textAlign: 'start' }} onClick={() => nav(`/job/${job.id}`)}>
        <span className="tag teal" style={{ justifySelf: 'start' }}>{t(`jobType.${job.type}`)}</span>
        <div className="title" style={{ fontSize: 22, lineHeight: '28px' }}>{job.title}</div>
        <div className="muted small">{t('units.hoursWeek', { n: job.hoursPerWeek })} · {payLabel(t, pay(job))}</div>
      </button>
      {job.skills.length ? <div className="row-sm wrap">{job.skills.map((s) => <span key={s.slug} className="tag outline">{skillLabel(s, lang)}</span>)}</div> : null}
      <div className="row">
        <Button block onClick={() => nav(`/job/${job.id}?apply=1`)}>{t('opp.applyDocv')}</Button>
        <Button variant="outline" block onClick={() => nav(`/job/${job.id}`)}>{t('opp.details')}</Button>
      </div>
    </div>
  );
}

/* ---------------- OP-02 · Job detail (JOBS-02) + OP-03 apply (JOBS-03) ---------------- */
export function LiveJobDetail() {
  const { id = '' } = useParams();
  const { t, month, date } = useT();
  const since = useSince();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<'overview' | 'requirements' | 'company'>('overview');
  const valid = UUID.test(id);
  const q = useQuery(valid ? `job-${id}` : null, async () => {
    const job = await api.job.get.query({ id });
    track('job_viewed');
    return job;
  });
  if (!valid || q.error === 'not_found') {
    return <Screen header={<Header back fallback="/opportunities" />}><DataState q={{ ...q, status: 'ready' }} empty emptyTitle={t('opp.jobGone')}><span /></DataState></Screen>;
  }
  const job = q.data;
  const app = job?.myApplication;
  const applyOpen = params.get('apply') === '1' && job && !app && job.status === 'open';
  return (
    <Screen header={<Header back fallback="/opportunities" />}
      footer={!job ? null : app ? (
        <button type="button" className="between card" onClick={() => nav('/applications')}><span className="row-sm"><StatusPill status={app.status} /></span><span className="link">{t('opp.viewStatus')}</span></button>
      ) : job.status !== 'open' ? <Button block disabled>{job.status === 'draft' ? t('opp.draftJob') : t('opp.closed')}</Button> : (
        <div className="row">
          <Button block onClick={() => setParams({ apply: '1' })}>{t('opp.applyDocv')}</Button>
          {/* Asking opens a chat, which comes later (#81): shown, but disabled. */}
          <Button variant="secondary" disabled style={{ minWidth: 140 }} title={t('opp.comingSoon')}>{t('opp.ask')} · {t('opp.comingSoon')}</Button>
        </div>
      )}>
      <DataState q={q} skeleton="detail">
        {job ? <>
          <div className="pad stack">
            <CompanyLogo company={job.company} size={72} />
            <h1 className="title-xl">{job.title}</h1>
            <div className="muted">{job.company.name} · {job.workMode === 'remote' ? t('opp.remote') : job.city}{job.postedAt ? ` · ${since('posted', job.postedAt)}` : ''} · {t('opp.applicants', { n: job.applicantCount })}</div>
          </div>
          <div className="pad-x"><div className="seg">{(['overview', 'requirements', 'company'] as const).map((k) => <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t(`opp.tabs.${k}`)}</button>)}</div></div>
          {tab === 'overview' ? (
            <div className="pad stack-lg">
              <div className="fact-grid">
                <div className="fact"><div className="k">{t('opp.type')}</div><div className="v">{t(`jobType.${job.type}`)}</div></div>
                <div className="fact"><div className="k">{t('opp.pay')}</div><div className={`v ${job.unpaid ? 'red' : ''}`}>{payLabel(t, pay(job))}</div></div>
                <div className="fact"><div className="k">{t('opp.hours')}</div><div className="v">{t('units.hoursWeek', { n: job.hoursPerWeek })}</div></div>
                <div className="fact"><div className="k">{t('opp.starts')}</div><div className="v">{month(job.startMonth)}</div></div>
                <div className="fact"><div className="k">{t('opp.duration')}</div><div className="v">{job.durationMonths ? (job.durationMonths === 1 ? t('units.month') : t('units.months', { n: job.durationMonths })) : t('opp.permanent')}</div></div>
                <div className="fact"><div className="k">{t('opp.location')}</div><div className="v">{job.workMode === 'remote' ? t('opp.remote') : job.workMode === 'hybrid' ? `${job.city} · ${t('opp.hybrid')}` : job.city}</div></div>
              </div>
              <section className="stack-sm"><h2 className="subtitle">{t('opp.aboutRole')}</h2><p style={{ margin: 0 }} dir="auto">{job.description}</p>
                {job.endsAt ? <div className="small muted">{t('opp.closes', { d: date(job.endsAt.toISOString()) })}</div> : null}</section>
            </div>
          ) : tab === 'requirements' ? (
            <div className="pad stack-lg">
              {job.requirements ? <section className="stack-sm"><h2 className="subtitle">{t('ws.requirements')}</h2><div style={{ whiteSpace: 'pre-line' }} dir="auto">{job.requirements}</div></section> : null}
              {job.skills.length ? <section className="stack-sm"><h2 className="subtitle">{t('opp.reqSkills')}</h2><SkillTags skills={job.skills} /></section> : null}
              {job.screening.length ? <section className="stack-sm"><h2 className="subtitle">{t('opp.screening')}</h2>{job.screening.map((sq) => <div key={sq.id} className="card soft small" dir="auto">{sq.text}{sq.required ? <span className="red"> *</span> : <span className="muted"> · {t('opp.optional')}</span>}</div>)}</section> : null}
              <section className="stack-sm"><h2 className="subtitle">{t('opp.field')}</h2><div>{t(`fields.${job.field}`)}</div></section>
              <Notice tone="blue" icon={<Info size={18} />}>{t('opp.noPayRule')}</Notice>
            </div>
          ) : (
            <div className="pad stack-lg">
              <div className="row"><CompanyLogo company={job.company} size={56} /><div className="grow"><div className="bold">{job.company.name}</div><div className="small muted">{[job.company.industry, job.company.size, job.company.city].filter(Boolean).join(' · ')}</div></div></div>
              {job.company.about ? <p style={{ margin: 0 }} dir="auto">{job.company.about}</p> : null}
              <div className="row"><div className="grow"><div className="bold">{job.createdBy.firstName} {job.createdBy.lastName}</div><div className="small muted">{t('opp.recruiterFor')}</div></div></div>
            </div>
          )}
          {applyOpen ? <LiveApplySheet job={job} onClose={() => setParams({})} onApplied={() => { void q.refresh(); }} /> : null}
        </> : null}
      </DataState>
    </Screen>
  );
}

function SkillTags({ skills }: { skills: { slug: string; name: string; nameAr: string | null }[] }) {
  const { lang } = useT();
  return <div className="row-sm wrap">{skills.map((s) => <span key={s.slug} className="tag outline">{skillLabel(s, lang)}</span>)}</div>;
}

function LiveApplySheet({ job, onClose, onApplied }: { job: Detail; onClose: () => void; onApplied: () => void }) {
  const { t } = useT();
  const nav = useNavigate();
  const me = useStore((s) => s.me);
  const includePhonePref = useStore((s) => s.prefs.includePhoneOnPdf);
  const [phone, setPhone] = useState(includePhonePref);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AppErrorCode | null>(null);
  const missing = job.screening.some((q) => q.required && !answers[q.id]?.trim());
  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.job.applyFor.mutate({
        jobId: job.id,
        answers: job.screening.filter((q) => answers[q.id]?.trim()).map((q) => ({ questionId: q.id, answer: answers[q.id]!.trim() })),
        withPitch: false,
        includePhone: phone,
      });
      track('job_applied');
      toast('toast.applicationSent');
      onApplied();
      onClose();
      nav('/applications?f=all');
    } catch (e) {
      const code = errorCode(e);
      if (code === 'job.alreadyApplied') { onApplied(); onClose(); return; }
      setError(code);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet open onClose={onClose} title={t('opp.applyTo', { c: job.company.name })} footer={<Button block disabled={missing} loading={busy} onClick={() => void submit()}>{t('opp.submit')}</Button>}>
      <div className="stack">
        <div className="choice on" style={{ cursor: 'default' }}>
          <FileText size={22} className="teal" />
          <div className="grow"><div className="bold">{t('opp.myDocv', { name: me ? `${me.firstName} ${me.lastName}` : '' })}</div><div className="small muted">{t('opp.docvAttached')}</div></div>
        </div>
        <div className="choice" style={{ cursor: 'default' }}>
          <Video size={22} />
          <div className="grow"><div>{t('opp.attachPitch')}</div><div className="xs muted">{t('opp.noPitch')}</div></div>
          <Switch checked={false} disabled label={t('opp.attachPitch')} />
        </div>
        {job.screening.map((sq) => (
          <TextField key={sq.id} label={`${sq.text}${sq.required ? ' *' : ` (${t('opp.optional')})`}`} value={answers[sq.id] ?? ''} onChange={(v) => setAnswers({ ...answers, [sq.id]: v })} multiline rows={3} max={1000} />
        ))}
        <div className="between" style={{ minHeight: 56 }}>
          <div><div>{t('opp.includePhone')}</div><div className="xs muted">{t('opp.includePhoneHint')}</div></div>
          <Switch checked={phone} onChange={setPhone} label={t('opp.includePhone')} />
        </div>
        {error ? <Notice tone="red" icon={<Info size={18} />}>{error === 'job.answerRequired' ? t('opp.answerRequired') : error === 'job.closed' ? t('opp.jobClosedNow') : t('states.errorBody')}</Notice> : null}
        <p className="xs muted" style={{ margin: 0 }}>{t('opp.oneApp')}</p>
      </div>
    </Sheet>
  );
}

/* ---------------- OP-04 · Applications tracker (JOBS-04) ---------------- */
const FILTERS: (AppStatus | 'all')[] = ['all', 'applied', 'in_review', 'shortlisted', 'interview', 'accepted', 'hired', 'not_selected', 'withdrawn'];

/** The last step on the main path before leaving it, for the progress bar of not selected / withdrawn. */
function lastFlowStep(a: MyApp): AppStatus {
  const flow = a.events.map((e) => e.toStatus).filter((s) => s !== 'not_selected' && s !== 'withdrawn');
  return flow.at(-1) ?? 'applied';
}

export function LiveApplications() {
  const { t, dayTime } = useT();
  const since = useSince();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const f = (params.get('f') ?? 'all') as AppStatus | 'all';
  const q = useQuery('my-applications', () => api.job.myApplications.query());
  const apps = q.data ?? [];
  const count = (k: AppStatus | 'all') => (k === 'all' ? apps.length : apps.filter((a) => a.status === k).length);
  const list = FILTERS.includes(f) && f !== 'all' ? apps.filter((a) => a.status === f) : apps;
  return (
    <Screen header={<Header back title={t('opp.myApps')} fallback="/opportunities" />}>
      <Chips>{FILTERS.map((k) => <Chip key={k} on={f === k} onClick={() => setParams({ f: k })} count={q.status === 'ready' ? count(k) : undefined}>{k === 'all' ? t('status.all') : t(`status.${k}`)}</Chip>)}</Chips>
      <DataState q={q} skeleton="cards" empty={list.length === 0} emptyIcon={<Briefcase />} emptyTitle={t('opp.noApps')} emptyBody={t('opp.noAppsYetLive')}
        emptyAction={<Button size="md" onClick={() => nav('/opportunities')}>{t('opp.browse')}</Button>}>
        <div className="pad stack">
          {list.map((a) => (
            <div key={a.id} className="card stack-sm">
              <button type="button" className="row" style={{ textAlign: 'start' }} onClick={() => nav(`/job/${a.job.id}`)}>
                <CompanyLogo company={a.job.company} size={52} />
                <div className="grow"><div className="bold">{a.job.title}</div>
                  <div className="small muted">{a.job.company.name} · {a.status === 'interview' && a.interviewAt ? t('opp.interviewAt', { t: dayTime(a.interviewAt.toISOString()) }) : since('updated', a.lastStatusAt)}</div></div>
              </button>
              <StatusPill status={a.status} />
              <StatusSteps status={a.status} history={lastFlowStep(a)} />
            </div>
          ))}
        </div>
      </DataState>
    </Screen>
  );
}
