// The recruiter's workspace on the real backend (DECISIONS #112): company jobs, HIRE-06 applicants list,
// HIRE-07 candidate review + status moves. The dashboard, team, campaigns and job editing stay on mock data.
// No match % is shown: it isn't computed on the server yet (#114).
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Briefcase, Info, Lock, Users } from 'lucide-react';
import { useT } from '@/i18n';
import { toast } from '@/store/store';
import { track } from '@/lib/analytics';
import { api, errorCode, useQuery, type Outputs } from '@/api/live';
import type { AppErrorCode } from '../../../shared/errors';
import type { AppStatus } from '@/types';
import { Avatar } from '@/components/Avatar';
import { DataState } from '@/components/DataState';
import { Header, Screen } from '@/components/Layout';
import { FLOW, StatusPill, payLabel } from '@/components/Opp';
import { Button, Chip, Chips, Notice, Seg } from '@/components/ui';
import { Modal } from '@/components/Overlays';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Applicant = Outputs['workspace']['applicants']['applications'][number]['applicant'];
const name = (u: Pick<Applicant, 'firstName' | 'lastName'>) => `${u.firstName} ${u.lastName}`;

/* Company jobs (entry to the applicants lists) */
export function LiveWorkspaceJobs() {
  const { t, date } = useT();
  const nav = useNavigate();
  const q = useQuery('ws-jobs', () => api.workspace.jobs.query());
  const jobs = q.data?.jobs ?? [];
  return (
    <Screen header={<Header back title={t('ws.manageJobs')} fallback="/workspace" />}>
      {q.error === 'auth.forbidden' ? <div className="pad"><Notice tone="grey" icon={<Lock size={18} />}>{t('ws.noCompany')}</Notice></div> : (
        <DataState q={q} empty={jobs.length === 0} emptyIcon={<Briefcase />} emptyTitle={t('ws.noJobs')}>
          <div className="pad stack">
            {jobs.map((j) => {
              const expired = j.endsAt ? j.endsAt < new Date() : false;
              return (
                <div key={j.id} className="card stack-sm">
                  <div className="between"><div className="bold">{j.title}</div><span className={`tag ${j.status === 'open' && !expired ? 'green' : j.status === 'draft' ? 'amber' : ''}`}>{t(`ws.jobStatus.${expired && j.status === 'open' ? 'expired' : j.status}`)}</span></div>
                  <div className="small muted">{t(`jobType.${j.type}`)} · {payLabel(t, { payMin: j.payMin ?? undefined, payMax: j.payMax ?? undefined, unpaid: j.unpaid })}{j.endsAt ? ` · ${t('opp.closes', { d: date(j.endsAt.toISOString()) })}` : ''}</div>
                  {q.data?.canSeeCandidates ? <div className="row-sm wrap"><Button size="sm" onClick={() => nav(`/workspace/jobs/${j.id}`)}>{t('ws.applicantsN', { n: j.applicants })}</Button></div> : null}
                </div>
              );
            })}
            {!q.data?.canSeeCandidates ? <Notice tone="grey" icon={<Lock size={18} />}>{t('ws.marketingNoCandidates')}</Notice> : null}
          </div>
        </DataState>
      )}
    </Screen>
  );
}

/* ---------------- RW-06 · Applicants (HIRE-06) ---------------- */
type Filter = 'all' | 'new' | AppStatus;
const FILTERS: Filter[] = ['all', 'new', 'applied', 'in_review', 'shortlisted', 'interview', 'accepted', 'hired', 'not_selected'];

