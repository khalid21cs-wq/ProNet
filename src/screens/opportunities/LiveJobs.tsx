// Opportunities on the real backend (DECISIONS #112): JOBS-01 list + tracker tiles. Courses and events stay
// on the mock screens.
// Match scores aren't computed on the server yet (JOBS-05), so no match % is shown here.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, ChevronRight } from 'lucide-react';
import { useT } from '@/i18n';
import { api, useQuery, type Outputs } from '@/api/live';
import type { AppStatus } from '@/types';
import { CompanyLogo } from '@/components/Avatar';
import { DataState } from '@/components/DataState';
import { TabScreen } from '@/components/Layout';
import { payLabel } from '@/components/Opp';
import { Button, Chip, Chips } from '@/components/ui';

type Card = Outputs['job']['list'][number];

const pay = (j: { payMin: number | null; payMax: number | null; unpaid: boolean }) => ({ payMin: j.payMin ?? undefined, payMax: j.payMax ?? undefined, unpaid: j.unpaid });
const skillLabel = (s: { name: string; nameAr: string | null }, lang: string) => (lang === 'ar' && s.nameAr ? s.nameAr : s.name);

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
