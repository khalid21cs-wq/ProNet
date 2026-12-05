import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Briefcase, Check, Clock, FileUp, Info, Lock, Network as NetIcon, ShieldCheck, Upload, Building2, KeyRound, UserCheck, Mail, Eye, AlertTriangle, FileText } from 'lucide-react';
import { useT } from '@/i18n';
import { toast, update, useStore } from '@/store/store';
import { companyById, isRecruiterPersona, me, myCompany } from '@/lib/selectors';
import { FREE_EMAIL_DOMAINS, RULES, emailDomain, isEmail } from '@/lib/rules';
import { decideCompany, setPersona, setRecruiterFlow, submitCompanyRequest } from '@/store/actions';
import type { TeamRole } from '@/types';
import { CompanyLogo, FlowerMark } from '@/components/Avatar';
import { Header, Screen } from '@/components/Layout';
import { Button, Chip, Chips, Notice, OtpInput, Seg, StepBars, TextField, useCountdown } from '@/components/ui';
import { DEMO } from '../onboarding/Onboarding';
import { CompanyPageBody } from '../workspace/Workspace';

/* ---------------- RC-01 · How are you joining? ---------------- */
export function RecruiterStart() {
  const { t } = useT();
  const nav = useNavigate();
  const [path, setPath] = useState<'open' | 'join'>('open');
  return (
    <Screen header={<Header back title={t('rc.setup')} fallback="/settings" />} footer={<Button block onClick={() => nav(path === 'open' ? '/recruiter/company' : '/recruiter/join')}>{t('act.continue')}</Button>}>
      <div className="pad stack-lg">
        <div className="stack-sm"><h1 className="title-xl">{t('rc.howJoining')}</h1><p className="lead" style={{ margin: 0 }}>{t('rc.howBody')}</p></div>
        <div role="radiogroup" className="stack">
          {(['open', 'join'] as const).map((p) => (
            <button key={p} type="button" role="radio" aria-checked={path === p} className={`choice-card ${path === p ? 'on' : ''}`} onClick={() => setPath(p)}>
              <span style={{ position: 'absolute', top: 16, insetInlineEnd: 16 }} className={`radio-dot ${path === p ? 'on' : ''}`} />
              <span style={{ width: 52, height: 52, borderRadius: '50%', background: '#fff', display: 'grid', placeItems: 'center', boxShadow: 'var(--shadow)' }}>{p === 'open' ? <Briefcase className="teal" /> : <NetIcon className="teal" />}</span>
              <span className="subtitle">{t(`rc.${p}Title`)}</span><span className="muted">{t(`rc.${p}Body`)}</span><span className="small teal bold">{t(`rc.${p}Needs`)}</span>
            </button>
          ))}
        </div>
        <Notice tone="grey" icon={<ShieldCheck size={18} />}>{t('rc.separate')}</Notice>
      </div>
    </Screen>
  );
}