export function LiveApplicants() {
  const { jobId = '' } = useParams();
  const { t, ago } = useT();
  const nav = useNavigate();
  const [f, setF] = useState<Filter>('all');
  const valid = UUID.test(jobId);
  const q = useQuery(valid ? `applicants-${jobId}` : null, () => api.workspace.applicants.query({ jobId }));
  if (!valid || q.error === 'not_found') {
    return <Screen header={<Header back title={t('ws.applicants')} fallback="/workspace/jobs" />}><div className="pad"><Notice tone="grey" icon={<Lock size={18} />}>{t('ws.marketingNoCandidates')}</Notice></div></Screen>;
  }
  const all = q.data?.applications ?? [];
  const isNew = (a: (typeof all)[number]) => !a.seenByRecruiterAt;
  const count = (k: Filter) => (k === 'all' ? all.length : k === 'new' ? all.filter(isNew).length : all.filter((a) => a.status === k).length);
  const list = all.filter((a) => f === 'all' || (f === 'new' ? isNew(a) : a.status === f));
  return (
    <Screen header={<Header back title={t('ws.applicants')} fallback="/workspace/jobs" />}>
      {q.data ? <div className="pad-x small muted" style={{ paddingTop: 12 }}>{q.data.job.title} · {all.length}</div> : null}
      <Chips>{FILTERS.map((k) => <Chip key={k} on={f === k} onClick={() => setF(k)} count={q.data ? count(k) : undefined}>{k === 'all' ? t('status.all') : k === 'new' ? t('ws.new') : t(`status.${k}`)}</Chip>)}</Chips>
      <DataState q={q} empty={list.length === 0} emptyIcon={<Users />} emptyTitle={t('ws.noApplicants')} emptyBody={t('ws.noApplicantsBody')}>
        <div className="pad stack">
          {list.map((a) => (
            <button key={a.id} type="button" className="card tap row" onClick={() => nav(`/workspace/applicant/${a.id}`)}>
              <Avatar user={null} hue={a.applicant.profile?.hue} size={52} />
              <div className="grow stack-sm" style={{ gap: 4 }}>
                <div className="bold">{name(a.applicant)}</div>
                <div className="small muted ellipsis" dir="auto">{a.applicant.profile?.headline}</div>
                <div className="row-sm">{isNew(a) ? <span className="tag">{t('ws.new')}</span> : <StatusPill status={a.status} />}<span className="xs muted">{ago(a.createdAt.toISOString())}</span></div>
              </div>
            </button>
          ))}
        </div>
      </DataState>
    </Screen>
  );
}

