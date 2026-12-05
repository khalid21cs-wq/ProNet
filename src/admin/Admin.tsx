// ProNet admin panel (web, ProNet team only). "It can be plain and simple: a web page with tables and buttons."
import { useMemo, useState, type ReactNode } from 'react';
import { NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { BarChart3, Building2, Flag, Users, Settings as Gear, Megaphone, ScrollText, LogOut, Download, ShieldCheck, Smartphone } from 'lucide-react';
import { useT } from '@/i18n';
import { toast, update, useStore } from '@/store/store';
import { traction } from '@/data/mock';
import { fullName } from '@/lib/selectors';
import { FREE_EMAIL_DOMAINS, RULES } from '@/lib/rules';
import { matches } from '@/lib/search';
import { adminAct, adminLog, decideCompany, setLang } from '@/store/actions';
import type { Report } from '@/types';
import { FlowerMark } from '@/components/Avatar';
import { Button, OtpInput, Seg, Switch, TextField } from '@/components/ui';
import { DEMO } from '@/screens/onboarding/Onboarding';

function useAdmin() { return useStore((s) => s.admin); }

export function AdminApp() {
  const admin = useAdmin();
  return (
    <Routes>
      <Route path="login" element={<AdminLogin />} />
      <Route path="*" element={admin.authed ? <AdminShell /> : <Navigate to="/admin/login" replace />} />
    </Routes>
  );
}

/* Admin sign-in uses two-factor authentication. */
function AdminLogin() {
  const { t } = useT();
  const nav = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('alaa@pronet.om');
  const [pw, setPw] = useState('');
  const [code, setCode] = useState('');
  const [role, setRole] = useState<'admin' | 'moderator'>('admin');
  const [err, setErr] = useState(false);
  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', background: 'var(--navy)', padding: 20 }}>
      <div className="panel" style={{ width: 'min(420px, 100%)', background: '#fff', borderRadius: 20, padding: 28 }}>
        <div className="row" style={{ marginBottom: 20 }}><span style={{ background: 'var(--navy)', borderRadius: 12, padding: 6, display: 'inline-grid' }}><FlowerMark size={32} /></span><div><div className="bold">ProNet</div><div className="small muted">{t('admin.panel')}</div></div></div>
        {step === 1 ? (
          <div className="stack">
            <h1 className="title">{t('admin.signIn')}</h1>
            <TextField label={t('admin.email')} value={email} onChange={setEmail} dir="ltr" />
            <TextField label={t('onb.password')} value={pw} onChange={setPw} toggleShow />
            <Seg value={role} onChange={setRole} options={[{ value: 'admin', label: t('admin.roleAdmin') }, { value: 'moderator', label: t('admin.roleMod') }]} />
            <Button block disabled={!email || !pw} onClick={() => setStep(2)}>{t('act.continue')}</Button>
            <p className="xs muted" style={{ margin: 0 }}>{t('admin.demoLogin')}</p>
          </div>
        ) : (
          <div className="stack">
            <h1 className="title row-sm"><Smartphone size={20} />{t('admin.twoFactor')}</h1>
            <p className="muted small" style={{ margin: 0 }}>{t('admin.twoFactorBody')}</p>
            <OtpInput label={t('onb.codeLabel')} value={code} error={err} onChange={(v) => { setCode(v); setErr(false); }} onComplete={(c) => {
              if (c !== DEMO.code) { setErr(true); return; }
              update((d) => { d.admin = { ...d.admin, authed: true, role, name: role === 'admin' ? 'Alaa (Admin)' : 'Moderator' }; });
              nav('/admin', { replace: true });
            }} />
            <p className="xs faint" style={{ margin: 0 }}>{t('onb.demoCode', { code: DEMO.code })}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function AdminShell() {
  const { t, lang } = useT();
  const admin = useAdmin();
  const nav = useNavigate();
  const pending = useStore((s) => s.companies.filter((c) => c.status === 'pending').length);
  const open = useStore((s) => s.reports.filter((r) => r.status === 'open').length);
  const full = admin.role === 'admin';
  const link = (to: string, icon: ReactNode, label: string, badge?: number) => (
    <NavLink to={to} end className={({ isActive }) => (isActive ? 'on' : '')}>{icon}<span className="grow">{label}</span>{badge ? <span className="tag red">{badge}</span> : null}</NavLink>
  );
  return (
    <div className="admin">
      <aside>
        <div className="row" style={{ padding: '0 8px 16px', color: '#fff' }}><FlowerMark size={28} /><b>ProNet {t('admin.short')}</b></div>
        {full ? link('/admin', <BarChart3 size={18} />, t('admin.nav.dashboard')) : null}
        {link('/admin/companies', <Building2 size={18} />, t('admin.nav.companies'), pending)}
        {link('/admin/reports', <Flag size={18} />, t('admin.nav.reports'), open)}
        {full ? <>
          {link('/admin/users', <Users size={18} />, t('admin.nav.users'))}
          {link('/admin/settings', <Gear size={18} />, t('admin.nav.settings'))}
          {link('/admin/content', <Megaphone size={18} />, t('admin.nav.content'))}
          {link('/admin/audit', <ScrollText size={18} />, t('admin.nav.audit'))}
        </> : null}
        <div style={{ marginTop: 24, padding: '0 8px', fontSize: 13 }}>{admin.name} · {t(admin.role === 'admin' ? 'admin.roleAdmin' : 'admin.roleMod')}</div>
        <button type="button" style={{ color: '#cfd6ea', padding: '10px 12px', textAlign: 'start' }} onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}>{lang === 'en' ? 'العربية' : 'English'}</button>
        <button type="button" className="row-sm" style={{ color: '#cfd6ea', padding: '10px 12px' }} onClick={() => { update((d) => { d.admin.authed = false; }); nav('/admin/login'); }}><LogOut size={18} />{t('act.signOut')}</button>
        <a href="#/home" style={{ fontSize: 13 }}>← {t('admin.backToApp')}</a>
      </aside>
      <main>
        <Routes>
          <Route index element={full ? <Dashboard /> : <Navigate to="/admin/reports" replace />} />
          <Route path="companies" element={<Companies />} />
          <Route path="reports" element={<Reports />} />
          {full ? <>
            <Route path="users" element={<UsersPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="content" element={<Content />} />
            <Route path="audit" element={<Audit />} />
          </> : null}
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function Bars({ data, labels }: { data: number[]; labels: string[] }) {
  const max = Math.max(1, ...data);
  return <div className="bar-chart">{data.map((v, i) => <div key={i} title={`${labels[i]}: ${v}`}><i style={{ height: `${(v / max) * 100}%` }} /><span>{labels[i]}</span></div>)}</div>;
}

/* 1 · Dashboard: traction numbers for Future Fund Oman (+ Thiqa "Notify me" demand) */
function Dashboard() {
  const { t, num } = useT();
  const s = useStore((st) => st);
  const thiqa = traction.thiqaNotify + (s.prefs.thiqaNotify ? 1 : 0);
  const target = (label: string, n: number, goal: number, sub?: string) => (
    <div className="panel target">
      <div className="small muted">{label}</div>
      <div className="title-lg">{num(n)} <span className="small muted">/ {num(goal)}</span></div>
      <div className="progress"><i style={{ width: `${Math.min(100, (n / goal) * 100)}%` }} /></div>
      {sub ? <div className="xs muted">{sub}</div> : null}
    </div>
  );
  const exportCsv = () => {
    const rows = [['metric', ...traction.weeks], ['sign_ups', ...traction.signups], ['applications', ...traction.applications], ['hires', ...traction.hires],
      ...Object.entries(traction.jobsPosted).map(([k, v]) => [`jobs_${k}`, ...v]), ...Object.entries(traction.content).map(([k, v]) => [k, ...v]), ...Object.entries(traction.social).map(([k, v]) => [k, ...v])];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'pronet-traction.csv'; a.click();
    adminLog('export_csv', 'traction');
  };
  return (
    <>
      <div className="a-head"><div><h1 className="title-lg">{t('admin.nav.dashboard')}</h1><div className="small muted">{t('admin.dashSub')}</div></div><Button variant="secondary" onClick={exportCsv}><Download size={16} />{t('admin.export')}</Button></div>
      <div className="a-grid">
        {target(t('admin.m.students'), traction.students, 1000, t('admin.m.studentsSub', { n: num(traction.verifiedStudents) }))}
        {target(t('admin.m.seekers'), traction.jobSeekers, 1000)}
        {target(t('admin.m.recruiters'), traction.recruiters, 500, t('admin.m.recruitersSub', { n: traction.verifiedCompanies }))}
        <div className="panel target"><div className="small muted">{t('admin.m.thiqa')}</div><div className="title-lg">{num(thiqa)}</div><div className="xs muted">{t('admin.m.thiqaSub')}</div></div>
      </div>
      <div className="a-grid" style={{ marginTop: 14 }}>
        <div className="panel"><div className="small muted">{t('admin.m.dau')}</div><div className="title">{num(traction.dau)} · {num(traction.wau)} · {num(traction.mau)}</div><div className="xs muted">{t('admin.m.dauSub')}</div></div>
        <div className="panel"><div className="small muted">{t('admin.m.retention')}</div><div className="title">{traction.retention7}% · {traction.retention30}%</div><div className="xs muted">{t('admin.m.retentionSub')}</div></div>
        <div className="panel"><div className="small muted">{t('admin.m.hires')}</div><div className="title">{num(traction.hires.reduce((a, b) => a + b, 0))}</div><div className="xs muted">{t('admin.m.hiresSub')}</div></div>
      </div>
      <div className="a-grid" style={{ marginTop: 14 }}>
        <div className="panel"><div className="bold">{t('admin.c.signups')}</div><Bars data={traction.signups} labels={traction.weeks} /></div>
        <div className="panel"><div className="bold">{t('admin.c.applications')}</div><Bars data={traction.applications} labels={traction.weeks} /></div>
        <div className="panel"><div className="bold">{t('admin.c.hires')}</div><Bars data={traction.hires} labels={traction.weeks} /></div>
      </div>
      <div className="a-grid" style={{ marginTop: 14 }}>
        <div className="panel"><div className="bold mb-8">{t('admin.c.jobsByType')}</div>
          <table><thead><tr><th>{t('opp.type')}</th>{traction.weeks.slice(-4).map((w) => <th key={w}>{w}</th>)}</tr></thead>
            <tbody>{Object.entries(traction.jobsPosted).map(([k, v]) => <tr key={k}><td>{t(`jobType.${k}`)}</td>{v.slice(-4).map((x, i) => <td key={i}>{x}</td>)}</tr>)}</tbody></table></div>
        <div className="panel"><div className="bold mb-8">{t('admin.c.engagement')}</div>
          <table><thead><tr><th />{traction.weeks.slice(-4).map((w) => <th key={w}>{w}</th>)}</tr></thead>
            <tbody>{[...Object.entries(traction.content), ...Object.entries(traction.social)].map(([k, v]) => <tr key={k}><td>{t(`admin.c.k.${k}`)}</td>{v.slice(-4).map((x, i) => <td key={i}>{num(x)}</td>)}</tr>)}</tbody></table></div>
      </div>
      <div className="panel" style={{ marginTop: 14 }}><div className="bold mb-8">{t('admin.c.byUni')}</div>
        <table><thead><tr><th>{t('profile.university')}</th><th>{t('admin.c.signupsCol')}</th><th>{t('admin.c.activeCol')}</th></tr></thead>
          <tbody>{traction.byUniversity.map((u) => <tr key={u.university}><td>{u.university}</td><td>{num(u.signups)}</td><td>{num(u.active)}</td></tr>)}</tbody></table></div>
      <div className="panel" style={{ marginTop: 14 }}><div className="bold">{t('admin.c.events')}</div><div className="xs muted mb-8">{t('admin.c.eventsNote')}</div>
        <table><thead><tr><th>{t('admin.c.event')}</th><th>{t('admin.c.time')}</th><th>{t('admin.c.userType')}</th><th>{t('profile.university')}</th></tr></thead>
          <tbody>{s.analytics.slice(0, 12).map((e, i) => <tr key={i}><td><code>{e.event}</code></td><td>{new Date(e.at).toLocaleString()}</td><td>{t(`who.${e.userType}`)}</td><td>{e.university ?? '—'}</td></tr>)}
            {!s.analytics.length ? <tr><td colSpan={4} className="muted">{t('admin.c.noEvents')}</td></tr> : null}</tbody></table></div>
    </>
  );
}

/* 2 · Company requests: certificate, work email, phone; approve / reject with reason; notes for the call */
function Companies() {
  const { t, date } = useT();
  const s = useStore((st) => st);
  const [reject, setReject] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [cert, setCert] = useState<string | null>(null);
  const list = s.companies.filter((c) => c.status === 'pending' || c.status === 'rejected');
  const email = (id: string) => (id === 'co_northstar' ? s.recruiterFlow.workEmail ?? 'noor@northstar.om' : id === 'co_alnoor' ? 'alnoor.trading@gmail.com' : 'owner@muscatcloud.om');
  return (
    <>
      <div className="a-head"><div><h1 className="title-lg">{t('admin.nav.companies')}</h1><div className="small muted">{t('admin.compSub', { h: RULES.companyReviewHours })}</div></div></div>
      <table>
        <thead><tr><th>{t('rc.companyName')}</th><th>{t('rc.crNumber')}</th><th>{t('rc.certificate')}</th><th>{t('rc.workEmail')}</th><th>{t('admin.phone')}</th><th>{t('admin.notes')}</th><th>{t('admin.status')}</th><th /></tr></thead>
        <tbody>{list.map((c) => {
          const e = email(c.id); const free = FREE_EMAIL_DOMAINS.includes(e.split('@')[1]);
          return (
            <tr key={c.id}>
              <td><b>{c.name}</b><div className="xs muted">{c.industry} · {c.city}</div></td>
              <td dir="ltr">{c.crNumber}</td>
              <td><button type="button" className="link small" onClick={() => setCert(c.name)}>CR-certificate.pdf</button></td>
              <td dir="ltr">{e}{free ? <div><span className="tag amber">{t('admin.freeFlag')}</span></div> : null}</td>
              <td dir="ltr">+968 9•••• {(c.crNumber ?? '0000').slice(-3)}</td>
              <td><textarea aria-label={t('admin.notes')} style={{ width: 160, minHeight: 50, border: '1px solid var(--line-2)', borderRadius: 8, padding: 6 }} value={s.admin.notes[c.id] ?? ''} onChange={(ev) => update((d) => { d.admin.notes[c.id] = ev.target.value; })} placeholder={t('admin.notesPh')} /></td>
              <td>{c.status === 'rejected' ? <span className="tag red">{t('admin.rejected')}</span> : <span className="tag amber">{t('admin.pending')}</span>}{c.rejectionReason ? <div className="xs muted">{c.rejectionReason}</div> : null}</td>
              <td><div className="row-sm"><Button size="sm" variant="green" onClick={() => { decideCompany(c.id, true); toast('admin.approvedToast'); }}>{t('admin.approve')}</Button><Button size="sm" variant="danger" onClick={() => { setReject(c.id); setReason(''); }}>{t('admin.reject')}</Button></div></td>
            </tr>
          );
        })}
          {!list.length ? <tr><td colSpan={8} className="muted">{t('admin.noRequests')}</td></tr> : null}</tbody>
      </table>
      <p className="xs muted">{t('admin.certNote')}</p>
      {reject ? (
        <div className="overlay" style={{ position: 'fixed', display: 'grid', placeItems: 'center' }}>
          <div className="panel" style={{ width: 420, background: '#fff' }}><div className="stack">
            <h2 className="title">{t('admin.rejectTitle')}</h2>
            <TextField label={t('admin.reasonReq')} value={reason} onChange={setReason} multiline rows={3} />
            <div className="row"><Button variant="secondary" block onClick={() => setReject(null)}>{t('act.cancel')}</Button><Button variant="danger-fill" block disabled={!reason.trim()} onClick={() => { decideCompany(reject, false, reason); setReject(null); }}>{t('admin.reject')}</Button></div>
          </div></div>
        </div>
      ) : null}
      {cert ? (
        <div className="overlay" style={{ position: 'fixed', display: 'grid', placeItems: 'center' }} onClick={() => setCert(null)}>
          <div className="panel" style={{ width: 460, background: '#fff' }}><div className="bold">{cert} · CR-certificate.pdf</div><div className="media r4x5" style={{ marginTop: 10, borderRadius: 10 }}><div className="xbox" /><span className="ph">{t('admin.privateFile')}</span></div><div className="xs muted mt-8">{t('admin.expiringLink', { d: date(new Date(Date.now() + 36e5).toISOString(), { hour: '2-digit', minute: '2-digit' }) })}</div></div>
        </div>
      ) : null}
    </>
  );
}

/* 3 · Reports queue: dismiss, remove content, warn, suspend 7 days, ban — every action logged */
function Reports() {
  const { t, ago } = useT();
  const s = useStore((st) => st);
  const [f, setF] = useState<'open' | 'closed'>('open');
  const [act, setAct] = useState<{ id: string; action: Exclude<Report['status'], 'open'> } | null>(null);
  const [reason, setReason] = useState('');
  const list = s.reports.filter((r) => (f === 'open' ? r.status === 'open' : r.status !== 'open'));
  return (
    <>
      <div className="a-head"><div><h1 className="title-lg">{t('admin.nav.reports')}</h1><div className="small muted">{t('admin.repSub', { n: RULES.autoHideReporters })}</div></div>
        <Seg value={f} onChange={setF} options={[{ value: 'open', label: t('admin.open') }, { value: 'closed', label: t('admin.closed') }]} /></div>
      <table>
        <thead><tr><th>{t('admin.item')}</th><th>{t('admin.content')}</th><th>{t('admin.reason')}</th><th>{t('admin.reporters')}</th><th>{t('admin.when')}</th><th>{f === 'open' ? t('admin.actions') : t('admin.outcome')}</th></tr></thead>
        <tbody>{list.map((r) => {
          const hidden = r.reporters >= RULES.autoHideReporters || (r.target === 'job' && r.reason === 'scam');
          return (
            <tr key={r.id}>
              <td><span className="tag">{t(`report.what.${r.target}`)}</span>{hidden ? <div><span className="tag red">{t('admin.autoHidden')}</span></div> : null}</td>
              <td style={{ maxWidth: 280 }} dir="auto">{r.preview}{r.note ? <div className="xs muted">“{r.note}”</div> : null}</td>
              <td>{t(`report.reasons.${r.reason}`)}</td><td><b>{r.reporters}</b></td><td>{ago(r.createdAt)}</td>
              <td>{f === 'open' ? <div className="row-sm wrap">{(['dismissed', 'removed', 'warned', 'suspended', 'banned'] as const).map((a) => <Button key={a} size="sm" variant={a === 'banned' ? 'danger-fill' : a === 'dismissed' ? 'secondary' : 'danger'} onClick={() => { setAct({ id: r.id, action: a }); setReason(''); }}>{t(`admin.a.${a}`)}</Button>)}</div>
                : <span className="tag">{t(`admin.a.${r.status}`)}</span>}</td>
            </tr>
          );
        })}
          {!list.length ? <tr><td colSpan={6} className="muted">{t('admin.noReports')}</td></tr> : null}</tbody>
      </table>
      {act ? (
        <div className="overlay" style={{ position: 'fixed', display: 'grid', placeItems: 'center' }}>
          <div className="panel" style={{ width: 420, background: '#fff' }}><div className="stack">
            <h2 className="title">{t(`admin.a.${act.action}`)}</h2>
            <TextField label={t('admin.reasonReq')} value={reason} onChange={setReason} multiline rows={3} />
            <div className="xs muted">{t('admin.logged')}</div>
            <div className="row"><Button variant="secondary" block onClick={() => setAct(null)}>{t('act.cancel')}</Button><Button block disabled={!reason.trim()} onClick={() => { adminAct(act.id, act.action, reason); setAct(null); toast('toast.settingSaved'); }}>{t('act.confirm')}</Button></div>
          </div></div>
        </div>
      ) : null}
    </>
  );
}

/* 4 · Users: search by name, username, phone; view; suspend, ban, reset verification, change name */
function UsersPage() {
  const { t } = useT();
  const s = useStore((st) => st);
  const [q, setQ] = useState('');
  const [rename, setRename] = useState<{ id: string; first: string; last: string } | null>(null);
  const phone = (i: number) => `+968 9${String(1000000 + i * 7919).slice(-7)}`;
  const list = useMemo(() => s.users.map((u, i) => ({ u, p: phone(i) })).filter(({ u, p }) => matches(q, u.firstName, u.lastName, u.nameAlt, u.username, p.replace(/\s/g, ''), p)), [s.users, q]);
  return (
    <>
      <div className="a-head"><h1 className="title-lg">{t('admin.nav.users')}</h1><div style={{ width: 320 }}><TextField value={q} onChange={setQ} placeholder={t('admin.searchUsers')} /></div></div>
      <table>
        <thead><tr><th>{t('admin.name')}</th><th>{t('admin.username')}</th><th>{t('admin.phone')}</th><th>{t('admin.type')}</th><th>{t('admin.verification')}</th><th>{t('admin.actions')}</th></tr></thead>
        <tbody>{list.map(({ u, p }) => (
          <tr key={u.id}>
            <td><b>{fullName(u)}</b><div className="xs muted" dir="auto">{u.nameAlt}</div></td><td dir="ltr">@{u.username}</td><td dir="ltr">{p}</td><td>{t(`who.${u.whoYouAre}`)}</td>
            <td>{u.verifiedStudent ? <span className="tag teal">{t('badge.l2')}</span> : <span className="tag">{t('badge.l1')}</span>}</td>
            <td><div className="row-sm wrap">
              <a className="btn secondary sm" href={`#/u/${u.username}`} target="_blank" rel="noreferrer">{t('admin.view')}</a>
              <Button size="sm" variant="danger" onClick={() => { adminLog('suspend_7d', `@${u.username}`, 'support'); toast('toast.settingSaved'); }}>{t('admin.a.suspended')}</Button>
              <Button size="sm" variant="danger-fill" onClick={() => { adminLog('ban', `@${u.username}`, 'support'); toast('toast.settingSaved'); }}>{t('admin.a.banned')}</Button>
              {u.verifiedStudent ? <Button size="sm" variant="secondary" onClick={() => { update((d) => { d.users.find((x) => x.id === u.id)!.verifiedStudent = false; }); adminLog('reset_verification', `@${u.username}`); }}>{t('admin.resetVerification')}</Button> : null}
              <Button size="sm" variant="secondary" onClick={() => setRename({ id: u.id, first: u.firstName, last: u.lastName })}>{t('admin.changeName')}</Button>
            </div></td>
          </tr>
        ))}</tbody>
      </table>
      <p className="xs muted">{t('admin.banNote')}</p>
      {rename ? (
        <div className="overlay" style={{ position: 'fixed', display: 'grid', placeItems: 'center' }}>
          <div className="panel" style={{ width: 420, background: '#fff' }}><div className="stack">
            <h2 className="title">{t('admin.changeName')}</h2>
            <TextField label={t('onb.first')} value={rename.first} onChange={(v) => setRename({ ...rename, first: v })} />
            <TextField label={t('onb.last')} value={rename.last} onChange={(v) => setRename({ ...rename, last: v })} />
            <div className="row"><Button variant="secondary" block onClick={() => setRename(null)}>{t('act.cancel')}</Button><Button block onClick={() => { update((d) => { const x = d.users.find((y) => y.id === rename.id)!; x.firstName = rename.first; x.lastName = rename.last; }); adminLog('change_name', rename.id, 'support request'); setRename(null); }}>{t('act.save')}</Button></div>
          </div></div>
        </div>
      ) : null}
    </>
  );
}

/* 5 · Settings: university domains, skill list, banned words, match weights, feature switches */
function SettingsPage() {
  const { t } = useT();
  const st = useStore((s) => s.settings);
  const [dom, setDom] = useState({ domain: '', university: '' });
  const [word, setWord] = useState('');
  const [w, setW] = useState(st.weights);
  const total = Object.values(w).reduce((a, b) => a + Number(b || 0), 0);
  return (
    <>
      <div className="a-head"><h1 className="title-lg">{t('admin.nav.settings')}</h1></div>
      <div className="a-grid" style={{ alignItems: 'start' }}>
        <div className="panel stack"><div className="bold">{t('admin.s.domains')}</div>
          <table><tbody>{st.universityDomains.map((d) => <tr key={d.domain}><td dir="ltr">@{d.domain}</td><td>{d.university}</td><td><button type="button" className="link small red" onClick={() => { update((x) => { x.settings.universityDomains = x.settings.universityDomains.filter((y) => y.domain !== d.domain); }); adminLog('remove_domain', d.domain); }}>{t('act.remove')}</button></td></tr>)}</tbody></table>
          <TextField value={dom.domain} onChange={(v) => setDom({ ...dom, domain: v })} placeholder="example.edu.om" dir="ltr" />
          <TextField value={dom.university} onChange={(v) => setDom({ ...dom, university: v })} placeholder={t('profile.university')} />
          <Button size="sm" disabled={!dom.domain || !dom.university} onClick={() => { update((x) => { x.settings.universityDomains.push(dom); }); adminLog('add_domain', dom.domain); setDom({ domain: '', university: '' }); }}>{t('act.add')}</Button>
        </div>
        <div className="panel stack"><div className="bold">{t('admin.s.skills')}</div>
          <div className="small muted">{t('admin.s.skillsN', { n: st.skills.length })}</div>
          {st.suggestedSkills.map((sk) => (
            <div key={sk.id} className="between"><span>{sk.name} <span className="xs muted">· <bdi>@{sk.by}</bdi></span></span>
              <span className="row-sm"><Button size="sm" variant="green" onClick={() => { update((x) => { x.settings.skills.push({ id: sk.name.toLowerCase().replace(/\s+/g, '_'), name: sk.name, nameAr: sk.name }); x.settings.suggestedSkills = x.settings.suggestedSkills.filter((y) => y.id !== sk.id); }); adminLog('approve_skill', sk.name); }}>{t('admin.approve')}</Button>
                <Button size="sm" variant="secondary" onClick={() => { update((x) => { x.settings.suggestedSkills = x.settings.suggestedSkills.filter((y) => y.id !== sk.id); }); adminLog('reject_skill', sk.name); }}>{t('admin.reject')}</Button></span></div>
          ))}
          {!st.suggestedSkills.length ? <div className="small muted">{t('admin.s.noSuggestions')}</div> : null}
        </div>
        <div className="panel stack"><div className="bold">{t('admin.s.banned')}</div>
          <div className="row-sm wrap">{st.bannedWords.map((b) => <span key={b} className="tag">{b} <button type="button" aria-label={t('act.remove')} onClick={() => update((x) => { x.settings.bannedWords = x.settings.bannedWords.filter((y) => y !== b); })}>×</button></span>)}</div>
          <div className="row"><div className="grow"><TextField value={word} onChange={setWord} placeholder={t('admin.s.bannedPh')} /></div><Button size="sm" disabled={!word.trim()} onClick={() => { update((x) => { x.settings.bannedWords.push(word.trim()); }); adminLog('add_banned_word', word.trim()); setWord(''); }}>{t('act.add')}</Button></div>
        </div>
        <div className="panel stack"><div className="bold">{t('admin.s.weights')}</div><div className="xs muted">{t('admin.s.weightsNote')}</div>
          {(Object.keys(w) as (keyof typeof w)[]).map((k) => <div key={k} className="between"><span>{t(`admin.s.w.${k}`)}</span><input type="number" aria-label={t(`admin.s.w.${k}`)} value={w[k]} onChange={(e) => setW({ ...w, [k]: Number(e.target.value) })} style={{ width: 80, border: '1px solid var(--line-2)', borderRadius: 8, padding: 6 }} /></div>)}
          <div className={total === 100 ? 'small green' : 'small red'}>{t('admin.s.total', { n: total })}</div>
          <Button size="sm" disabled={total !== 100} onClick={() => { update((x) => { x.settings.weights = w; }); adminLog('update_weights', JSON.stringify(w)); toast('toast.settingSaved'); }}>{t('act.save')}</Button>
        </div>
        <div className="panel stack"><div className="bold">{t('admin.s.features')}</div>
          {(Object.keys(st.features) as (keyof typeof st.features)[]).map((k) => <div key={k} className="between"><span>{t(`admin.s.f.${k}`)}</span><Switch checked={st.features[k]} label={t(`admin.s.f.${k}`)} onChange={(v) => { update((x) => { x.settings.features[k] = v; }); adminLog('feature_switch', `${k}=${v}`); }} /></div>)}
        </div>
      </div>
    </>
  );
}

/* 6 · Content tools: pin an announcement in the feed, feature an event or course */
function Content() {
  const { t } = useT();
  const s = useStore((st) => st);
  const [text, setText] = useState(s.settings.announcement?.text ?? '');
  return (
    <>
      <div className="a-head"><h1 className="title-lg">{t('admin.nav.content')}</h1></div>
      <div className="a-grid" style={{ alignItems: 'start' }}>
        <div className="panel stack"><div className="bold">{t('admin.ct.announce')}</div>
          <TextField value={text} onChange={setText} multiline rows={3} max={280} />
          <div className="between"><span>{t('admin.ct.active')}</span><Switch checked={!!s.settings.announcement?.active} label={t('admin.ct.active')} onChange={(v) => update((d) => { d.settings.announcement = { text, active: v }; })} /></div>
          <Button size="sm" onClick={() => { update((d) => { d.settings.announcement = { text, active: true }; }); adminLog('pin_announcement', text.slice(0, 40)); toast('toast.posted'); }}>{t('admin.ct.pin')}</Button>
        </div>
        <div className="panel stack"><div className="bold">{t('admin.ct.feature')}</div>
          {s.events.map((e) => <div key={e.id} className="between"><span>{e.title}</span><Switch checked={!!e.featured} label={e.title} onChange={(v) => update((d) => { d.events.find((x) => x.id === e.id)!.featured = v; })} /></div>)}
          {s.courses.map((c) => <div key={c.id} className="between"><span>{c.title}</span><Switch checked={!!c.featured} label={c.title} onChange={(v) => update((d) => { d.courses.find((x) => x.id === c.id)!.featured = v; })} /></div>)}
        </div>
      </div>
    </>
  );
}

function Audit() {
  const { t } = useT();
  const audit = useStore((s) => s.audit);
  return (
    <>
      <div className="a-head"><div><h1 className="title-lg">{t('admin.nav.audit')}</h1><div className="small muted">{t('admin.auditSub')}</div></div></div>
      <table><thead><tr><th>{t('admin.when')}</th><th>{t('admin.adminCol')}</th><th>{t('admin.action')}</th><th>{t('admin.target')}</th><th>{t('admin.reason')}</th></tr></thead>
        <tbody>{audit.map((a) => <tr key={a.id}><td>{new Date(a.at).toLocaleString()}</td><td>{a.admin}</td><td><code>{a.action}</code></td><td>{a.target}</td><td>{a.reason}</td></tr>)}
          {!audit.length ? <tr><td colSpan={5} className="muted">{t('admin.noAudit')}</td></tr> : null}</tbody></table>
    </>
  );
}

export const _icons = { ShieldCheck };
