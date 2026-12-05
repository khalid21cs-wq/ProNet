import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Bell, MapPin, Briefcase, CalendarCheck, Check, ChevronDown, Copy, Megaphone, MoreHorizontal, PenSquare, Play, Plus, Scissors, ShieldCheck, Star, Type, Users, X, Link2, Captions, Lock, RefreshCw, MessageCircle, Info } from 'lucide-react';
import { useT } from '@/i18n';
import { toast, update, useStore } from '@/store/store';
import { actingAsCompany, companyById, companyVerified, fullName, isFollowing, jobsOfCompany, me, myCompany, skillName, userById } from '@/lib/selectors';
import { matchScore } from '@/lib/match';
import { RULES, daysSince } from '@/lib/rules';
import { closeJob, createAccessCode, createPost, ensureChat, follow, inviteTeam, launchCampaign, moveApplication, removeTeamMember, renewJob, saveJob, setActingAs, setTeamRole, unfollow } from '@/store/actions';
import type { AppStatus, JobType, ScreeningQ, TeamRole } from '@/types';
import { Avatar, CompanyLogo, Name } from '@/components/Avatar';
import { DataState, useLoad } from '@/components/DataState';
import { BottomNav, Header, OfflineBar, Screen, useOffline } from '@/components/Layout';
import { FLOW, MatchRing, StatusPill, payLabel } from '@/components/Opp';
import { Button, Checkbox, Chip, Chips, IconButton, Notice, Placeholder, Seg, Switch, TextField, UTabs } from '@/components/ui';
import { Modal, Sheet, useSheets } from '@/components/Overlays';

/* ---------------- RW-02 · Post a job (inside the one composer) ---------------- */
export function JobForm() {
  const { t, lang } = useT();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const s = useStore((st) => st);
  const co = myCompany(s);
  const verified = companyVerified(s);
  const existing = params.get('job') ? s.jobs.find((j) => j.id === params.get('job')) : undefined;
  const [f, setF] = useState({
    title: existing?.title ?? '', type: (existing?.type ?? 'full_time') as JobType, city: existing?.city ?? 'Muscat', remote: !!existing?.remote, hybrid: !!existing?.hybrid,
    requirements: existing?.requirements ?? '', autoMatch: existing?.autoMatch ?? true,
    unpaid: !!existing?.unpaid, payMin: String(existing?.payMin ?? ''), payMax: String(existing?.payMax ?? ''), hours: String(existing?.hoursPerWeek ?? 40),
    start: existing?.startDate ?? '2027-01', duration: String(existing?.durationMonths ?? ''), description: existing?.description ?? '',
    skills: existing?.skills ?? [] as string[], field: existing?.field ?? 'computing',
    ends: (existing?.endsAt ?? new Date(Date.now() + 30 * 864e5).toISOString()).slice(0, 10),
  });
  const [qs, setQs] = useState<ScreeningQ[]>(existing?.screening ?? []);
  const [skillQ, setSkillQ] = useState('');
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF({ ...f, [k]: v });
  const maxEnd = new Date(Date.now() + RULES.job.maxOpenDays * 864e5).toISOString().slice(0, 10);
  const payOk = f.unpaid || (Number(f.payMin) > 0 && (!f.payMax || Number(f.payMax) >= Number(f.payMin)));
  const valid = f.title.trim() && payOk && Number(f.hours) > 0 && f.start && f.description.trim().length >= 20 && f.skills.length > 0 && f.ends <= maxEnd;
  const submit = (publish: boolean) => {
    saveJob({ id: existing?.id, title: f.title.trim(), type: f.type, city: f.city, remote: f.remote, hybrid: f.hybrid, requirements: f.requirements.trim() || undefined, autoMatch: f.autoMatch, unpaid: f.unpaid, payMin: f.unpaid ? undefined : Number(f.payMin), payMax: f.unpaid ? undefined : Number(f.payMax || f.payMin),
      hoursPerWeek: Number(f.hours), startDate: f.start, durationMonths: Number(f.duration) || undefined, description: f.description, skills: f.skills, field: f.field,
      screening: qs.filter((q) => q.text.trim()), endsAt: new Date(f.ends).toISOString() }, publish);
    toast(publish && verified ? 'toast.jobPublished' : publish ? 'toast.jobDrafted' : 'toast.draftSaved');
    nav(verified ? '/workspace' : '/recruiter/status', { replace: true });
  };
  return (
    <div className="pad stack">
      <div className="notice teal"><CompanyLogo company={co} size={28} badge={false} /><span className="bold">{t('ws.postingAs', { c: co?.name ?? '' })}</span></div>
      {!verified ? <Notice tone="amber" icon={<Lock size={18} />}>{t('ws.draftOnly')}</Notice> : null}
      <TextField label={`${t('ws.jobTitle')} *`} value={f.title} onChange={(v) => set('title', v)} max={100} />
      <div><div className="label mb-8">{t('opp.type')} *</div><Chips tight>{(['internship', 'part_time', 'full_time', 'gig', 'freelance'] as JobType[]).map((ty) => <Chip key={ty} on={f.type === ty} onClick={() => set('type', ty)}>{t(`jobType.${ty}`)}</Chip>)}</Chips></div>
      <div className="stack-sm">
        <span className="label">{t('ws.where')} *</span>
        <Seg value={f.remote ? 'remote' : f.hybrid ? 'hybrid' : 'onsite'} onChange={(v) => setF({ ...f, remote: v === 'remote', hybrid: v === 'hybrid' })}
          options={[{ value: 'onsite', label: t('ws.onsite') }, { value: 'hybrid', label: t('opp.hybrid') }, { value: 'remote', label: t('opp.remote') }]} />
        {!f.remote ? <TextField label={t('opp.location')} hideLabel value={f.city} onChange={(v) => set('city', v)} prefix={<MapPin size={18} />} /> : null}
      </div>
      <div className="stack-sm">
        <div className="between"><span className="label">{t('ws.pay')} *</span><label className="row-sm small"><Switch checked={f.unpaid} onChange={(v) => set('unpaid', v)} label={t('money.unpaid')} />{t('money.unpaid')}</label></div>
        {f.unpaid ? <Notice tone="amber">{t('ws.unpaidNote')}</Notice> : (
          <div className="row"><div className="grow"><TextField value={f.payMin} onChange={(v) => set('payMin', v.replace(/\D/g, ''))} inputMode="numeric" prefix="OMR" placeholder={t('ws.min')} /></div><span>–</span>
            <div className="grow"><TextField value={f.payMax} onChange={(v) => set('payMax', v.replace(/\D/g, ''))} inputMode="numeric" prefix="OMR" placeholder={t('ws.max')} /></div></div>
        )}
      </div>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="grow"><TextField label={`${t('opp.hours')} *`} value={f.hours} onChange={(v) => set('hours', v.replace(/\D/g, ''))} inputMode="numeric" hint={t('ws.perWeek')} /></div>
        <div className="grow"><TextField label={`${t('opp.starts')} *`} type="month" value={f.start} onChange={(v) => set('start', v)} /></div>
      </div>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="grow"><TextField label={t('ws.durationMonths')} value={f.duration} onChange={(v) => set('duration', v.replace(/\D/g, ''))} inputMode="numeric" hint={t('ws.durationHint')} /></div>
        <div className="grow"><TextField label={t('ws.closesOn')} type="date" value={f.ends} onChange={(v) => set('ends', v)} error={f.ends > maxEnd ? t('ws.max60', { n: RULES.job.maxOpenDays }) : null} /></div>
      </div>
      <div className="field"><label>{t('opp.field')}</label><div className="input"><select value={f.field} onChange={(e) => set('field', e.target.value)}>{['computing', 'design', 'engineering', 'marketing', 'finance'].map((x) => <option key={x} value={x}>{t(`fields.${x}`)}</option>)}</select><ChevronDown size={18} /></div></div>
      <TextField label={`${t('ws.description')} *`} value={f.description} onChange={(v) => set('description', v)} multiline rows={5} max={3000} hint={t('ws.noPayment')} />
      <TextField label={t('ws.requirements')} value={f.requirements} onChange={(v) => set('requirements', v)} multiline rows={3} max={1500} placeholder={t('ws.requirementsPh')} />
      <div className="stack-sm">
        <div className="between"><span className="label">{t('ws.skills')} *</span><span className="xs muted">{f.skills.length} / {RULES.job.maxSkills}</span></div>
        <div className="row-sm wrap">{f.skills.map((sk) => <Chip key={sk} on sm onClick={() => set('skills', f.skills.filter((x) => x !== sk))}>{skillName(s, sk, lang)} ×</Chip>)}</div>
        <TextField value={skillQ} onChange={setSkillQ} placeholder={t('profile.searchSkills')} />
        <div className="row-sm wrap">{s.settings.skills.filter((sk) => !f.skills.includes(sk.id) && (!skillQ || `${sk.name} ${sk.nameAr}`.toLowerCase().includes(skillQ.toLowerCase()))).slice(0, 10).map((sk) => (
          <Chip key={sk.id} sm onClick={() => f.skills.length < RULES.job.maxSkills && set('skills', [...f.skills, sk.id])}>{lang === 'ar' ? sk.nameAr : sk.name} +</Chip>))}</div>
      </div>
      <div className="stack-sm">
        <div className="between"><span className="label">{t('ws.screening', { n: RULES.job.maxScreening })}</span>{qs.length < RULES.job.maxScreening ? <button type="button" className="link small" onClick={() => setQs([...qs, { id: `q${Date.now()}`, text: '', required: false }])}><Plus size={14} />{t('act.add')}</button> : null}</div>
        {qs.map((q, i) => (
          <div key={q.id} className="card soft stack-sm">
            <TextField value={q.text} onChange={(v) => setQs(qs.map((x, k) => (k === i ? { ...x, text: v } : x)))} placeholder={t('ws.questionPh')} max={200} />
            <div className="between"><Checkbox checked={q.required} onChange={(v) => setQs(qs.map((x, k) => (k === i ? { ...x, required: v } : x)))}>{t('ws.required')}</Checkbox>
              <button type="button" className="link small red" onClick={() => setQs(qs.filter((_, k) => k !== i))}>{t('act.remove')}</button></div>
          </div>
        ))}
      </div>
      <div className="card soft row"><Star className="teal" size={20} /><div className="grow"><div className="bold">{t('ws.autoMatch')}</div><div className="xs muted">{t('ws.autoMatchDesc')}</div></div><Switch checked={f.autoMatch} onChange={(v) => set('autoMatch', v)} label={t('ws.autoMatch')} /></div>
      <Button block disabled={!valid} onClick={() => submit(true)}>{verified ? t('ws.publish') : t('ws.saveDraftJob')}</Button>
      {verified ? <Button variant="ghost" block disabled={!f.title.trim()} onClick={() => submit(false)}>{t('act.saveDraft')}</Button> : null}
    </div>
  );
}

