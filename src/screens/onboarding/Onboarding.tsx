import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronDown, Clock, Info, ShieldCheck, ArrowRight, Globe } from 'lucide-react';
import { useT } from '@/i18n';
import { getState, toast, update, useStore } from '@/store/store';
import { RULES, ageFrom, emailDomain, formatOmaniMobile, isEmail, isOmaniMobile, maskPhone, passwordChecks, usernameProblem } from '@/lib/rules';
import { profileStrength } from '@/lib/selectors';
import { track } from '@/lib/analytics';
import { setLang, setPersona, signIn, verifyUniversity } from '@/store/actions';
import { LIVE, errorCode } from '@/api/live';
import { homeOf, signInLive } from '@/api/session';
import type { AppErrorCode } from '../../../shared/errors';
import type { Goal, WhoYouAre } from '@/types';
import { Avatar, FlowerMark, VerifyBadge } from '@/components/Avatar';
import { Header, Screen } from '@/components/Layout';
import { Button, Checkbox, Checklist, Chip, Chips, Notice, OtpInput, Progress, StepBars, TextField, useCountdown } from '@/components/ui';

/** Demo-only values so the prototype can be clicked through. Remove when the backend exists. */
export const DEMO = { code: '123456', password: 'Pronet2026', takenPhone: '99000000', users: ['khalsa.said', 'noor.kindi'] };

/* ---------------- ON-01 · Splash ---------------- */
export function Splash() {
  const { t } = useT();
  const nav = useNavigate();
  const authed = useStore((s) => s.authed);
  const langChosen = useStore((s) => s.langChosen);
  const toWorkspace = useStore((s) => s.persona === 'recruiter_verified' && s.actingAs === 'company');
  const waiting = useStore((s) => LIVE && !s.sessionChecked);
  const next = () => !waiting && nav(authed ? (toWorkspace ? '/workspace' : '/home') : langChosen ? '/welcome' : '/language', { replace: true });
  useEffect(() => { const id = setTimeout(next, 2000); return () => clearTimeout(id); }); // ≤ 2s, tap to skip
  return (
    <div className="screen splash" onClick={next} role="button" aria-label={t('onb.skipSplash')} tabIndex={0} onKeyDown={next}>
      <div className="splash-anim" style={{ display: 'grid', justifyItems: 'center' }}>
        <FlowerMark size={120} animate />
        <div className="wordmark wm">{t('app.name')}</div>
        <div className="slogan sl">{t('app.slogan')}</div>
      </div>
    </div>
  );
}

/* ---------------- Language (picked at the start — approved spec) ---------------- */
export function LanguagePick() {
  const { t } = useT();
  const nav = useNavigate();
  const lang = useStore((s) => s.lang);
  return (
    <Screen footer={<Button block onClick={() => { setLang(lang); nav('/welcome', { replace: true }); }}>{t('act.continue')}</Button>}>
      <div className="pad stack-lg" style={{ paddingTop: 72 }}>
        <FlowerMark size={56} fg="var(--navy)" bg="#fff" />
        <div className="stack-sm"><h1 className="title-xl">{t('onb.langTitle')}</h1><p className="lead" style={{ margin: 0 }}>{t('onb.langBody')}</p></div>
        <div className="stack-sm" role="radiogroup">
          {(['en', 'ar'] as const).map((l) => (
            <button key={l} type="button" role="radio" aria-checked={lang === l} className={`choice ${lang === l ? 'on' : ''}`} onClick={() => update((d) => { d.lang = l; })}>
              <span className={`radio-dot ${lang === l ? 'on' : ''}`} /><span className="grow bold" lang={l}>{l === 'en' ? 'English' : 'العربية'}</span><Globe size={18} className="muted" />
            </button>
          ))}
        </div>
      </div>
    </Screen>
  );
}