/* ---------------- RC-02 (v1) · Company details + CR certificate (manual check, no registry lookup) ---------------- */
export function RecruiterCompany() {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const flow = s.recruiterFlow;
  const [name, setName] = useState(flow.companyName ?? '');
  const [cr, setCr] = useState(flow.cr ?? '');
  const [cert, setCert] = useState(flow.certName ?? '');
  const [certMb, setCertMb] = useState(1.2);
  const [params] = useSearchParams();
  // RC-02B: a photo that's too small/blurry to read. The real check runs on upload (image size + readability);
  // the prototype can show it with ?unreadable=1 or the "unreadable photo" demo button.
  const [unreadable, setUnreadable] = useState<string | null>(params.get('unreadable') ? 'IMG_2041.jpg' : null);
  const [err, setErr] = useState<string | null>(null);
  const crValid = /^\d{6,8}$/.test(cr);
  const existing = s.companies.find((c) => c.crNumber === cr && c.id !== 'co_northstar');
  const pick = (f?: File) => {
    if (!f) return;
    if (f.size > RULES.crCertMb * 1024 * 1024) { toast('rc.certTooBig', undefined, 'error'); return; }
    if (/^image\//.test(f.type) && f.size < 60 * 1024) { setUnreadable(f.name); return; } // too small to read
    setCert(f.name); setCertMb(Math.max(0.1, Math.round((f.size / 1048576) * 10) / 10));
  };
  const next = () => {
    if (existing) { setErr('duplicate'); return; }
    setRecruiterFlow({ companyName: name.trim(), cr, certName: cert });
    nav('/recruiter/email');
  };
  if (unreadable) return (
    <Screen header={<Header back title={t('rc.verifyCompany')} onBack={() => setUnreadable(null)} />} footer={<>
      <Button block onClick={() => { setUnreadable(null); setCert(''); }}>{t('rc.uploadAgain')}</Button>
      <Button variant="secondary" block onClick={() => toast('rc.supportSoon')}>{t('rc.contactSupport')}</Button>
    </>}>
      <div className="pad stack-lg">
        <StepBars total={4} current={1} label={t('rc.step', { n: 1 })} />
        <h1 className="title-xl">{t('rc.unreadableTitle')}</h1>
        <div className="file-card bad"><FileText className="red" /><div className="grow"><div className="bold" dir="ltr" style={{ textAlign: 'start' }}>{unreadable}</div><div className="small red">{t('rc.blurry')}</div></div></div>
        <div className="card soft stack-sm">
          <div className="bold">{t('rc.tipsTitle')}</div>
          <div className="small">• {t('rc.tip1')}</div><div className="small">• {t('rc.tip2')}</div><div className="small">• {t('rc.tip3')}</div>
        </div>
      </div>
    </Screen>
  );
  return (
    <Screen header={<Header back title={t('rc.verifyCompany')} />} footer={<Button block disabled={!name.trim() || !crValid || !cert} onClick={next}>{t('act.continue')}</Button>}>
      <div className="pad stack-lg">
        <StepBars total={4} current={1} label={t('rc.step', { n: 1 })} />
        <div className="stack-sm"><div className="overline teal">{t('rc.manualCheck')}</div><h1 className="title-xl">{t('rc.yourCompany')}</h1><p className="lead" style={{ margin: 0 }}>{t('rc.companyBody')}</p></div>
        <TextField label={t('rc.companyName')} value={name} onChange={setName} hint={t('rc.nameHint')} />
        <TextField label={t('rc.crNumber')} value={cr} onChange={(v) => { setCr(v.replace(/\D/g, '').slice(0, 8)); setErr(null); }} inputMode="numeric" dir="ltr"
          error={err === 'duplicate' ? t('rc.duplicate') : cr.length >= 4 && !crValid ? t('rc.crInvalid') : null} />
        {err === 'duplicate' ? (
          <div className="card red stack-sm">
            <div className="bold">{t('rc.whatToDo')}</div>
            <div className="small">• {t('rc.dup1')}</div><div className="small">• {t('rc.dup2')}</div>
            <Button variant="danger" size="md" onClick={() => nav('/recruiter/join')}>{t('rc.joinTitle')}</Button>
          </div>
        ) : null}
        <div className="field">
          <span className="label">{t('rc.certificate')}</span>
          {cert ? (
            <div className="file-card ok">
              <FileText className="green" />
              <div className="grow"><div className="bold" dir="ltr" style={{ textAlign: 'start' }}>{cert}</div>
                <div className="small green">{t('rc.uploaded')} ✓ · {t('units.mb', { n: certMb })} · <label className="link" style={{ cursor: 'pointer' }}>{t('rc.replace')}<input type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} /></label></div></div>
            </div>
          ) : (
            <label className="card" style={{ borderStyle: 'dashed', display: 'flex', gap: 12, alignItems: 'center', cursor: 'pointer' }}>
              <FileUp className="teal" />
              <div className="grow"><div className="bold">{t('rc.uploadCert')}</div><div className="xs muted">{t('rc.certRules', { mb: RULES.crCertMb })}</div></div>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
          )}
          {!cert ? <div className="row-sm wrap mt-8">
            <Button size="sm" variant="secondary" onClick={() => { setCert('CR_certificate.pdf'); setCertMb(1.2); }}>{t('rc.demoFile')}</Button>
            <Button size="sm" variant="ghost" onClick={() => setUnreadable('IMG_2041.jpg')}>{t('rc.demoBlurry')}</Button>
          </div> : null}
        </div>
        <Notice tone="grey" icon={<Lock size={18} />}>{t('rc.certPrivate')}</Notice>
      </div>
    </Screen>
  );
}