/** Event composer (company or personal) — v1 events embed an external stream link. */
export function EventForm() {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const verified = companyVerified(s);
  const [f, setF] = useState({ title: '', start: '', end: '', venue: '', stream: '', description: '' });
  const set = (k: keyof typeof f, v: string) => setF({ ...f, [k]: v });
  const valid = f.title.trim() && f.start && f.end && (f.venue.trim() || f.stream.trim());
  return (
    <div className="pad stack">
      {!verified ? <Notice tone="amber" icon={<Lock size={18} />}>{t('ws.draftOnly')}</Notice> : null}
      <TextField label={`${t('ws.eventTitle')} *`} value={f.title} onChange={(v) => set('title', v)} max={100} />
      <div className="row"><div className="grow"><TextField label={`${t('ws.starts')} *`} type="datetime-local" value={f.start} onChange={(v) => set('start', v)} /></div></div>
      <div className="row"><div className="grow"><TextField label={`${t('ws.ends')} *`} type="datetime-local" value={f.end} onChange={(v) => set('end', v)} /></div></div>
      <TextField label={t('ws.venue')} value={f.venue} onChange={(v) => set('venue', v)} />
      <TextField label={t('ws.stream')} value={f.stream} onChange={(v) => set('stream', v)} dir="ltr" placeholder="https://youtube.com/live/…" hint={t('ws.streamHint')} />
      <TextField label={t('ws.description')} value={f.description} onChange={(v) => set('description', v)} multiline rows={4} max={2000} />
      <Button block disabled={!valid || !verified} onClick={() => {
        update((d) => { d.events.unshift({ id: `e_${Date.now()}`, title: f.title, host: myCompany(d)?.name ?? fullName(me(d)), kind: 'talk', startsAt: new Date(f.start).toISOString(), endsAt: new Date(f.end).toISOString(), venue: f.venue || 'Online', streamUrl: f.stream || undefined, going: 0, connectionsGoing: [], agenda: [] }); });
        toast('toast.posted'); nav('/workspace', { replace: true });
      }}>{t('ws.publishEvent')}</Button>
    </div>
  );
}