/* ---------------- ON-02 → ON-02E · Pillars carousel ---------------- */
const PILLARS = ['self', 'posting', 'engagement', 'networking', 'development', 'soon'] as const;
const N_SLIDES = PILLARS.length;
export function Carousel() {
  const { t, lang } = useT();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [i, setI] = useState(Math.min(N_SLIDES - 1, Math.max(0, Number(params.get('slide') ?? 1) - 1)));
  const [paused, setPaused] = useState(false);
  const startX = useRef<number | null>(null);
  useEffect(() => { const n = Number(params.get('slide')); if (n) setI(Math.min(N_SLIDES - 1, Math.max(0, n - 1))); }, [params]);
  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setI((x) => (x + 1) % N_SLIDES), 4000);
    return () => clearInterval(id);
  }, [paused]);
  const p = PILLARS[i];
  const swipe = (dx: number) => { const fwd = lang === 'ar' ? dx > 0 : dx < 0; setI((x) => (fwd ? Math.min(N_SLIDES - 1, x + 1) : Math.max(0, x - 1))); };
  return (
    <div className="screen carousel"
      onPointerDown={(e) => { startX.current = e.clientX; setPaused(true); }}
      onPointerUp={(e) => { if (startX.current !== null && Math.abs(e.clientX - startX.current) > 40) swipe(e.clientX - startX.current); startX.current = null; setPaused(false); }}>
      <div className={`photo ${p === 'soon' ? 'soon' : ''}`}>
        <div className="xbox" />
        <span className="ph" style={{ position: 'relative' }}>{p === 'soon' ? t('onb.soon.illo') : t('onb.photo', { n: i + 1 })}</span>
        <span className="counter-pill" dir="ltr">{i + 1} / {N_SLIDES}</span>
        <button type="button" className="counter-pill" style={{ insetInlineEnd: 'auto', insetInlineStart: 16 }} onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}>
          {lang === 'en' ? 'العربية' : 'English'}
        </button>
      </div>
      <div className="panel" aria-live="polite">
        {/* Slide 6: national digital ID is shown only as "coming soon" — greyed, generic wording, never a checkmark */}
        {p === 'soon' ? <span className="tag soon-pill" aria-disabled="true">{t('thiqa.soonShort')}</span> : null}
        <div className="eyebrow">{t(`onb.pillars.${p}.eyebrow`)}</div>
        <h2>{t(`onb.pillars.${p}.title`)}</h2>
        <p>{t(`onb.pillars.${p}.body`)}</p>
        <div className="dots" role="tablist" aria-label={t('onb.slides')}>
          {PILLARS.map((x, k) => <i key={x} className={k === i ? 'on' : ''} role="tab" aria-selected={k === i} aria-label={`${k + 1} / ${N_SLIDES}`} onClick={() => setI(k)} />)}
        </div>
        <div className="stack-sm" style={{ marginTop: 8 }}>
          <Button block onClick={() => { track('sign_up_started'); nav('/signup/phone'); }}>{t('onb.createAccount')}</Button>
          <Button block variant="secondary" onClick={() => nav('/signin')}>{t('onb.signIn')}</Button>
          <button type="button" className="small center" style={{ color: '#c9ccd2', minHeight: 36 }} onClick={() => nav('/terms')}>{t('onb.byContinuing')}</button>
        </div>
      </div>
    </div>
  );
}

function SignupHeader({ step, title }: { step: number; title?: string }) {
  const { t } = useT();
  return (
    <>
      <Header back title={title ?? t('onb.createAccount')} noline fallback="/welcome" />
      <div className="pad-x" style={{ paddingTop: 4 }}><StepBars total={6} current={step} label={t('onb.step', { n: step })} /></div>
    </>
  );
}

/* ---------------- ON-03 · Sign up · contact (Omani phone, required, one account per number) ---------------- */
export function SignupPhone() {
  const { t } = useT();
  const nav = useNavigate();
  const draft = useStore((s) => s.signup);
  const [phone, setPhone] = useState(draft.phone ?? '');
  const [agree, setAgree] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const valid = isOmaniMobile(phone);
  const send = () => {
    const digits = phone.replace(/\D/g, '');
    if (digits === DEMO.takenPhone) { setErr(t('onb.phoneTaken')); return; }
    const recent = (getState().signup.smsSentAt ?? []).filter((x) => Date.now() - x < 3600_000);
    if (recent.length >= RULES.otp.maxSmsPerHour) { setErr(t('onb.smsLimit')); return; }
    update((d) => { d.signup = { ...d.signup, phone: digits, flow: 'signup', smsSentAt: [...recent, Date.now()], codeTries: 0 }; });
    nav('/signup/verify');
  };
  return (
    <Screen header={<SignupHeader step={1} />} footer={<>
      <Button block disabled={!valid || !agree} onClick={send}>{t('onb.sendCode')}</Button>
      <Button variant="ghost" block onClick={() => nav('/signin')}>{t('onb.haveAccount')}</Button>
    </>}>
      <div className="pad stack-lg">
        <div className="stack-sm"><h1 className="title-xl">{t('onb.reachTitle')}</h1><p className="lead" style={{ margin: 0 }}>{t('onb.reachBody')}</p></div>
        <TextField label={t('onb.mobile')} prefix={<span dir="ltr">+968</span>} value={formatOmaniMobile(phone)} onChange={(v) => { setPhone(v); setErr(null); }}
          inputMode="tel" placeholder="9123 4567" autoComplete="tel-national" dir="ltr" autoFocus
          error={err ?? (phone.replace(/\D/g, '').length === 8 && !valid ? t('onb.phoneInvalid') : null)} hint={t('onb.phoneHint')} />
        <div className="notice-grey">{t('onb.emailOptional')}</div>
        <Checkbox checked={agree} onChange={setAgree}>
          <span>{t('onb.agree1')} <button type="button" className="teal bold" onClick={(e) => { e.stopPropagation(); nav('/terms'); }}>{t('onb.terms')}</button></span>
        </Checkbox>
      </div>
    </Screen>
  );
}

