import { useNavigate } from 'react-router-dom';
import { Bookmark, CheckCircle2, Clock, Hourglass, Star, XCircle, Send, CalendarCheck, Undo2, CircleDot } from 'lucide-react';
import { useT, type T } from '@/i18n';
import { useStore } from '@/store/store';
import { companyById, me, skillName } from '@/lib/selectors';
import { matchScore } from '@/lib/match';
import { daysSince, RULES } from '@/lib/rules';
import { toggleSaveJob } from '@/store/actions';
import type { Application, AppStatus, Job } from '@/types';
import { CompanyLogo } from './Avatar';
import { Button, IconButton } from './ui';

export const FLOW: AppStatus[] = ['applied', 'in_review', 'shortlisted', 'interview', 'accepted', 'hired'];
const ICON: Record<AppStatus, typeof CheckCircle2> = {
  applied: Send, in_review: Hourglass, shortlisted: Star, interview: CalendarCheck, accepted: CheckCircle2,
  hired: CheckCircle2, not_selected: XCircle, withdrawn: Undo2,
};

export function payLabel(t: T['t'], j: Pick<Job, 'payMin' | 'payMax' | 'unpaid'>) {
  if (j.unpaid) return t('money.unpaid');
  if (j.payMin !== undefined && j.payMax !== undefined && j.payMin !== j.payMax) return `${t('money.range', { a: j.payMin, b: j.payMax })} ${t('money.perMonth')}`;
  return `${t('money.omr', { n: j.payMin ?? j.payMax ?? 0 })} ${t('money.perMonth')}`;
}

export function noResponse(a: Application) {
  return !['accepted', 'hired', 'not_selected', 'withdrawn'].includes(a.status) && daysSince(a.updatedAt) >= RULES.noResponseDays;
}

/** Status never by colour alone: icon + label. Same names + colours for student and recruiter. */
export function StatusPill({ status, app }: { status: AppStatus; app?: Application }) {
  const { t } = useT();
  const Ic = ICON[status];
  return (
    <span className={`status-pill st-${status}`}>
      <Ic size={14} aria-hidden />{t(`status.${status}`)}
      {app && noResponse(app) ? <span style={{ fontWeight: 500 }}> · {t('status.noResponse')}</span> : null}
    </span>
  );
}

/** 6-step progress bar: Applied → In review → Shortlisted → Interview → Accepted → Hired. */
export function StatusSteps({ status, history }: { status: AppStatus; history?: AppStatus }) {
  const { t } = useT();
  const reached = status === 'not_selected' || status === 'withdrawn' ? FLOW.indexOf(history ?? 'applied') : FLOW.indexOf(status);
  return (
    <div className={`steps-bar s6 st-${status}`} aria-label={`${t(`status.${status}`)} — ${reached + 1} / 6`}>
      {FLOW.map((s, i) => <i key={s} className={i <= reached ? 'status-fill' : ''} />)}
    </div>
  );
}

export function MatchRing({ value, size = 64, label }: { value: number; size?: number; label?: string }) {
  const { t } = useT();
  const stroke = size > 70 ? 12 : size > 50 ? 9 : 6;
  const r = size / 2 - stroke / 2; const c = 2 * Math.PI * r;
  return (
    <span className="match-ring" style={{ width: size, height: size }} role="img" aria-label={t('opp.matchA11y', { n: value })}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--teal-bright)" strokeWidth={stroke} strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} strokeLinecap="round" />
      </svg>
      <span className="val"><b style={{ fontSize: size * 0.27 }}>{value}%</b>{label !== '' && size >= 56 ? <span>{label ?? t('opp.match')}</span> : null}</span>
    </span>
  );
}

export function JobMeta({ job }: { job: Job }) {
  const { t } = useT();
  return <span>{t(`jobType.${job.type}`)} · {payLabel(t, job)}</span>;
}