/* ---------------- Step 2 · Work email (6-digit code; free domains allowed but flagged) ---------------- */
export function RecruiterEmail() {
  const { t } = useT();
  const nav = useNavigate();
  const flow = useStore((s) => s.recruiterFlow);
  const [email, setEmail] = useState(flow.workEmail ?? '');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [err, setErr] = useState(false);
  const free = FREE_EMAIL_DOMAINS.includes(emailDomain(email));
  const siteDomain = useStore((s) => companyById(s, 'co_northstar')?.workEmailDomain ?? 'northstar.om');
  const { left, label } = useCountdown(RULES.otp.resendSeconds, sent ? 1 : 0);
  const verify = (c: string) => {
    if (c !== DEMO.code) { setErr(true); return; }
    setRecruiterFlow({ workEmail: email, emailVerified: true, freeEmail: free });
    nav('/recruiter/build');
  };
  return (
    <Screen header={<Header back title={t('rc.verifyCompany')} />} footer={sent ? <Button block disabled={code.length < 6} onClick={() => verify(code)}>{t('onb.verify')}</Button> : <Button block disabled={!isEmail(email)} onClick={() => { setSent(true); toast('toast.codeSent'); }}>{t('onb.sendCode')}</Button>}>
      <div className="pad stack-lg">
        <StepBars total={4} current={2} label={t('rc.step', { n: 2 })} />
        <div className="stack-sm"><h1 className="title-xl">{t('rc.workEmailTitle')}</h1><p className="lead" style={{ margin: 0 }}>{t('rc.workEmailBody')}</p></div>
        <TextField label={t('rc.workEmail')} value={email} onChange={(v) => { setEmail(v); setSent(false); }} inputMode="email" dir="ltr" placeholder="noor@northstar.om"
          ok={isEmail(email) && !free && siteDomain && emailDomain(email) === siteDomain ? t('rc.domainMatch', { d: siteDomain }) : null} />
        {free ? <Notice tone="amber" icon={<Info size={18} />}>{t('rc.freeEmail')}</Notice> : null}
        {sent ? (
          <div className="stack">
            <div className="small muted">{t('uni.sent')} <span dir="ltr">{email}</span></div>
            <OtpInput label={t('onb.codeLabel')} value={code} error={err} onChange={(v) => { setCode(v); setErr(false); }} onComplete={verify} />
            {err ? <div className="hint error">{t('onb.codeWrong')}</div> : null}
            <div className="row-sm muted small"><Clock size={16} />{left > 0 ? t('onb.resendIn', { t: label }) : <button type="button" className="link" onClick={() => toast('toast.codeSent')}>{t('onb.resend')}</button>}</div>
            <p className="xs faint center" style={{ margin: 0 }}>{t('onb.demoCode', { code: DEMO.code })}</p>
          </div>
        ) : null}
      </div>
    </Screen>
  );
}