/* ---------------- ON-04 · Verify code (also used in the reset flow) ---------------- */
export function VerifyCode({ mode }: { mode: 'signup' | 'reset' }) {
  const { t } = useT();
  const nav = useNavigate();
  const draft = useStore((s) => s.signup);
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const [resendKey, setResendKey] = useState(0);
  const { left, label } = useCountdown(RULES.otp.resendSeconds, resendKey);
  const tries = draft.codeTries ?? 0;
  const locked = (draft.codeLockedUntil ?? 0) > Date.now();
  const triesLeft = RULES.otp.maxWrongTries - tries;
  const target = mode === 'signup' ? maskPhone(draft.phone ?? '') : draft.resetContact ?? '';
  const submit = (c: string) => {
    if (locked) return;
    if (c === DEMO.code) { update((d) => { d.signup.codeTries = 0; }); nav(mode === 'signup' ? '/signup/name' : '/reset/new', { replace: true }); return; }
    setError(true);
    update((d) => {
      d.signup.codeTries = (d.signup.codeTries ?? 0) + 1;
      if (d.signup.codeTries >= RULES.otp.maxWrongTries) d.signup.codeLockedUntil = Date.now() + RULES.otp.validMinutes * 60_000;
    });
  };
  return (
    <Screen header={mode === 'signup' ? <SignupHeader step={2} title={t('onb.verify')} /> : <Header back title={t('onb.resetTitle')} />}
      footer={<Button block disabled={code.length < 6 || locked} onClick={() => submit(code)}>{t('onb.verify')}</Button>}>
      <div className="pad stack-lg">
        <div className="stack-sm">
          <h1 className="title-xl">{t('onb.codeTitle')}</h1>
          <p className="lead" style={{ margin: 0 }}>{t('onb.sentTo')} <span dir="ltr">{target}</span>{' '}
            <button type="button" className="teal bold" onClick={() => nav(-1)}>{t('act.change')}</button></p>
        </div>
        <OtpInput label={t('onb.codeLabel')} value={code} error={error} onChange={(v) => { setCode(v); setError(false); }} onComplete={submit} />
        {error && !locked ? <div className="hint error" role="alert">{t('onb.codeWrong')} {t('onb.triesLeft', { n: Math.max(0, triesLeft) })}</div> : null}
        {locked ? <Notice tone="red" icon={<Clock size={18} />}>{t('onb.codeLocked', { n: RULES.otp.validMinutes })}</Notice> : null}
        <div className="row-sm muted">
          <Clock size={18} aria-hidden />
          {left > 0 ? <span aria-live="polite">{t('onb.resendIn', { t: label })}</span>
            : <button type="button" className="link" onClick={() => {
              const recent = (getState().signup.smsSentAt ?? []).filter((x) => Date.now() - x < 3600_000);
              if (recent.length >= RULES.otp.maxSmsPerHour) { toast('onb.smsLimit', undefined, 'error'); return; }
              update((d) => { d.signup.smsSentAt = [...recent, Date.now()]; }); setResendKey((k) => k + 1); toast('toast.codeSent');
            }}>{t('onb.resend')}</button>}
        </div>
        <div className="card soft small">{t('onb.codeInfo', { n: RULES.otp.maxWrongTries, m: RULES.otp.validMinutes })}</div>
        <p className="xs faint center" style={{ margin: 0 }}>{t('onb.demoCode', { code: DEMO.code })}</p>
      </div>
    </Screen>
  );
}

/* ---------------- ON-05 · Name + date of birth (under 18 → stop, store nothing) ---------------- */
export function SignupName({ demoUnderage }: { demoUnderage?: boolean }) {
  const { t } = useT();
  const nav = useNavigate();
  const d0 = useStore((s) => s.signup);
  const [first, setFirst] = useState(demoUnderage ? 'Salim' : d0.firstName ?? '');
  const [last, setLast] = useState(demoUnderage ? 'Al Habsi' : d0.lastName ?? '');
  const [dob, setDob] = useState(demoUnderage ? '2010-09-04' : d0.dob ?? '');
  const age = dob ? ageFrom(dob) : -1;
  const under = age >= 0 && age < RULES.minAge;
  // Nothing typed here is saved for under-18s: the draft is cleared as soon as the date shows they're too young.
  useEffect(() => { if (under) update((d) => { d.signup = { phone: undefined }; }); }, [under]);
  const ok = first.trim().length > 1 && last.trim().length > 1 && age >= 0 && !under;
  const go = () => {
    if (under) return;
    update((d) => { d.signup = { ...d.signup, firstName: first.trim(), lastName: last.trim(), dob }; });
    nav('/signup/username');
  };
  return (
    <Screen header={<SignupHeader step={3} />} footer={<Button block disabled={!ok} onClick={go}>{t('act.continue')}</Button>}>
      <div className="pad stack-lg">
        <div className="stack-sm"><h1 className="title-xl">{t('onb.nameTitle')}</h1><p className="lead" style={{ margin: 0 }}>{t('onb.nameWhy')}</p></div>
        <TextField label={t('onb.first')} value={first} onChange={setFirst} autoComplete="given-name" autoFocus />
        <TextField label={t('onb.last')} value={last} onChange={setLast} autoComplete="family-name" />
        <TextField label={t('onb.dob')} type="date" value={dob} onChange={setDob} hint={under ? undefined : t('onb.dobHint')} error={under ? t('onb.underInline') : null} autoComplete="bday" />
        {under ? (
          <div className="card blue" role="status"><div className="bold blue-ink">{t('onb.underCardTitle')}</div><p className="small" style={{ margin: '6px 0 0' }}>{t('onb.underCardBody')}</p></div>
        ) : <Notice tone="teal" icon={<Info size={18} />}>{t('onb.nameLockNote')}</Notice>}
      </div>
    </Screen>
  );
}