/* ---------------- RW-03 · Company workspace ---------------- */
export function Workspace() {
  const { t, compact } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const co = myCompany(s);
  const user = me(s);
  const q = useLoad('workspace');
  const offline = useOffline();
  if (!co) return <Screen header={<Header back />}><div className="state"><h3>{t('ws.noCompany')}</h3><Button onClick={() => nav('/recruiter/start')}>{t('settings.openRecruiter')}</Button></div></Screen>;
  const verified = co.status === 'approved';
  const jobs = jobsOfCompany(s, co.id);
  const apps = s.applications.filter((a) => jobs.some((j) => j.id === a.jobId));
  const team = s.users.filter((u) => u.companyId === co.id);
  const hour = new Date().getHours();
  const canSeeCandidates = user.teamRole !== 'marketing';
  return (
    <div className="screen">
      <div className="topbar" style={{ padding: '10px 12px' }}>
        {/* The avatar switches to the personal profile; "Feed ›" opens RW-01 (home posting as company). */}
        <button type="button" aria-label={t('ws.toPersonal')} onClick={() => { setActingAs('personal'); nav('/me'); }}><CompanyLogo company={co} size={44} /></button>
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="bold ellipsis">{co.name}</div>
          <div className="small teal bold">{actingAsCompany(s) ? t('ws.postingAsCompany') : t('ws.postingPersonal')} · <button type="button" className="teal bold" onClick={() => { if (!actingAsCompany(s) && verified) setActingAs('company'); nav('/home'); }}>{t('ws.feed')} <span className="flip" aria-hidden>›</span></button></div>
        </div>
        <IconButton label={t('nav.notifications')} dot={s.recruiterNotifs.some((n) => n.unread)} onClick={() => nav('/notifications')}><Bell /></IconButton>
      </div>
      {offline ? <OfflineBar /> : null}
      <main className="body">
        <DataState q={q} skeleton="cards" empty={jobs.length === 0} emptyNode={<WorkspaceEmpty demo={q.forceEmpty} />}>
          <div className="pad stack-lg">
            {verified ? <div className="card gold row"><ShieldCheck /><span className="bold">{t('ws.verifiedBanner')}</span></div>
              : <button type="button" className="card amber row" onClick={() => nav('/recruiter/status')}><Lock /><span className="bold">{t('ws.pendingBanner')}</span></button>}
            <div><h1 className="title-lg">{t(hour < 12 ? 'ws.morning' : hour < 18 ? 'ws.afternoon' : 'ws.evening', { name: user.firstName })}</h1><p className="lead" style={{ margin: 0 }}>{t('ws.attention')}</p></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              <button type="button" className="qa" onClick={() => nav('/compose?tab=job')}><Briefcase />{t('ws.qaJob')}</button>
              <button type="button" className="qa" onClick={() => nav('/compose/video')} disabled={!verified} style={!verified ? { opacity: 0.5 } : undefined}><PenSquare />{t('ws.qaPost')}</button>
              <button type="button" className="qa" onClick={() => nav('/workspace/campaign')} disabled={!verified} style={!verified ? { opacity: 0.5 } : undefined}><Megaphone />{t('ws.qaCampaign')}</button>
              <button type="button" className="qa" onClick={() => nav('/workspace/team')}><Users />{t('ws.qaTeam')}</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button type="button" className="kpi" onClick={() => nav('/workspace/jobs')} style={{ textAlign: 'start' }}><b>{jobs.filter((j) => j.status === 'open').length}</b><span>{t('ws.activeJobs')}</span><span className="trend">{t('ws.trendJobs', { n: jobs.filter((j) => daysSince(j.postedAt) < 7).length })}</span></button>
              <div className="kpi"><b>{apps.length}</b><span>{t('ws.applicants')}</span><span className="trend">{t('ws.trendApps', { n: 12 })}</span></div>
              <div className="kpi"><b>{compact(18400)}</b><span>{t('ws.pageViews')}</span><span className="trend">{t('ws.trendViews', { n: 8 })}</span></div>
              <button type="button" className="kpi" onClick={() => nav('/workspace/team')} style={{ textAlign: 'start' }}><b>{team.length}</b><span>{t('ws.team')}</span><span className="trend" style={{ color: 'var(--muted)' }}>{t('ws.pendingInvites', { n: s.teamInvites.length })}</span></button>
            </div>
            {canSeeCandidates ? (
              <section>
                <div className="between"><h2 className="subtitle">{t('ws.pipeline')}</h2><button type="button" className="link small" onClick={() => nav('/workspace/jobs')}>{t('act.viewAll')}</button></div>
                {FLOW.map((st) => {
                  const n = apps.filter((a) => a.status === st).length;
                  return <div key={st} className="pipe-row"><StatusPill status={st} /><span className={`bar st-${st}`}><i className="status-fill" style={{ width: `${apps.length ? Math.max(4, (n / apps.length) * 100) : 0}%` }} /></span><b>{n}</b></div>;
                })}
                <p className="xs muted" style={{ margin: 0 }}>{t('ws.pipelineNote')}</p>
              </section>
            ) : <Notice tone="grey" icon={<Lock size={18} />}>{t('ws.marketingNoCandidates')}</Notice>}
            <div className="row"><Button variant="secondary" block onClick={() => nav(`/company/${co.id}`)}>{t('ws.viewPage')}</Button><Button variant="secondary" block onClick={() => nav('/workspace/jobs')}>{t('ws.manageJobs')}</Button></div>
            {s.campaigns.length ? <section className="stack-sm"><h2 className="subtitle">{t('ws.campaigns')}</h2>{s.campaigns.map((c) => <div key={c.id} className="card"><div className="bold">{c.name}</div><div className="small muted">{t('ws.campaignRoles', { n: c.jobIds.length })}</div></div>)}</section> : null}
          </div>
        </DataState>
      </main>
      <BottomNav />
    </div>
  );
}