/* ---------------- RC-05 · Build page in Draft mode ---------------- */
export function RecruiterBuild() {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const flow = s.recruiterFlow;
  const c = companyById(s, 'co_northstar')!;
  const [f, setF] = useState({ website: c.website ?? '', industry: c.industry, size: c.size, tagline: c.tagline, about: c.about });
  const [logo, setLogo] = useState(true);
  const set = (k: keyof typeof f, v: string) => setF({ ...f, [k]: v });
  const valid = f.tagline.length <= RULES.headlineMax && f.tagline.trim() && f.industry;
  const save = () => update((d) => { Object.assign(d.companies.find((x) => x.id === 'co_northstar')!, { ...f, name: flow.companyName || c.name }); });
  return (
    <div className="screen">
      <Header back title={t('rc.buildTitle')} />
      <div className="draft-banner"><Lock size={18} />{t('rc.draftBanner')}</div>
      <main className="body">
        <div className="pad stack-lg">
          <StepBars total={4} current={3} label={t('rc.step', { n: 3 })} />
          <button type="button" className="card row" style={{ borderStyle: 'dashed' }} onClick={() => setLogo(true)}>
            {logo ? <CompanyLogo company={{ ...c, name: flow.companyName || c.name }} size={72} badge={false} /> : <span style={{ width: 72, height: 72, borderRadius: '50%', border: '2px dashed var(--line-2)', display: 'grid', placeItems: 'center' }}><Upload /></span>}
            <div className="grow" style={{ textAlign: 'start' }}><div className="bold">{t('rc.firstImpression')}</div><div className="small muted">{t('rc.uploadLogo')}</div></div>
          </button>
          <TextField label={t('rc.displayName')} value={flow.companyName || c.name} locked lockedHint={t('rc.nameLocked')} />
          <TextField label={t('rc.website')} value={f.website} onChange={(v) => set('website', v)} dir="ltr" />
          <div className="row" style={{ alignItems: 'flex-start' }}>
            <div className="grow field"><label>{t('rc.industry')}</label><div className="input"><select value={f.industry} onChange={(e) => set('industry', e.target.value)}>{['Technology', 'Telecom', 'Banking', 'Energy', 'Trading', 'Education', 'Healthcare', 'Government'].map((x) => <option key={x}>{x}</option>)}</select></div></div>
            <div className="grow field"><label>{t('rc.size')}</label><div className="input"><select value={f.size} onChange={(e) => set('size', e.target.value)}>{['1–10', '11–50', '51–200', '201–500', '501–1,000', '1,000+'].map((x) => <option key={x}>{x}</option>)}</select></div></div>
          </div>
          <TextField label={t('rc.tagline')} value={f.tagline} onChange={(v) => set('tagline', v)} max={RULES.headlineMax} />
          <TextField label={t('rc.about')} value={f.about} onChange={(v) => set('about', v)} multiline rows={4} max={RULES.aboutMax} />
          <div className="card soft stack-sm">
            <div className="bold">{t('rc.draftJobs')}</div>
            <div className="small muted">{t('rc.draftJobsBody', { n: s.jobs.filter((j) => j.companyId === 'co_northstar').length })}</div>
            <button type="button" className="link small" style={{ justifySelf: 'start' }} onClick={() => { save(); nav('/recruiter/preview'); }}><Eye size={16} style={{ verticalAlign: -3 }} /> {t('rc.previewDraft')}</button>
          </div>
        </div>
      </main>
      <div className="footer">
        <Button block disabled={!valid} onClick={() => { save(); submitCompanyRequest(f); nav('/recruiter/status', { replace: true }); }}>{t('rc.submitReview')}</Button>
        <div className="row">
          <Button variant="outline" block onClick={() => { save(); setPersona('recruiter_pending'); nav('/compose?tab=job'); }}>{t('rc.draftFirstJob')}</Button>
          <Button variant="ghost" onClick={() => { save(); toast('toast.draftSaved'); }}>{t('act.saveDraft')}</Button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- RC-05B · Draft page preview ---------------- */
export function RecruiterPreview() {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const pending = isRecruiterPersona(s) && myCompany(s)?.status === 'pending';
  return (
    <div className="screen">
      <main className="body"><CompanyPageBody companyId="co_northstar" preview /></main>
      <div className="footer" style={{ background: 'var(--amber-50)' }}>
        <div className="small bold" style={{ color: 'var(--amber)' }}>👁 {t('rc.previewNote')}</div>
        <div className="row"><Button variant="secondary" block onClick={() => nav(-1)}>{t('rc.backEditing')}</Button>
          {!pending ? <Button block onClick={() => { { const c0 = companyById(s, 'co_northstar')!; submitCompanyRequest({ tagline: c0.tagline, website: c0.website ?? '', industry: c0.industry, size: c0.size, about: c0.about }); } nav('/recruiter/status', { replace: true }); }}>{t('rc.submit')}</Button> : null}</div>
      </div>
    </div>
  );
}

/* ---------------- RC-06 · Waiting for review (+ rejected state) ---------------- */
export function RecruiterStatus() {
  const { t, ago, date } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const c = companyById(s, 'co_northstar')!;
  const flow = s.recruiterFlow;
  if (c.status === 'approved' && isRecruiterPersona(s)) return <RecruiterApproved />;
  if (c.status === 'rejected') {
    return (
      <Screen header={<Header back title={t('rc.companyPage')} fallback="/settings" />} footer={<>
        <Button block onClick={() => nav('/recruiter/company')}>{t('rc.uploadNewCert')}</Button>
        <Button variant="secondary" block onClick={() => toast('rc.supportSoon')}>{t('rc.contactSupport')}</Button>
      </>}>
        <div className="pad stack-lg">
          <div className="state" style={{ padding: '24px 0 0' }}>
            <span className="ic" style={{ width: 88, height: 88, background: 'var(--red-50)', color: 'var(--red)', fontSize: 40, fontWeight: 800 }}>!</span>
            <h3 className="title-lg" style={{ color: 'var(--ink)' }}>{t('rc.rejectedTitle')}</h3>
          </div>
          {/* Always a specific reason, never just "rejected" */}
          <div className="card red"><div className="small bold red">{t('rc.reason')}</div><div className="mt-8" dir="auto">{c.rejectionReason}</div><div className="xs muted mt-8">{t('rc.reviewedBy', { d: c.decidedAt ? date(c.decidedAt) : date(new Date().toISOString()) })}</div></div>
          <div className="stack-sm">
            <h2 className="subtitle">{t('rc.howFix')}</h2>
            {(['fix1', 'fix2', 'fix3'] as const).map((k, i) => <div key={k} className="row"><span className="num-dot">{i + 1}</span><span>{t(`rc.${k}`, { h: RULES.companyReviewHours })}</span></div>)}
          </div>
          <p className="small muted" style={{ margin: 0 }}>{t('rc.keptDraft')}</p>
        </div>
      </Screen>
    );
  }
  const steps = [
    { done: true, title: t('rc.tl1'), sub: `${c.name} · CR ${flow.cr ?? c.crNumber}` },
    { done: true, title: t('rc.tl2'), sub: flow.freeEmail ? t('rc.tl2Free') : flow.workEmail ?? '' },
    { now: true, title: t('rc.tl3'), sub: t('rc.tl3Sub', { h: RULES.companyReviewHours, t: flow.submittedAt ? ago(flow.submittedAt) : '' }) },
    { title: t('rc.tl4'), sub: t('rc.tl4Sub') },
  ];
  return (
    <Screen header={<Header back title={t('rc.companyPage')} fallback="/settings" />} footer={<>
      <Button variant="outline" block onClick={() => nav('/recruiter/preview')}>{t('rc.previewDraft')}</Button>
      <Button block onClick={() => nav('/compose?tab=job')}>{t('rc.draftFirstJob')}</Button>
      <Button variant="ghost" block onClick={() => nav('/me')}>{t('rc.backProfile')}</Button>
    </>}>
      <div className="pad stack-lg">
        <StepBars total={4} current={4} label={t('rc.step', { n: 4 })} />
        <div className="stack-sm"><div className="overline teal">{t('rc.requestSent')}</div><h1 className="title-xl">{t('rc.almostReady')}</h1><p className="lead" style={{ margin: 0 }}>{t('rc.almostBody')}</p></div>
        <div className="timeline">
          {steps.map((st, i) => (
            <div key={i} className={`tl-step ${st.done ? 'done' : ''} ${st.now ? 'now' : ''}`}>
              <span className="tl-dot">{st.done ? <Check size={16} /> : st.now ? <Clock size={16} /> : null}</span>
              <div><div className="bold">{st.title}</div><div className="small muted">{st.sub}</div></div>
            </div>
          ))}
        </div>
        <div className="card soft stack-sm">
          <div className="small bold">{t('rc.simTitle')}</div>
          <div className="row"><Button size="md" variant="green" block onClick={() => decideCompany('co_northstar', true)}>{t('rc.simApprove')}</Button>
            <Button size="md" variant="danger" block onClick={() => decideCompany('co_northstar', false, t('rc.simReason'))}>{t('rc.simReject')}</Button></div>
          <div className="xs muted">{t('rc.simNote')}</div>
        </div>
      </div>
    </Screen>
  );
}

/* ---------------- RC-08 · Approved (push notification) ---------------- */
function RecruiterApproved() {
  const { t, date, time } = useT();
  const nav = useNavigate();
  const c = useStore((s) => myCompany(s));
  const now = new Date().toISOString();
  return (
    <div className="screen lock-screen" style={{ display: 'grid', alignContent: 'start', justifyItems: 'center', paddingTop: 60, gap: 8 }}>
      <div style={{ color: '#b7c3e6', fontSize: 18 }}>{date(now, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      <div style={{ fontSize: 80, fontWeight: 700, lineHeight: 1 }}>{time(now)}</div>
      <button type="button" className="push-card" style={{ marginTop: 60 }} onClick={() => nav('/workspace', { replace: true })}>
        <div className="row-sm xs muted"><span style={{ background: 'var(--navy)', borderRadius: 8, padding: 3, display: 'inline-grid' }}><FlowerMark size={18} /></span>PRONET · {t('time.now')}</div>
        <div style={{ marginTop: 8 }}>🎉 {t('rc.pushText', { c: c?.name ?? '' })}</div>
      </button>
      <div className="small" style={{ color: '#b7c3e6', marginTop: 12 }}>{t('rc.tapPush')}</div>
    </div>
  );
}

/* ---------------- RC-10 · Join my employer ---------------- */
export function JoinEmployer() {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const companies = s.companies.filter((c) => c.status === 'approved');
  const [method, setMethod] = useState<'email' | 'code' | 'owner'>('email');
  const [companyId, setCompanyId] = useState(companies.some((c) => c.id === 'co_northstar') ? 'co_northstar' : companies[0]?.id ?? '');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [role, setRole] = useState<TeamRole>('recruiter');
  const [done, setDone] = useState<null | 'joined' | 'requested'>(null);
  const co = companyById(s, companyId);
  const domainOk = !!co?.workEmailDomain && emailDomain(email) === co.workEmailDomain;
  const codeOk = s.accessCodes.some((a) => a.code === code.toUpperCase() && !a.used && new Date(a.expiresAt) > new Date()) || code.toUpperCase() === 'NS7K2Q';
  const can = method === 'email' ? domainOk : method === 'code' ? code.length === 6 : true;
  const submit = () => {
    if (method === 'code' && !codeOk) { toast('rc.codeInvalid', undefined, 'error'); return; }
    if (method === 'owner') { setDone('requested'); return; }
    update((d) => { d.accessCodes.forEach((a) => { if (a.code === code.toUpperCase()) a.used = true; }); });
    setPersona('recruiter_verified');
    setDone('joined');
  };
  if (done) {
    return (
      <Screen footer={<Button block onClick={() => nav(done === 'joined' ? '/workspace' : '/home', { replace: true })}>{done === 'joined' ? t('rc.openWorkspace') : t('act.done')}</Button>}>
        <div className="state" style={{ paddingTop: 100 }}>
          <span className="ic" style={{ width: 88, height: 88, background: 'var(--green-50)', color: 'var(--green)' }}>{done === 'joined' ? <UserCheck size={40} /> : <Clock size={40} />}</span>
          <h3 className="title-lg" style={{ color: 'var(--ink)' }}>{done === 'joined' ? t('rc.joinedTitle', { c: co?.name ?? '' }) : t('rc.requestedTitle')}</h3>
          <p style={{ margin: 0 }}>{done === 'joined' ? t('rc.joinedBody', { r: t(`rc.role.${role}`) }) : t('rc.requestedBody', { c: co?.name ?? '' })}</p>
        </div>
      </Screen>
    );
  }
  return (
    <Screen header={<Header back title={t('rc.joinTitle')} />} footer={<Button block disabled={!can} onClick={submit}>{t('rc.verifyEmployment')}</Button>}>
      <div className="pad stack-lg">
        <div className="stack-sm"><div className="overline teal">{t('rc.employeeVerification')}</div><h1 className="title-lg">{t('rc.proveTitle')}</h1><p className="lead" style={{ margin: 0 }}>{t('rc.proveBody')}</p></div>
        <div className="field"><label>{t('rc.company')}</label><div className="input"><Building2 size={18} /><select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>{companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div></div>
        <Seg value={method} onChange={setMethod} options={[{ value: 'email', label: <><Mail size={15} />{t('rc.m.email')}</> }, { value: 'code', label: <><KeyRound size={15} />{t('rc.m.code')}</> }, { value: 'owner', label: <><UserCheck size={15} />{t('rc.m.owner')}</> }]} />
        {method === 'email' ? <TextField label={t('rc.workEmail')} value={email} onChange={setEmail} dir="ltr" inputMode="email" placeholder={`name@${co?.workEmailDomain ?? 'company.om'}`}
          ok={domainOk ? t('rc.domainOk') : null} error={isEmail(email) && !domainOk ? t('rc.domainBad', { d: co?.workEmailDomain ?? '' }) : null} hint={t('rc.emailAuto')} /> : null}
        {method === 'code' ? <TextField label={t('rc.accessCode')} value={code} onChange={(v) => setCode(v.toUpperCase().slice(0, 6))} dir="ltr" hint={t('rc.codeHint', { d: RULES.accessCodeDays })} /> : null}
        {method === 'owner' ? <Notice tone="teal" icon={<Info size={18} />}>{t('rc.ownerBody', { c: co?.name ?? '' })}</Notice> : null}
        <div><div className="label mb-8">{t('rc.roleYouGet')}</div>
          <Chips wrap tight>{(['recruiter', 'marketing'] as TeamRole[]).map((r) => <Chip key={r} on={role === r} onClick={() => setRole(r)}>{t(`rc.role.${r}`)}</Chip>)}</Chips></div>
        <div className="card green"><div className="bold">{t(`rc.role.${role}`)}</div><div className="small">{t(`rc.roleDesc.${role}`)}</div></div>
        <p className="xs muted" style={{ margin: 0 }}>{t('rc.demoCodeHint')}</p>
      </div>
    </Screen>
  );
}

export const _icons = { AlertTriangle, me };