/** ON-05A · Under 18 — shown inline on the name step (example filled in for review). */
export function Underage() { return <SignupName demoUnderage />; }

/* ---------------- ON-06 · Username (live check + suggestions + DOCV link preview) ---------------- */
export function SignupUsername() {
  const { t } = useT();
  const nav = useNavigate();
  const d0 = useStore((s) => s.signup);
  const taken = useStore((s) => s.users.map((u) => u.username.toLowerCase()));
  const base = `${(d0.firstName ?? 'name').toLowerCase()}.${(d0.lastName ?? '').toLowerCase().replace(/\s+/g, '')}`.replace(/[^a-z0-9_.]/g, '');
  const [name, setName] = useState(d0.username ?? base);
  const [checking, setChecking] = useState(false);
  const [debounced, setDebounced] = useState(name);
  useEffect(() => { setChecking(true); const id = setTimeout(() => { setDebounced(name); setChecking(false); }, 350); return () => clearTimeout(id); }, [name]);
  const problem = usernameProblem(debounced);
  const isTaken = !problem && taken.includes(debounced.toLowerCase());
  const available = !problem && !isTaken && !checking && debounced === name;
  const suggestions = useMemo(() => {
    const f = (d0.firstName ?? 'user').toLowerCase().replace(/[^a-z0-9]/g, '');
    const l = (d0.lastName ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
    return [`${f}.${l[0] ?? 'x'}`, `${f}${l}`, `${f[0] ?? 'u'}.${l}.om`].filter((x) => !taken.includes(x));
  }, [d0.firstName, d0.lastName, taken]);
  return (
    <Screen header={<SignupHeader step={4} />} footer={<Button block disabled={!available} onClick={() => { update((d) => { d.signup.username = name; }); nav('/signup/password'); }}>{t('act.continue')}</Button>}>
      <div className="pad stack-lg">
        <div className="stack-sm"><h1 className="title-xl">{t('onb.userTitle')}</h1><p className="lead" style={{ margin: 0 }}>{t('onb.userBody')}</p></div>
        <TextField prefix="@" value={name} onChange={(v) => setName(v.replace(/\s/g, ''))} dir="ltr" autoFocus maxLength={RULES.username.max}
          ok={available ? t('onb.available', { name }) : null}
          error={problem && name.length > 0 ? t(`onb.user_${problem}`, { min: RULES.username.min, max: RULES.username.max }) : isTaken ? t('onb.taken', { name: debounced }) : null}
          hint={checking ? t('onb.checking') : t('onb.userRules', { min: RULES.username.min, max: RULES.username.max })} />
        {isTaken || problem ? (
          <div><div className="label mb-8">{t('onb.suggestions')}</div>
            <Chips wrap tight>{suggestions.map((s) => <Chip key={s} onClick={() => setName(s)}>{s}</Chip>)}</Chips></div>
        ) : null}
        <div className="card soft"><div className="xs muted">{t('onb.docvLink')}</div><div dir="ltr" style={{ textAlign: 'start' }}>pronet.om/@{name || '…'}</div></div>
      </div>
    </Screen>
  );
}

/* ---------------- ON-07 · Password (live checklist — icon + text, not colour only) ---------------- */
export function PasswordFields({ pw, setPw, confirm, setConfirm, newLabels }: { pw: string; setPw: (v: string) => void; confirm: string; setConfirm: (v: string) => void; newLabels?: boolean }) {
  const { t } = useT();
  const c = passwordChecks(pw, confirm);
  return (
    <>
      <TextField label={newLabels ? t('onb.newPassword') : t('onb.password')} value={pw} onChange={setPw} toggleShow autoComplete="new-password" />
      <TextField label={newLabels ? t('onb.confirmNew') : t('onb.confirm')} value={confirm} onChange={setConfirm} toggleShow autoComplete="new-password" />
      <Checklist items={[
        { ok: c.length, label: t('onb.pw8', { n: RULES.password.min }) }, { ok: c.number, label: t('onb.pwNum') },
        { ok: c.upper, label: t('onb.pwUpper') }, { ok: !!c.match, label: t('onb.pwMatch') },
      ]} />
    </>
  );
}
export function pwValid(pw: string, confirm: string) { const c = passwordChecks(pw, confirm); return c.length && c.number && c.upper && !!c.match; }

export function SignupPassword() {
  const { t } = useT();
  const nav = useNavigate();
  const [pw, setPw] = useState(''); const [confirm, setConfirm] = useState('');
  return (
    <Screen header={<SignupHeader step={5} />} footer={<Button block disabled={!pwValid(pw, confirm)} onClick={() => nav('/signup/questions')}>{t('act.continue')}</Button>}>
      <div className="pad stack-lg">
        <h1 className="title-xl">{t('onb.pwTitle')}</h1>
        <PasswordFields pw={pw} setPw={setPw} confirm={confirm} setConfirm={setConfirm} />
        <p className="xs muted" style={{ margin: 0 }}>{t('onb.pwHashed')}</p>
      </div>
    </Screen>
  );
}

/* ---------------- ON-08 · Two required questions ---------------- */
const WHO: WhoYouAre[] = ['university_student', 'fresh_graduate', 'job_seeker', 'employee', 'retired'];
const GOALS: Goal[] = ['jobs', 'connections', 'courses', 'happening', 'share', 'products'];
export function SignupQuestions() {
  const { t } = useT();
  const nav = useNavigate();
  const [who, setWho] = useState<WhoYouAre | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const finish = () => {
    const d0 = getState().signup;
    setPersona('member');
    update((d) => {
      const u = d.users.find((x) => x.id === 'u_khalsa')!;
      if (d0.firstName) u.firstName = d0.firstName;
      if (d0.lastName) u.lastName = d0.lastName;
      if (d0.username) u.username = d0.username;
      u.whoYouAre = who!;
      u.verifiedStudent = false;
      u.createdAt = new Date().toISOString();
      d.viewProfile = who === 'job_seeker' ? 'job_seeker' : who === 'employee' || who === 'retired' ? 'employee' : 'student';
      d.signin.lastUser = u.username;
      d.signup = { ...d.signup, whoYouAre: who!, goals };
    });
    signIn();
    track('sign_up_completed');
    nav('/welcome-done', { replace: true });
  };
  return (
    <Screen header={<SignupHeader step={6} title=" " />} footer={<Button block disabled={!who || goals.length === 0} onClick={finish}>{t('onb.personalize')}</Button>}>
      <div className="pad stack-lg">
        <div className="stack-sm"><h1 className="title-lg">{t('onb.qTitle')}</h1><p className="lead" style={{ margin: 0 }}>{t('onb.qBody')}</p></div>
        <fieldset className="stack-sm" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="subtitle mb-8">{t('onb.q1')}</legend>
          <div role="radiogroup" className="stack-sm">
            {WHO.map((w) => <button key={w} type="button" role="radio" aria-checked={who === w} className={`choice ${who === w ? 'on' : ''}`} onClick={() => setWho(w)}><span className={`radio-dot ${who === w ? 'on' : ''}`} />{t(`who.${w}`)}</button>)}
          </div>
        </fieldset>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="subtitle mb-8">{t('onb.q2')}</legend>
          <Chips wrap tight>{GOALS.map((g) => <Chip key={g} on={goals.includes(g)} onClick={() => setGoals(goals.includes(g) ? goals.filter((x) => x !== g) : [...goals, g])}>{t(`goal.${g}`)}</Chip>)}</Chips>
        </fieldset>
      </div>
    </Screen>
  );
}

/* ---------------- ON-09 · Congratulations ---------------- */
export function Congrats() {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const u = s.users.find((x) => x.id === 'u_khalsa')!;
  const ps = profileStrength(s, u.id);
  const colors = ['#d4a017', 'var(--teal-bright)', '#9aa1ad', 'var(--navy)'];
  // Students see "Verify your university email"; job seekers / graduates get "Complete your DOCV" as the main button.
  const student = u.whoYouAre === 'university_student' && !u.verifiedStudent;
  return (
    <Screen footer={student ? <>
      <Button variant="outline" block onClick={() => nav('/verify/university')}>{t('onb.verifyUniBtn')}</Button>
      <Button block onClick={() => nav('/home', { replace: true })}>{t('onb.startExploring')}</Button>
      <Button variant="ghost" block onClick={() => nav('/me')}>{t('onb.completeDocv')}</Button>
      <div className="row-sm xs muted center soon-line" aria-disabled="true"><span className="soon-dot" />{t('thiqa.coming')}</div>
    </> : <>
      <Button block onClick={() => nav('/me')}>{t('onb.completeDocvMain')}</Button>
      <Button variant="ghost" block onClick={() => nav('/home', { replace: true })}>{t('onb.startExploring')}</Button>
      <div className="row-sm xs muted center soon-line" aria-disabled="true"><span className="soon-dot" />{t('thiqa.coming')}</div>
    </>}>
      <div className="pad stack-lg center" style={{ paddingTop: 40 }}>
        <div style={{ position: 'relative', height: 180, display: 'grid', placeItems: 'center' }} className="confetti" aria-hidden>
          {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ background: colors[i % 4], top: `${10 + (i * 37) % 80}%`, left: `${(i * 53) % 95}%`, animationDelay: `${i * 0.05}s` }} />)}
          <FlowerMark size={150} fg="var(--teal-bright)" bg="#fff" animate />
        </div>
        <div className="stack-sm"><h1 className="title-lg">{t('onb.welcome', { name: u.firstName })}</h1><p className="lead" style={{ margin: 0 }}>{t('onb.ready')}</p></div>
        <div className="card strength" style={{ textAlign: 'start' }}>
          <div className="between"><span className="bold">{t('profile.strength')}</span><span className="bold teal">{ps.pct}%</span></div>
          <Progress value={ps.pct} />
          <div className="small muted">{ps.next ? t(`profile.next.${ps.next}`) : t('profile.next.done')}</div>
        </div>
      </div>
    </Screen>
  );
}

