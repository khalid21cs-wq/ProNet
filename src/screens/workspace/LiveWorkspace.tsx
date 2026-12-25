// The recruiter's workspace on the real backend (DECISIONS #112): company jobs, HIRE-06 applicants list,
// HIRE-07 candidate review follows. The dashboard, team, campaigns and job editing stay on mock data.
// No match % is shown: it isn't computed on the server yet (#114).
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Briefcase, Lock, Users } from 'lucide-react';
import { useT } from '@/i18n';
import { api, useQuery, type Outputs } from '@/api/live';
import type { AppStatus } from '@/types';
import { Avatar } from '@/components/Avatar';
import { DataState } from '@/components/DataState';
import { Header, Screen } from '@/components/Layout';
import { StatusPill, payLabel } from '@/components/Opp';
import { Button, Chip, Chips, Notice } from '@/components/ui';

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