/* ---------------- EMPTY-RW · Workspace for a new company ---------------- */
function WorkspaceEmpty({ demo }: { demo?: boolean }) {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const co = myCompany(s)!;
  const steps = [
    { k: 'page', done: !!(co.about && co.tagline && co.website), go: '/recruiter/build' },
    { k: 'job', done: !demo && jobsOfCompany(s, co.id).length > 0, go: '/compose?tab=job' },
    { k: 'team', done: !demo && (s.teamInvites.length > 0 || s.users.filter((u) => u.companyId === co.id).length > 1), go: '/workspace/team' },
  ];
  const n = steps.filter((x) => x.done).length;
  return (
    <div className="pad stack-lg">
      <div><h1 className="title-lg">{t('ws.welcomeName', { name: me(s).firstName })} 👋</h1><p className="lead" style={{ margin: 0 }}>{t(co.status === 'approved' ? 'ws.welcomeVerified' : 'ws.welcomePending')}</p></div>
      <Button block className="btn-xl" onClick={() => nav("/compose?tab=job")}><Plus size={20} />{t('ws.postFirstJob')}</Button>
      <div className="stack-sm">
        <div className="subtitle">{t('ws.getStarted', { n, total: steps.length })}</div>
        <div className="progress"><i style={{ width: `${(n / steps.length) * 100}%` }} /></div>
      </div>
      <div className="stack-sm">
        {steps.map((st) => (
          <button key={st.k} type="button" className={`check-row ${st.done ? 'done' : ''}`} onClick={() => nav(st.go)}>
            <span className={`box ${st.done ? 'on' : ''}`}>{st.done ? <Check size={16} /> : null}</span>
            <span className="grow">{t(`ws.step.${st.k}`)}</span><span className="flip faint" aria-hidden>›</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* Company jobs list: open / draft / closed, renew after 60 days */
export function WorkspaceJobs() {
  const { t, date } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const co = myCompany(s);
  const jobs = co ? jobsOfCompany(s, co.id) : [];
  const q = useLoad('ws-jobs');
  return (
    <Screen header={<Header back title={t('ws.manageJobs')} fallback="/workspace" end={<IconButton label={t('ws.qaJob')} onClick={() => nav('/compose?tab=job')}><Plus /></IconButton>} />}>
      <DataState q={q} empty={jobs.length === 0} emptyIcon={<Briefcase />} emptyTitle={t('ws.noJobs')} emptyAction={<Button size="md" onClick={() => nav('/compose?tab=job')}>{t('ws.qaJob')}</Button>}>
        <div className="pad stack">
          {jobs.map((j) => {
            const n = s.applications.filter((a) => a.jobId === j.id).length;
            const expired = new Date(j.endsAt) < new Date();
            return (
              <div key={j.id} className="card stack-sm">
                <div className="between"><div className="bold">{j.title}</div><span className={`tag ${j.status === 'open' ? 'green' : j.status === 'draft' ? 'amber' : ''}`}>{t(`ws.jobStatus.${expired && j.status === 'open' ? 'expired' : j.status}`)}</span></div>
                <div className="small muted">{t(`jobType.${j.type}`)} · {payLabel(t, j)} · {t('opp.closes', { d: date(j.endsAt) })}</div>
                <div className="row-sm wrap">
                  <Button size="sm" onClick={() => nav(`/workspace/jobs/${j.id}`)}>{t('ws.applicantsN', { n })}</Button>
                  <Button size="sm" variant="secondary" onClick={() => nav(`/compose?tab=job&job=${j.id}`)}>{t('act.edit')}</Button>
                  {j.status === 'open' && !expired ? <Button size="sm" variant="secondary" onClick={() => { closeJob(j.id); toast('toast.settingSaved'); }}>{t('ws.close')}</Button> : null}
                  {(j.status === 'closed' || expired) ? <Button size="sm" variant="outline" onClick={() => { renewJob(j.id); toast('toast.settingSaved'); }}><RefreshCw size={14} />{t('ws.renew')}</Button> : null}
                </div>
              </div>
            );
          })}
          <p className="xs muted" style={{ margin: 0 }}>{t('ws.renewNote', { n: RULES.job.maxOpenDays })}</p>
        </div>
      </DataState>
    </Screen>
  );
}

/* ---------------- RW-04 · Company page (sections stacked vertically) ---------------- */
export function CompanyPage() {
  const { id } = useParams();
  return <div className="screen"><main className="body"><CompanyPageBody companyId={id ?? ''} /></main></div>;
}

export function CompanyPageBody({ companyId, preview }: { companyId: string; preview?: boolean }) {
  const { t, compact } = useT();
  const nav = useNavigate();
  const sheets = useSheets();
  const s = useStore((st) => st);
  const co = companyById(s, companyId);
  const [menu, setMenu] = useState(false);
  const [msgTip, setMsgTip] = useState(false);
  const q = useLoad(`company-${companyId}`);
  if (!co) return <div className="state"><h3>{t('ws.noCompany')}</h3></div>;
  const verified = co.status === 'approved' && !preview;
  const admin = me(s).companyId === co.id && me(s).teamRole === 'owner';
  const jobs = jobsOfCompany(s, co.id).filter((j) => j.status === 'open' || preview);
  const employees = co.employees.map((e) => userById(s, e)).filter(Boolean);
  return (
    <>
      <div className="banner">
        <div className="xbox" /><span className="ph">{t('ws.dynamicCover')}</span>
        <div className="banner-actions">
          <IconButton label={t('nav.back')} className="filled" onClick={() => nav(-1)}><ArrowLeft className="flip" /></IconButton>
          {!preview ? <IconButton label={t('nav.more')} className="filled" onClick={() => setMenu(true)}><MoreHorizontal /></IconButton> : <span />}
        </div>
      </div>
      <div className="profile-head">
        <span style={{ display: 'inline-block', background: '#fff', padding: 4, borderRadius: 24 }}><CompanyLogo company={verified ? co : { ...co, status: 'pending' }} size={96} /></span>
        <div className="stack-sm mt-8">
          <h1 className="title-lg">{co.name}</h1>
          {verified ? <span className="tag gold" style={{ justifySelf: 'start' }}>★ {t('badge.l3')}</span> : <span className="tag amber" style={{ justifySelf: 'start' }}>{t('ws.notVerifiedYet')}</span>}
          <div dir="auto">{co.tagline}</div>
          <div className="small muted">{co.industry} · {t('ws.employeesN', { s: co.size })} · {co.city} · {t('ws.followersN', { n: compact(co.followers) })}</div>
        </div>
        {!preview ? (
          <div className="row mt-16" style={{ position: 'relative' }}>
            <Button block variant={isFollowing(s, co.id) ? 'secondary' : 'primary'} onClick={() => (isFollowing(s, co.id) ? unfollow(co.id) : follow(co.id))}>{isFollowing(s, co.id) ? t('act.following') : t('act.follow')}</Button>
            <Button block variant="secondary" onClick={() => setMsgTip(!msgTip)}>{t('act.message')}</Button>
            {msgTip ? <div className="tooltip" style={{ position: 'absolute', top: '110%', insetInlineEnd: 0, width: 240, zIndex: 3 }}>{t('ws.companyMsgTip')}</div> : null}
          </div>
        ) : null}
        {admin && !preview ? <Button variant="ghost" onClick={() => nav('/workspace/team')}><Users size={16} />{t('ws.manageAdmins')}</Button> : null}
      </div>
      <DataState q={q}>
        <div style={{ background: 'var(--band)', display: 'grid', gap: 8, marginTop: 12 }}>
          <section className="section"><div className="section-head"><h3>{t('profile.sections.about')}</h3></div><p style={{ margin: 0 }} dir="auto">{co.about || t('ws.noAbout')}</p>{co.website ? <a className="link small" href={`https://${co.website}`} target="_blank" rel="noreferrer">{co.website}</a> : null}</section>
          <section className="section"><div className="section-head"><h3>{t('profile.sections.spotlight')}</h3></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}><Placeholder style={{ borderRadius: 12, marginTop: 0 }}><span style={{ width: 44, height: 44, borderRadius: '50%', background: '#fff', display: 'grid', placeItems: 'center', position: 'relative' }}><Play size={18} /></span></Placeholder><Placeholder style={{ borderRadius: 12, marginTop: 0 }} /></div></section>
          <section className="section"><div className="section-head"><h3>{t('ws.products')}</h3></div>
            {co.products.length ? <div className="stack-sm">{co.products.map((p) => <div key={p.id} className="card row"><span className="sq" style={{ width: 44, height: 44, borderRadius: 10, background: 'var(--bg-2)' }} /><div className="grow"><div className="bold">{p.name}</div><div className="small muted">{p.desc}</div></div><span className="flip faint">›</span></div>)}</div>
              : <div className="card soft muted">+ {t('ws.addAfterApproval')}</div>}</section>
          <section className="section"><div className="section-head"><h3>{t('ws.jobsOpen', { n: jobs.length })}</h3></div>
            <div className="stack-sm">{jobs.map((j) => <button key={j.id} type="button" className="card tap between" onClick={() => nav(`/job/${j.id}`)}><div><div className="bold">{j.title}</div><div className="small muted">{t(`jobType.${j.type}`)} · {j.remote ? t('opp.remote') : j.hybrid ? t('opp.hybrid') : j.city}</div></div><span className="tag teal">{t('opp.apply')}</span></button>)}
              {!jobs.length ? <p className="muted small" style={{ margin: 0 }}>{t('ws.noOpenJobs')}</p> : null}</div></section>
          <section className="section"><div className="section-head"><h3>{t('ws.employeesOn', { n: employees.length })}</h3></div>
            <div className="row" style={{ gap: 0 }}>{employees.slice(0, 7).map((u, i) => <button key={u!.id} type="button" style={{ marginInlineStart: i ? -10 : 0 }} onClick={() => nav(`/u/${u!.username}`)}><Avatar user={u} size={44} badge={false} /></button>)}</div>
            <p className="xs muted" style={{ margin: '6px 0 0' }}>{t('ws.employeesNote')}</p></section>
          {s.settings.features.customerReviews && co.reviews?.length ? (
            <section className="section"><div className="section-head"><h3>{t('ws.reviews')}</h3></div>
              <div className="row"><b style={{ fontSize: 36 }}>4.6</b><div><div style={{ color: 'var(--gold)' }}>★★★★★</div><div className="small muted">{t('ws.reviewsN', { n: 128 })}</div></div></div>
              <div className="stack-sm mt-8">{co.reviews.map((r) => <div key={r.id} className="card soft"><div>{r.text}</div><div className="xs muted">{'★'.repeat(r.stars)} · {t('ws.verifiedCustomer')}</div></div>)}</div></section>
          ) : null}
        </div>
      </DataState>
      <Sheet open={menu} onClose={() => setMenu(false)} label={t('nav.more')}>
        <button type="button" className="menu-row" onClick={() => { setMenu(false); navigator.clipboard?.writeText(`https://pronet.om/c/${co.id}`).catch(() => {}); toast('toast.linkCopied'); }}><Link2 size={20} />{t('act.copyLink')}</button>
        {admin ? <button type="button" className="menu-row" onClick={() => { setMenu(false); nav('/workspace/team'); }}><Users size={20} />{t('ws.manageAdmins')}</button> : null}
        <button type="button" className="menu-row red" onClick={() => { setMenu(false); sheets.open({ type: 'report', target: 'company', id: co.id, preview: co.name }); }}>⚑ {t('act.report')}</button>
      </Sheet>
    </>
  );
}

/* ---------------- RW-05 · Admins & roles ---------------- */
export function Team() {
  const { t, ago, date } = useT();
  const s = useStore((st) => st);
  const co = myCompany(s);
  const owner = me(s).teamRole === 'owner';
  const team = s.users.filter((u) => u.companyId === co?.id);
  const [invite, setInvite] = useState(false);
  const [email, setEmail] = useState(''); const [role, setRole] = useState<TeamRole>('recruiter');
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const rolePill = (r?: TeamRole) => <span className={`tag ${r === 'owner' ? 'gold' : r === 'recruiter' ? 'blue' : 'purple'}`}>{t(`rc.role.${r ?? 'recruiter'}`)}</span>;
  const target = menuFor ? userById(s, menuFor) : undefined;
  return (
    <Screen header={<Header back title={t('ws.pageAdmins')} fallback="/workspace" />} footer={owner ? <Button block onClick={() => setInvite(true)}><Plus size={18} />{t('ws.inviteMember')}</Button> : undefined}>
      <div className="pad stack-lg">
        <Notice tone="blue" icon={<ShieldCheck size={18} />}>{t('ws.roleSafe')}</Notice>
        <section><div className="overline mb-8">{t('ws.activeMembers', { n: team.length })}</div>
          {team.map((u) => (
            <div key={u.id} className="list-row" style={{ paddingInline: 0 }}>
              <Avatar user={u} size={48} />
              <div className="grow"><Name user={u} /><div className="row-sm mt-8">{rolePill(u.teamRole)}{u.id === me(s).id ? <span className="xs muted">· {t('ws.you')}</span> : null}</div></div>
              {owner && u.id !== me(s).id ? <IconButton label={t('nav.more')} onClick={() => setMenuFor(u.id)}><MoreHorizontal /></IconButton> : null}
            </div>
          ))}
        </section>
        <section className="stack-sm"><div className="overline">{t('ws.pendingN', { n: s.teamInvites.length })}</div>
          {s.teamInvites.map((i) => <div key={i.email} className="card amber"><div className="bold" dir="ltr" style={{ textAlign: 'start' }}>{i.email} · {t(`rc.role.${i.role}`)}</div><div className="small">{t('ws.invitedAgo', { t: ago(i.at) })} · <button type="button" className="bold" style={{ color: 'inherit', textDecoration: 'underline' }} onClick={() => toast('toast.inviteSent')}>{t('ws.resend')}</button></div></div>)}
        </section>
        {owner ? (
          <section className="stack-sm"><div className="overline">{t('ws.accessCodes')}</div>
            <p className="small muted" style={{ margin: 0 }}>{t('ws.accessCodesDesc', { n: RULES.accessCodeDays })}</p>
            {s.accessCodes.slice(0, 3).map((a) => <div key={a.code} className="card between"><span className="bold" dir="ltr" style={{ letterSpacing: '.15em' }}>{a.code}</span><span className="xs muted">{t(`rc.role.${a.role}`)} · {a.used ? t('ws.used') : t('ws.expires', { d: date(a.expiresAt) })}</span></div>)}
            <Button variant="outline" size="md" onClick={() => setCode(createAccessCode('recruiter'))}><Plus size={16} />{t('ws.createCode')}</Button>
          </section>
        ) : null}
        <div className="card soft stack-sm"><div className="bold">{t('ws.whatRoles')}</div>
          {(['owner', 'recruiter', 'marketing'] as TeamRole[]).map((r) => <div key={r} className="small"><b>{t(`rc.role.${r}`)}:</b> {t(`rc.roleDesc.${r}`)}</div>)}</div>
      </div>
      <Sheet open={invite} onClose={() => setInvite(false)} title={t('ws.inviteMember')} footer={<Button block disabled={!/@/.test(email)} onClick={() => { inviteTeam(email, role); setInvite(false); setEmail(''); }}>{t('ws.sendInvite')}</Button>}>
        <div className="stack"><TextField label={t('rc.workEmail')} value={email} onChange={setEmail} dir="ltr" inputMode="email" placeholder={`name@${co?.workEmailDomain ?? 'company.om'}`} />
          <Chips wrap tight>{(['recruiter', 'marketing', 'owner'] as TeamRole[]).map((r) => <Chip key={r} on={role === r} onClick={() => setRole(r)}>{t(`rc.role.${r}`)}</Chip>)}</Chips>
          <div className="card green small">{t(`rc.roleDesc.${role}`)}</div></div>
      </Sheet>
      <Sheet open={!!target} onClose={() => setMenuFor(null)} title={target ? fullName(target) : ''}>
        <div className="label mb-8">{t('ws.changeRole')}</div>
        <Chips wrap tight>{(['owner', 'recruiter', 'marketing'] as TeamRole[]).map((r) => <Chip key={r} on={target?.teamRole === r} onClick={() => { setTeamRole(target!.id, r); setMenuFor(null); }}>{t(`rc.role.${r}`)}</Chip>)}</Chips>
        <button type="button" className="menu-row red mt-16" onClick={() => { removeTeamMember(target!.id); setMenuFor(null); }}><X size={20} />{t('ws.removeMember')}</button>
      </Sheet>
      <Modal open={!!code} onClose={() => setCode(null)} label={t('ws.accessCodes')}>
        <div className="stack center"><h2 className="title">{t('ws.codeReady')}</h2><div className="title-xl" dir="ltr" style={{ letterSpacing: '.2em' }}>{code}</div><p className="small muted" style={{ margin: 0 }}>{t('ws.codeOnce', { n: RULES.accessCodeDays })}</p>
          <Button onClick={() => { navigator.clipboard?.writeText(code ?? '').catch(() => {}); toast('toast.copied'); setCode(null); }}><Copy size={16} />{t('act.copyLink')}</Button></div>
      </Modal>
    </Screen>
  );
}

/* ---------------- RW-06 · Applicants list (sorted by the same match score) ---------------- */
export function Applicants() {
  const { jobId } = useParams();
  const { t, ago } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const job = s.jobs.find((j) => j.id === jobId);
  const [f, setF] = useState<'all' | 'new' | AppStatus>('all');
  const [sort, setSort] = useState<'match' | 'newest'>('match');
  const q = useLoad(`applicants-${jobId}-${f}`);
  const apps = useMemo(() => {
    if (!job) return [];
    return s.applications.filter((a) => a.jobId === job.id && a.status !== 'withdrawn')
      .map((a) => ({ a, u: userById(s, a.userId)!, m: matchScore(s, job, userById(s, a.userId)).score }))
      .filter((x) => f === 'all' || (f === 'new' ? x.a.isNew : x.a.status === f))
      .sort((x, y) => (sort === 'match' ? y.m - x.m : y.a.createdAt.localeCompare(x.a.createdAt)));
  }, [s, job, f, sort]);
  if (!job) return null;
  const all = s.applications.filter((a) => a.jobId === job.id && a.status !== 'withdrawn');
  if (me(s).teamRole === 'marketing') return <Screen header={<Header back title={t('ws.applicants')} />}><div className="pad"><Notice tone="grey" icon={<Lock size={18} />}>{t('ws.marketingNoCandidates')}</Notice></div></Screen>;
  return (
    <div className="screen">
      <Header back title={t('ws.applicants')} fallback="/workspace/jobs" />
      <main className="body">
        <div className="pad-x small muted" style={{ paddingTop: 12 }}>{job.title} · {all.length}</div>
        <Chips>{(['all', 'new', 'applied', 'in_review', 'shortlisted', 'interview', 'accepted', 'hired', 'not_selected'] as const).map((k) => (
          <Chip key={k} on={f === k} onClick={() => setF(k)} count={k === 'all' ? all.length : k === 'new' ? all.filter((a) => a.isNew).length : all.filter((a) => a.status === k).length}>{k === 'all' ? t('status.all') : k === 'new' ? t('ws.new') : t(`status.${k}`)}</Chip>))}</Chips>
        <div className="pad-x"><label className="link small" style={{ position: 'relative' }}>{t('ws.sort')}
          <select value={sort} onChange={(e) => setSort(e.target.value as 'match' | 'newest')} style={{ border: 0, background: 'transparent', color: 'inherit', fontWeight: 600 }}><option value="match">{t('ws.bestMatch')}</option><option value="newest">{t('ws.newest')}</option></select></label></div>
        <DataState q={q} empty={apps.length === 0} emptyIcon={<Users />} emptyTitle={t('ws.noApplicants')} emptyBody={t('ws.noApplicantsBody')}
          emptyAction={<div className="stack-sm" style={{ justifyItems: 'center' }}>
            <Button size="md" onClick={() => { navigator.clipboard?.writeText(`https://pronet.om/j/${jobId}`).catch(() => {}); toast('toast.linkCopied'); }}>{t('ws.shareJob')}</Button>
            <button type="button" className="link-btn" onClick={() => nav(`/bloom/new?type=open_seat&job=${jobId}`)}>{t('ws.postOpenSeat')}</button>
          </div>}>
          <div className="pad stack">
            {apps.map(({ a, u, m }) => (
              <button key={a.id} type="button" className="card tap row" onClick={() => nav(`/workspace/applicant/${a.id}`)}>
                <Avatar user={u} size={52} />
                <div className="grow stack-sm" style={{ gap: 4 }}><Name user={u} /><div className="small muted ellipsis">{u.headline}</div>
                  <div className="row-sm">{a.isNew ? <span className="tag">{t('ws.new')}</span> : <StatusPill status={a.status} />}<span className="xs muted">{ago(a.createdAt)}</span></div></div>
                <MatchRing value={m} size={64} label="" />
              </button>
            ))}
          </div>
        </DataState>
      </main>
    </div>
  );
}

/* ---------------- RW-07 · Candidate review ---------------- */
export function Candidate() {
  const { appId } = useParams();
  const { t, lang } = useT();
  const nav = useNavigate();
  const sheets = useSheets();
  const s = useStore((st) => st);
  const a = s.applications.find((x) => x.id === appId);
  const [tab, setTab] = useState<'docv' | 'pitch' | 'answers'>('docv');
  const [confirm, setConfirm] = useState<AppStatus | null>(null);
  if (!a) return null;
  const job = s.jobs.find((j) => j.id === a.jobId)!;
  const u = userById(s, a.userId)!;
  const m = matchScore(s, job, u);
  const idx = FLOW.indexOf(a.status);
  const final = ['hired', 'not_selected', 'withdrawn'].includes(a.status);
  const move = (st: AppStatus) => { moveApplication(a.id, st); toast(st === 'hired' ? 'toast.hired' : 'toast.statusMoved', { status: t(`status.${st}`) }); setConfirm(null); };
  return (
    <Screen header={<Header back title={t('ws.candidate')} fallback={`/workspace/jobs/${job.id}`} end={<IconButton label={t('act.report')} onClick={() => sheets.open({ type: 'report', target: 'person', id: u.id, preview: `@${u.username}` })}><MoreHorizontal /></IconButton>} />}
      footer={final ? <div className="between"><StatusPill status={a.status} /><Button variant="ghost" onClick={() => nav(`/chat/${ensureChat(u.id, 'opportunity')}`)}><MessageCircle size={18} />{t('ws.messageCandidate')}</Button></div> : (
        <div className="stack-sm">
          {/* Same status names as the student tracker. Forward only; "Not selected" before Accepted; "Mark as hired" after Accepted. */}
          <div className="action-grid">
            <Button variant="danger" block disabled={idx >= FLOW.indexOf('accepted')} onClick={() => setConfirm('not_selected')}>{t('ws.notSelected')}</Button>
            <Button variant="secondary" block disabled={idx >= 1} onClick={() => move('in_review')}>{t('status.in_review')}</Button>
            <Button variant="outline" block disabled={idx >= 2} onClick={() => move('shortlisted')}>{t('ws.shortlist')}</Button>
            <Button variant="outline" block disabled={idx >= 3} onClick={() => move('interview')}>{t('ws.inviteInterview')}</Button>
            <Button block disabled={idx >= 4} onClick={() => move('accepted')}>{t('act.accept')}</Button>
            <Button variant="dark" block disabled={a.status !== 'accepted'} onClick={() => setConfirm('hired')}>{t('ws.markHired')}</Button>
          </div>
          <div className="row">
            {a.status === 'interview' || a.status === 'shortlisted' ? <Button variant="ghost" block onClick={() => nav(`/chat/${ensureChat(u.id, 'opportunity')}`)}><CalendarCheck size={18} />{t('ws.offerSlots')}</Button> : null}
            <Button variant="ghost" block onClick={() => nav(`/chat/${ensureChat(u.id, 'opportunity')}`)}><MessageCircle size={18} />{t('ws.messageCandidate')}</Button>
          </div>
        </div>
      )}>
      <div className="pad stack">
        <div className="row">
          <Avatar user={u} size={80} />
          <div className="grow"><h1 className="title"><Name user={u} /></h1><div className="small muted">{u.headline} · {u.city}</div><div className="mt-8"><StatusPill status={a.status} /></div></div>
          <MatchRing value={m.score} size={84} />
        </div>
        <Seg value={tab} onChange={setTab} options={[{ value: 'docv', label: t('profile.tabDocv') }, { value: 'pitch', label: t('ws.pitchTab') }, { value: 'answers', label: t('ws.answersTab') }]} />
        {tab === 'docv' ? (
          <div className="stack">
            <h2 className="subtitle">{t('ws.whyMatches', { name: u.firstName })}</h2>
            {m.lines.map((l, i) => (
              <div key={i} className="why"><span className={`ic ${l.ok === 'full' ? 'ok' : l.ok === 'half' ? 'half' : 'no'}`}>{l.ok === 'none' ? <X size={14} /> : <Check size={14} />}</span>
                <div>{l.skill ? <><b>{skillName(s, l.skill.id, lang)}</b> — {l.skill.state === 'vouched' ? t('opp.vouchedBy', { n: l.skill.vouches }) : l.skill.state === 'unvouched' ? t('ws.unvouchedR') : t('ws.missingR')}</> : t(`opp.part.${l.part}.${l.ok}`, { n: Math.round((l.points / Math.max(1, l.max)) * 100) })}</div>
                <span className="small muted">+{Math.round(l.points)}</span></div>
            ))}
            <Button variant="secondary" onClick={() => nav(`/u/${u.username}`)}>{t('ws.openDocv')}</Button>
          </div>
        ) : tab === 'pitch' ? (
          a.withPitch ? <Placeholder ratio="r9x16" label={t('ws.pitch45')} style={{ borderRadius: 16 }}><span style={{ width: 56, height: 56, borderRadius: '50%', background: '#fff', display: 'grid', placeItems: 'center', position: 'relative' }}><Play /></span></Placeholder>
            : <div className="card soft muted">{t('ws.noPitch')}</div>
        ) : (
          <div className="stack-sm">{job.screening.length ? job.screening.map((sq) => <div key={sq.id} className="card soft"><div className="bold">Q: {sq.text}</div><div dir="auto">“{a.answers[sq.id] ?? t('ws.noAnswer')}”</div></div>) : <div className="card soft muted">{t('ws.noScreening')}</div>}</div>
        )}
        <p className="xs muted" style={{ margin: 0 }}>{t('ws.movesTracker')}</p>
      </div>
      <Modal open={!!confirm} onClose={() => setConfirm(null)} label={t('ws.confirm')}>
        <div className="stack"><h2 className="title">{confirm === 'hired' ? t('ws.confirmHired', { name: u.firstName }) : t('ws.confirmNotSelected', { name: u.firstName })}</h2>
          <p className="muted" style={{ margin: 0 }}>{confirm === 'hired' ? t('ws.hiredNote') : t('ws.notSelectedNote')}</p>
          <div className="row"><Button variant="secondary" block onClick={() => setConfirm(null)}>{t('act.cancel')}</Button><Button variant={confirm === 'hired' ? 'green' : 'danger-fill'} block onClick={() => move(confirm!)}>{t('act.confirm')}</Button></div></div>
      </Modal>
    </Screen>
  );
}

/* ---------------- RW-08 · Vertical video post ---------------- */
export function VideoPost() {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const co = myCompany(s);
  const jobs = co ? jobsOfCompany(s, co.id).filter((j) => j.status === 'open') : [];
  const [asCompany, setAsCompany] = useState(true);
  const [caption, setCaption] = useState('');
  const [jobId, setJobId] = useState(jobs[0]?.id ?? '');
  const [jobSheet, setJobSheet] = useState(false);
  const [secs, setSecs] = useState(42);
  const job = jobs.find((j) => j.id === jobId);
  return (
    <div className="screen dark">
      <div className="cam">
        <IconButton label={t('nav.close')} className="on-dark" onClick={() => nav(-1)} style={{ position: 'absolute', top: 12, insetInlineStart: 8 }}><X /></IconButton>
        <label className="dark-pill" style={{ position: 'absolute', top: 14, left: '50%', transform: 'translateX(-50%)' }}>
          <select aria-label={t('compose.postingAs')} value={asCompany ? 'c' : 'p'} onChange={(e) => setAsCompany(e.target.value === 'c')} style={{ background: 'transparent', border: 0, color: '#fff', fontWeight: 600, appearance: 'none' }}>
            <option value="c" style={{ color: '#111' }}>{t('ws.postingAsShort', { c: co?.name ?? '' })}</option><option value="p" style={{ color: '#111' }}>{t('ws.postingAsShort', { c: fullName(me(s)) })}</option>
          </select><ChevronDown size={16} />
        </label>
        <div className="cam-tools">
          <button type="button" onClick={() => document.getElementById('vcap')?.focus()}><span className="c">Aa</span>{t('bloom.text')}</button>
          <button type="button" onClick={() => setSecs(Math.max(5, secs - 5))}><span className="c"><Scissors size={20} /></span>{t('ws.trim')}</button>
          <button type="button" onClick={() => setJobSheet(true)}><span className="c"><Briefcase size={20} /></span>{t('ws.jobLink')}</button>
          <button type="button" aria-disabled="true" style={{ opacity: 0.5 }}><span className="c"><Captions size={20} /></span>{t('ws.captionsSoon')}</button>
        </div>
        <span>{t('ws.videoPreview')}</span>
      </div>
      <div style={{ background: '#1f2023', padding: '12px 16px 18px', display: 'grid', gap: 10 }}>
        {job ? <div className="card row" style={{ background: '#fff', color: 'var(--ink)' }}><CompanyLogo company={co} size={44} badge={false} /><div className="grow"><div className="bold">{job.title}</div><div className="small teal">{t('post.tapToApply')}</div></div><IconButton label={t('act.remove')} onClick={() => setJobId('')}><X size={16} /></IconButton></div> : null}
        <input id="vcap" aria-label={t('compose.caption')} placeholder={t('ws.captionPh')} value={caption} onChange={(e) => setCaption(e.target.value)} dir="auto" style={{ background: 'rgba(255,255,255,.12)', border: 0, borderRadius: 14, padding: '14px 16px', color: '#fff', outline: 'none' }} />
        <span className="tag" style={{ justifySelf: 'start', background: '#fff' }}>0:{String(secs).padStart(2, '0')} / 1:30</span>
        <Button block disabled={secs > RULES.video.seconds} onClick={() => { createPost({ format: 'video', asCompany, visibility: 'anyone', videoSeconds: secs, caption, jobId: jobId || undefined }); toast('toast.posted'); nav('/home', { replace: true }); }}>{t('ws.postVideo')}</Button>
      </div>
      <Sheet open={jobSheet} onClose={() => setJobSheet(false)} title={t('ws.jobLink')}>
        {jobs.map((j) => <button key={j.id} type="button" className="menu-row" onClick={() => { setJobId(j.id); setJobSheet(false); }}><Briefcase size={20} />{j.title}{jobId === j.id ? <Check className="teal" /> : null}</button>)}
      </Sheet>
    </div>
  );
}

/* ---------------- RW-09 · Hiring campaign ---------------- */
export function Campaign() {
  const { t, num } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const co = myCompany(s);
  const jobs = co ? jobsOfCompany(s, co.id).filter((j) => j.status === 'open') : [];
  const unis = s.settings.universityDomains.map((d) => d.university);
  const [f, setF] = useState({ name: '', jobIds: jobs.map((j) => j.id), universities: [unis[0]], fields: ['computing'], gradYears: ['2027'], feed: true, bloom: true, live: false, starts: '2027-02-01', ends: '2027-02-28' });
  const toggleIn = (k: 'jobIds' | 'universities' | 'fields' | 'gradYears', v: string) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] });
  const reach = Math.round(420 * f.universities.length * Math.max(1, f.fields.length) * Math.max(1, f.gradYears.length) * (f.feed ? 1 : 0.6) * (f.bloom ? 1.15 : 1));
  const valid = f.name.trim() && f.jobIds.length && f.universities.length && (f.feed || f.bloom || f.live) && f.ends >= f.starts;
  return (
    <Screen header={<Header close title={t('ws.newCampaign')} fallback="/workspace" />} footer={<Button block disabled={!valid} onClick={() => { launchCampaign(f); toast('toast.campaignLaunched'); nav('/workspace', { replace: true }); }}>{t('ws.launch')}</Button>}>
      <div className="pad stack-lg">
        <TextField label={t('ws.campaignName')} value={f.name} onChange={(v) => setF({ ...f, name: v })} placeholder={t('ws.campaignPh')} />
        <div><div className="label mb-8">{t('ws.roles')}</div><Chips wrap tight>{jobs.map((j) => <Chip key={j.id} on={f.jobIds.includes(j.id)} onClick={() => toggleIn('jobIds', j.id)}>{j.title}{f.jobIds.includes(j.id) ? ' ✓' : ''}</Chip>)}<Chip onClick={() => nav('/compose?tab=job')}><Plus size={14} />{t('act.add')}</Chip></Chips></div>
        <div className="stack-sm"><div className="label">{t('ws.whoSees')}</div>
          <Chips wrap tight>{unis.map((u) => <Chip sm key={u} on={f.universities.includes(u)} onClick={() => toggleIn('universities', u)}>{u}</Chip>)}</Chips>
          <Chips wrap tight>{['computing', 'design', 'engineering', 'marketing', 'finance'].map((x) => <Chip sm key={x} on={f.fields.includes(x)} onClick={() => toggleIn('fields', x)}>{t(`fields.${x}`)}</Chip>)}</Chips>
          <Chips wrap tight>{['2026', '2027', '2028'].map((y) => <Chip sm key={y} on={f.gradYears.includes(y)} onClick={() => toggleIn('gradYears', y)}>{t('ws.graduating', { y })}</Chip>)}</Chips></div>
        <div className="group">
          <div className="settings-row"><div className="grow t">{t('ws.whereFeed')}</div><Switch checked={f.feed} onChange={(v) => setF({ ...f, feed: v })} label={t('ws.whereFeed')} /></div>
          <div className="settings-row"><div className="grow t">{t('ws.whereBloom')}</div><Switch checked={f.bloom} onChange={(v) => setF({ ...f, bloom: v })} label={t('ws.whereBloom')} /></div>
          <div className="settings-row"><div className="grow t">{t('ws.whereLive')}</div><Switch checked={f.live} onChange={(v) => setF({ ...f, live: v })} label={t('ws.whereLive')} /></div>
        </div>
        <div className="row"><div className="grow"><TextField label={t('ws.starts')} type="date" value={f.starts} onChange={(v) => setF({ ...f, starts: v })} /></div><div className="grow"><TextField label={t('ws.ends')} type="date" value={f.ends} onChange={(v) => setF({ ...f, ends: v })} /></div></div>
        <div className="card teal bold">≈ {t('ws.reach', { n: num(reach) })}</div>
      </div>
    </Screen>
  );
}

export const _ws = { Type, Info, UTabs };