/** "Matched for you" card with match ring, skills, upskill nudge and two actions (recommended one filled). */
export function MatchedJobCard({ job }: { job: Job }) {
  const { t, lang } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const co = companyById(s, job.companyId);
  const m = matchScore(s, job, me(s));
  const gap = m.lines.find((l) => l.skill?.state === 'missing' && l.skill.courseId);
  const course = gap?.skill?.courseId ? s.courses.find((c) => c.id === gap.skill!.courseId) : undefined;
  return (
    <div className="card stack" style={{ padding: 16 }}>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <CompanyLogo company={co} size={52} />
        <button type="button" className="grow" style={{ textAlign: 'start' }} onClick={() => nav(`/job/${job.id}`)}>
          <div className="bold">{co?.name}</div><div className="small muted">{job.remote ? t('opp.remote') : job.city}, {t('opp.oman')}</div>
        </button>
        <IconButton label={job.saved ? t('act.saved') : t('act.save')} aria-pressed={!!job.saved} onClick={() => toggleSaveJob(job.id)}><Bookmark fill={job.saved ? 'currentColor' : 'none'} className={job.saved ? 'teal' : ''} /></IconButton>
      </div>
      <button type="button" className="between" style={{ textAlign: 'start', alignItems: 'flex-start' }} onClick={() => nav(`/job/${job.id}`)}>
        <div className="grow stack-sm">
          <span className="tag teal" style={{ justifySelf: 'start' }}>{t(`jobType.${job.type}`)}</span>
          <div className="title" style={{ fontSize: 22, lineHeight: '28px' }}>{job.title}</div>
          <div className="muted small">{t('units.hoursWeek', { n: job.hoursPerWeek })} · {payLabel(t, job)}</div>
        </div>
        <MatchRing value={m.score} size={84} />
      </button>
      <div className="row-sm wrap">{job.skills.map((sk) => <span key={sk} className="tag outline">{skillName(s, sk, lang)}</span>)}</div>
      {course ? (
        <button type="button" className="card teal" style={{ textAlign: 'start' }} onClick={() => nav(`/course/${course.id}?job=${job.id}`)}>
          <div className="bold teal">{t('opp.standOut')}</div>
          <div className="small teal">{t('opp.finishCourse', { course: course.title, n: course.minutes })} <span className="flip" aria-hidden>›</span></div>
          <div className="xs muted">{t('opp.addsPoints', { n: Math.round(gap!.skill!.gain) })}</div>
        </button>
      ) : null}
      <div className="row">
        {course ? <Button block onClick={() => nav(`/course/${course.id}?job=${job.id}`)}>{t('opp.startCourse')}</Button> : <Button block onClick={() => nav(`/job/${job.id}?apply=1`)}>{t('opp.applyDocv')}</Button>}
        <Button variant="outline" block onClick={() => nav(course ? `/job/${job.id}?apply=1` : `/job/${job.id}`)}>{course ? t('opp.applyAnyway') : t('opp.details')}</Button>
      </div>
    </div>
  );
}

export function JobRow({ job, onClick }: { job: Job; onClick?: () => void }) {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const co = companyById(s, job.companyId);
  const m = matchScore(s, job, me(s));
  return (
    <button type="button" className="card tap row" style={{ alignItems: 'flex-start' }} onClick={onClick ?? (() => nav(`/job/${job.id}`))}>
      <CompanyLogo company={co} size={48} />
      <div className="grow stack-sm" style={{ gap: 4 }}>
        <div className="bold">{job.title}</div>
        <div className="small muted">{co?.name} · {job.remote ? t('opp.remote') : job.city} · {t(`jobType.${job.type}`)}</div>
        <div className="row-sm"><span className="tag teal">{t('opp.matchN', { n: m.score })}</span>{job.unpaid ? <span className="tag amber">{t('money.unpaid')}</span> : null}</div>
      </div>
    </button>
  );
}

export function DotIcon() { return <CircleDot size={14} aria-hidden />; }
export function ClockIcon() { return <Clock size={14} aria-hidden />; }