/* ---------------- University email verification (Level 2: Verified student) ---------------- */
export function UniEmail() {
  const { t } = useT();
  const nav = useNavigate();
  const domains = useStore((s) => s.settings.universityDomains);
  const [email, setEmail] = useState('');
  const dom = emailDomain(email);
  const match = domains.find((d) => d.domain === dom);
  const err = isEmail(email) && !match ? t('uni.notListed') : null;
  return (
    <Screen header={<Header close title={t('uni.title')} fallback="/home" />} footer={<>
      <Button block disabled={!match} onClick={() => { update((d) => { d.signup.resetContact = email; d.signup.codeTries = 0; }); nav(`/verify/university/code?u=${encodeURIComponent(match!.university)}`); }}>{t('onb.sendCode')}</Button>
      <Button variant="ghost" block onClick={() => nav('/home', { replace: true })}>{t('uni.maybeLater')}</Button>
    </>}>
      <div className="pad stack-lg">
        <div className="center" style={{ display: 'grid', justifyItems: 'center', gap: 12 }}>
          <span className="hero-ic"><VerifyBadge level={2} size={40} /></span>
          <h1 className="title-lg">{t('uni.heading')}</h1><p className="lead" style={{ margin: 0 }}>{t('uni.body')}</p>
        </div>
        <TextField label={t('uni.email')} value={email} onChange={setEmail} inputMode="email" placeholder="s12345@squ.edu.om" dir="ltr" error={err} ok={match ? match.university : null} autoFocus />
        <div className="notice-grey">{t('uni.privacy')}</div>
      </div>
    </Screen>
  );
}
export function UniCode({ done: doneProp }: { done?: boolean }) {
  const { t } = useT();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const email = useStore((s) => s.signup.resetContact ?? 's12345@squ.edu.om');
  const u = useStore((s) => s.users.find((x) => x.id === 'u_khalsa')!);
  const [code, setCode] = useState(doneProp ? DEMO.code : ''); const [err, setErr] = useState(false);
  const [done, setDone] = useState(!!doneProp);
  useEffect(() => { if (doneProp && !u.verifiedStudent) verifyUniversity(email, 'Sultan Qaboos University'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const { left, label } = useCountdown(RULES.otp.resendSeconds, 0);
  const submit = (c: string) => {
    if (c !== DEMO.code) { setErr(true); return; }
    verifyUniversity(email, params.get('u') ?? '');
    setDone(true);
  };
  return (
    <Screen header={<Header close title={t('uni.title')} fallback="/home" />}
      footer={done ? <Button block onClick={() => nav('/home', { replace: true })}>{t('onb.startExploring')}</Button>
        : <Button block disabled={code.length < 6} onClick={() => submit(code)}>{t('onb.verify')}</Button>}>
      <div className="pad stack-lg">
        <div className="stack-sm"><h1 className="title-lg">{t('uni.enterCode')}</h1><p className="lead" style={{ margin: 0 }}>{t('uni.sentToX', { email: '' })}<span dir="ltr">{email}</span></p></div>
        <OtpInput label={t('onb.codeLabel')} value={code} error={err} success={done} onChange={(v) => { if (!done) { setCode(v); setErr(false); } }} onComplete={submit} />
        {err ? <div className="hint error" role="alert">{t('onb.codeWrong')}</div> : null}
        {done ? (
          <div className="stack center" role="status" style={{ justifyItems: 'center', display: 'grid', paddingTop: 8 }}>
            <Avatar user={u} size={112} />
            <h2 className="title-lg">{t('uni.doneShort')}</h2>
            <p className="lead" style={{ margin: 0 }}>{t('uni.doneBody2')}</p>
            <div className="soon-card" aria-disabled="true"><span className="soon-dot" /><span className="grow"><span className="bold">{t('thiqa.nextLevel')}</span><br /><span className="xs">{t('thiqa.soonShort')}</span></span><span className="tag">{t('thiqa.soonShort')}</span></div>
            <p className="xs muted" style={{ margin: 0 }}>{t('uni.nameLocked')}</p>
          </div>
        ) : <>
          <div className="center muted small">{left > 0 ? t('onb.resendIn', { t: label }) : <button type="button" className="link" onClick={() => toast('toast.codeSent')}>{t('onb.resend')}</button>}</div>
          <button type="button" className="link" style={{ justifySelf: 'center' }} onClick={() => nav(-1)}>{t('uni.changeEmail')}</button>
          <div className="card soft small">{t('uni.spam', { m: RULES.otp.validMinutes })}</div>
          <p className="xs faint center" style={{ margin: 0 }}>{t('onb.demoCode', { code: DEMO.code })}</p>
        </>}
      </div>
    </Screen>
  );
}
export function UniDone() { return <UniCode done />; }

/* ---------------- ON-10 / ON-11 · Sign in (+ error state, 5 tries → 15-minute lock) ---------------- */
export function SignIn() {
  const { t } = useT();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const si = useStore((s) => s.signin);
  const [id, setId] = useState(params.get('u') ?? si.lastUser ?? '');
  const [pw, setPw] = useState('');
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);
  const [liveError, setLiveError] = useState<AppErrorCode | null>(null);
  // With the backend on, the server checks the password (AUTH-01); the lockout comes with AUTH-02.
  const locked = !LIVE && (si.lockedUntil ?? 0) > Date.now();
  const left = RULES.signin.maxFailures - si.failures;
  const submitLive = async () => {
    setBusy(true);
    setLiveError(null);
    try {
      const me = await signInLive(id, pw);
      nav(homeOf(me), { replace: true });
    } catch (e) {
      const code = errorCode(e);
      setLiveError(code);
      setWrong(code === 'auth.invalid' || code === 'validation');
    } finally {
      setBusy(false);
    }
  };
  const submit = () => {
    if (LIVE) { if (!busy) void submitLive(); return; }
    if (locked) return;
    const known = DEMO.users.includes(id.trim().toLowerCase()) || /^\+?968?\s?[79]\d{3}\s?\d{4}$/.test(id.trim()) || isEmail(id);
    if (known && pw === DEMO.password) {
      setPersona(id.trim().toLowerCase() === 'noor.kindi' ? 'recruiter_verified' : 'student');
      update((d) => { d.signin.lastUser = id.trim(); });
      signIn();
      nav(id.trim().toLowerCase() === 'noor.kindi' ? '/workspace' : '/home', { replace: true });
      return;
    }
    setWrong(true);
    update((d) => {
      d.signin.failures += 1;
      if (d.signin.failures >= RULES.signin.maxFailures) { d.signin.lockedUntil = Date.now() + RULES.signin.lockMinutes * 60_000; d.signin.failures = 0; }
    });
  };
  return (
    <Screen header={<Header back noline fallback="/welcome" />} footer={<Button variant="ghost" block onClick={() => nav('/signup/phone')}>{t('onb.newHere')}</Button>}>
      <div className="pad stack-lg">
        <FlowerMark size={64} fg="var(--navy)" bg="#fff" />
        <div className="stack-sm"><h1 className="title-xl">{t('onb.welcomeBack')}</h1>{!wrong ? <p className="lead" style={{ margin: 0 }}>{t('onb.signinBody')}</p> : null}</div>
        <TextField label={t('onb.idLabel')} value={id} onChange={setId} autoComplete="username" dir="auto" />
        <div className="stack-sm">
          <TextField label={t('onb.password')} value={pw} onChange={(v) => { setPw(v); }} toggleShow autoComplete="current-password" onEnter={submit}
            error={wrong && !locked ? (LIVE ? t('onb.wrongCreds') : t('onb.wrongPw', { n: left })) : null} />
          <button type="button" className="link" style={{ justifySelf: 'end' }} onClick={() => nav('/reset')}>{t('onb.forgot')}</button>
        </div>
        {locked ? <Notice tone="red" icon={<Clock size={18} />}>{t('onb.lockedMsg', { n: RULES.signin.lockMinutes })}</Notice> : null}
        {liveError === 'auth.unavailable' ? <Notice tone="red" icon={<Info size={18} />}>{t('onb.unavailable')}</Notice> : null}
        {liveError && !['auth.invalid', 'auth.unavailable', 'validation'].includes(liveError) ? <Notice tone="red" icon={<Info size={18} />}>{t('states.errorBody')}</Notice> : null}
        {wrong || locked ? (
          <button type="button" className="card red" style={{ textAlign: 'start' }} onClick={() => nav('/reset')}>
            <div className="bold">{t('onb.cantRemember')}</div><div className="row-sm">{t('onb.resetFast')} <ArrowRight size={16} className="flip" /></div>
          </button>
        ) : null}
        <Button block disabled={!id || !pw || locked} loading={busy} onClick={submit}>{wrong ? t('act.tryAgain') : t('onb.signIn')}</Button>
        {!LIVE ? <p className="xs faint center" style={{ margin: 0 }}>{t('onb.demoSignin', { user: DEMO.users[0], rec: DEMO.users[1], pw: DEMO.password })}</p> : null}
      </div>
    </Screen>
  );
}

/* ---------------- ON-12 → ON-12C · Reset password ---------------- */
export function ResetPassword() {
  const { t } = useT();
  const nav = useNavigate();
  const [v, setV] = useState('');
  const ok = isEmail(v) || isOmaniMobile(v.replace(/^\+?968/, ''));
  return (
    <Screen header={<Header back title={t('onb.resetTitle')} />} footer={<>
      <Button block disabled={!ok} onClick={() => { update((d) => { d.signup = { ...d.signup, flow: 'reset', resetContact: v, codeTries: 0 }; }); nav('/reset/verify'); }}>{t('onb.sendReset')}</Button>
      <Button variant="ghost" block onClick={() => nav('/signin')}>{t('onb.backSignin')}</Button>
    </>}>
      <div className="pad stack-lg">
        <div className="stack-sm"><h1 className="title-lg">{t('onb.forgotTitle')}</h1><p className="lead" style={{ margin: 0 }}>{t('onb.forgotBody')}</p></div>
        <TextField label={t('onb.emailOrPhone')} value={v} onChange={setV} dir="ltr" autoFocus />
        <div className="card soft stack-sm">
          <div className="bold">{t('onb.whatNext')}</div>
          <div className="small">1 · {t('onb.next1')}</div><div className="small">2 · {t('onb.next2')}</div><div className="small">3 · {t('onb.next3')}</div>
        </div>
      </div>
    </Screen>
  );
}
export function NewPassword() {
  const { t } = useT();
  const nav = useNavigate();
  const [pw, setPw] = useState(''); const [confirm, setConfirm] = useState('');
  const [others, setOthers] = useState(true);
  return (
    <Screen header={<Header back title={t('onb.resetTitle')} />} footer={<Button block disabled={!pwValid(pw, confirm)} onClick={() => { if (others) update((d) => { d.sessions = d.sessions.filter((x) => x.current); }); update((d) => { d.signin = { failures: 0, lastUser: d.signin.lastUser }; }); nav('/reset/done', { replace: true }); }}>{t('onb.saveNew')}</Button>}>
      <div className="pad stack-lg">
        <div className="stack-sm"><h1 className="title-lg">{t('onb.newTitle')}</h1><p className="lead" style={{ margin: 0 }}>{t('onb.newBody')}</p></div>
        <PasswordFields pw={pw} setPw={setPw} confirm={confirm} setConfirm={setConfirm} newLabels />
        <Checkbox checked={others} onChange={setOthers}>{t('onb.signOutOthers')}</Checkbox>
      </div>
    </Screen>
  );
}
export function ResetDone() {
  const { t } = useT();
  const nav = useNavigate();
  const last = useStore((s) => s.signin.lastUser ?? '');
  return (
    <Screen footer={<Button block onClick={() => nav(`/signin?u=${encodeURIComponent(last)}`, { replace: true })}>{t('onb.backSignin')}</Button>}>
      <div className="state" style={{ paddingTop: 140 }}>
        <span className="ic" style={{ width: 96, height: 96, background: 'var(--green-50)', color: 'var(--green)' }}><ShieldCheck size={44} /></span>
        <h3 className="title-lg" style={{ color: 'var(--ink)' }}>{t('onb.updated')}</h3>
        <p style={{ margin: 0 }}>{t('onb.updatedBody')}</p>
      </div>
    </Screen>
  );
}

/* ---------------- ON-13 · Terms & Conditions ---------------- */
const TERMS = ['account', 'age', 'conduct', 'privacy', 'recruiters', 'ending'] as const;
export function Terms() {
  const { t } = useT();
  const nav = useNavigate();
  const [open, setOpen] = useState<string>('age');
  const [agree, setAgree] = useState(false);
  return (
    <Screen header={<Header close title={t('terms.title')} />} footer={<>
      <Checkbox checked={agree} onChange={setAgree}>{t('terms.agree')}</Checkbox>
      <Button block disabled={!agree} onClick={() => nav(-1)}>{t('terms.accept')}</Button>
    </>}>
      <div className="pad stack">
        <div className="small muted">{t('terms.updated')}</div>
        <div className="card teal"><div className="bold">{t('terms.summaryTitle')}</div><p className="small" style={{ margin: '6px 0 0' }}>{t('terms.summary')}</p></div>
        {TERMS.map((k, i) => (
          <div key={k} className={`accordion ${open === k ? 'open' : ''}`}>
            <button type="button" aria-expanded={open === k} onClick={() => setOpen(open === k ? '' : k)}>
              <span>{i + 1}. {t(`terms.s.${k}.t`)}</span><ChevronDown size={20} style={{ transform: open === k ? 'rotate(180deg)' : undefined }} />
            </button>
            {open === k ? <div className="acc-body">{t(`terms.s.${k}.b`)}</div> : null}
          </div>
        ))}
      </div>
    </Screen>
  );
}