/* ---------------- RW-07 · Candidate review (HIRE-07) ---------------- */
export function LiveCandidate() {
  const { appId = '' } = useParams();
  const { t, lang, dayTime } = useT();
  const [tab, setTab] = useState<'docv' | 'answers' | 'history'>('answers');
  const [confirm, setConfirm] = useState<AppStatus | null>(null);
  const [busy, setBusy] = useState<AppStatus | null>(null);
  const [error, setError] = useState<AppErrorCode | null>(null);
  const valid = UUID.test(appId);
  const q = useQuery(valid ? `application-${appId}` : null, () => api.workspace.application.query({ id: appId }));
  if (!valid || q.error === 'not_found') {
    return <Screen header={<Header back title={t('ws.candidate')} fallback="/workspace/jobs" />}><div className="pad"><Notice tone="grey" icon={<Lock size={18} />}>{t('ws.marketingNoCandidates')}</Notice></div></Screen>;
  }
  const a = q.data;
  const move = async (to: AppStatus) => {
    if (!a || busy) return;
    setBusy(to);
    setError(null);
    try {
      await api.workspace.moveApplication.mutate({ id: a.id, to: to as Exclude<AppStatus, 'applied' | 'withdrawn'> });
      track('status_changed');
      if (to === 'hired') track('hired');
      toast(to === 'hired' ? 'toast.hired' : 'ws.movedLive', { status: t(`status.${to}`) });
      setConfirm(null);
      await q.refresh();
    } catch (e) {
      setError(errorCode(e));
      setConfirm(null);
      await q.refresh();
    } finally {
      setBusy(null);
    }
  };
  const idx = a ? FLOW.indexOf(a.status) : -1;
  const final = !a || ['hired', 'not_selected', 'withdrawn'].includes(a.status);
  const btn = (to: AppStatus, label: string, variant: 'danger' | 'secondary' | 'outline' | 'primary' | 'dark', disabled: boolean, ask = false) => (
    <Button variant={variant} block disabled={disabled || (busy !== null && busy !== to)} loading={busy === to} onClick={() => (ask ? setConfirm(to) : void move(to))}>{label}</Button>
  );
  return (
    <Screen header={<Header back title={t('ws.candidate')} fallback={a ? `/workspace/jobs/${a.job.id}` : '/workspace/jobs'} />}
      footer={!a ? null : final ? <div className="between"><StatusPill status={a.status} /></div> : (
        <div className="stack-sm">
          {/* Same status names as the student tracker. Forward only; "Not selected" before Accepted; "Mark as hired" after Accepted. */}
          <div className="action-grid">
            {btn('not_selected', t('ws.notSelected'), 'danger', idx >= FLOW.indexOf('accepted'), true)}
            {btn('in_review', t('status.in_review'), 'secondary', idx >= 1)}
            {btn('shortlisted', t('ws.shortlist'), 'outline', idx >= 2)}
            {btn('interview', t('ws.inviteInterview'), 'outline', idx >= 3)}
            {btn('accepted', t('act.accept'), 'primary', idx >= 4)}
            {btn('hired', t('ws.markHired'), 'dark', a.status !== 'accepted', true)}
          </div>
        </div>
      )}>
      <DataState q={q} skeleton="detail">
        {a ? (
          <div className="pad stack">
            <div className="row">
              <Avatar user={null} hue={a.applicant.profile?.hue} size={80} />
              <div className="grow">
                <h1 className="title">{name(a.applicant)}</h1>
                <div className="small muted" dir="auto">{[a.applicant.profile?.headline, a.applicant.profile?.city].filter(Boolean).join(' · ')}</div>
                <div className="mt-8"><StatusPill status={a.status} /></div>
              </div>
            </div>
            <div className="small muted">{a.job.title}</div>
            {error ? <Notice tone="red" icon={<Info size={18} />}>{error === 'application.changed' || error === 'application.badMove' ? t('ws.changedMeanwhile') : t('states.errorBody')}</Notice> : null}
            <Seg value={tab} onChange={setTab} options={[{ value: 'answers', label: t('ws.answersTab') }, { value: 'docv', label: t('profile.tabDocv') }, { value: 'history', label: t('ws.historyTab') }]} />
            {tab === 'answers' ? (
              <div className="stack-sm">
                {a.job.screening.length ? a.job.screening.map((sq) => {
                  const ans = a.answers.find((x) => x.questionId === sq.id)?.answer;
                  return <div key={sq.id} className="card soft"><div className="bold" dir="auto">Q: {sq.text}</div><div dir="auto">{ans ? `“${ans}”` : <span className="muted">{t('ws.noAnswer')}</span>}</div></div>;
                }) : <div className="card soft muted">{t('ws.noScreening')}</div>}
                {a.applicant.phone ? <div className="card soft"><div className="small muted">{t('opp.includePhone')}</div><div dir="ltr">{a.applicant.phone}</div></div> : null}
              </div>
            ) : tab === 'docv' ? (
              <div className="stack-sm">
                {a.applicant.profile?.university ? <div className="card soft"><div className="small muted">{t('ws.education')}</div><div>{a.applicant.profile.university}{a.applicant.profile.gradYear ? ` · ${a.applicant.profile.gradYear}` : ''}</div></div> : null}
                {a.applicant.skills.length ? <div className="row-sm wrap">{a.applicant.skills.map((s) => <span key={s.slug} className="tag outline">{lang === 'ar' && s.nameAr ? s.nameAr : s.name}</span>)}</div> : null}
                {a.applicant.profile?.about ? <p style={{ margin: 0 }} dir="auto">{a.applicant.profile.about}</p> : null}
              </div>
            ) : (
              <div className="stack-sm">
                {[...a.events].reverse().map((e, i) => (
                  <div key={i} className="between card soft"><StatusPill status={e.toStatus} /><span className="xs muted">{dayTime(e.createdAt.toISOString())}</span></div>
                ))}
              </div>
            )}
            <p className="xs muted" style={{ margin: 0 }}>{t('ws.movesTrackerLive')}</p>
          </div>
        ) : null}
      </DataState>
      <Modal open={!!confirm} onClose={() => setConfirm(null)} label={t('ws.confirm')}>
        <div className="stack"><h2 className="title">{confirm === 'hired' ? t('ws.confirmHired', { name: a?.applicant.firstName ?? '' }) : t('ws.confirmNotSelected', { name: a?.applicant.firstName ?? '' })}</h2>
          <p className="muted" style={{ margin: 0 }}>{confirm === 'hired' ? t('ws.hiredNote') : t('ws.notSelectedNote')}</p>
          <div className="row"><Button variant="secondary" block onClick={() => setConfirm(null)}>{t('act.cancel')}</Button><Button variant={confirm === 'hired' ? 'green' : 'danger-fill'} block loading={busy !== null} onClick={() => void move(confirm!)}>{t('act.confirm')}</Button></div></div>
      </Modal>
    </Screen>
  );
}
