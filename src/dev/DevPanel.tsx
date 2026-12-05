// Prototype tools — not part of the product. Lets reviewers switch language, persona and data state,
// and jump to any screen code from Wireframes v2. Screen names below are doc identifiers (dev tooling only).
import { Link, useNavigate } from 'react-router-dom';
import { useT } from '@/i18n';
import { update, useStore, type ForceState } from '@/store/store';
import { decideCompany, resetDemo, setActingAs, setLang, setPersona } from '@/store/actions';
import type { Persona } from '@/types';
import { Header, Screen } from '@/components/Layout';

type Opt = { force?: ForceState; persona?: Persona; lang?: 'en' | 'ar'; acting?: 'personal' | 'company'; reject?: boolean };
/** Screen numbers follow the updated Wireframes v2 (row-position, e.g. "03-07 EMPTY-HM"). */
export const SCREENS: [string, string, string, Opt?][] = [
  // Row 01 · Sign up
  ['01-01 ON-01', 'Splash', '/'], ['01-02 ON-02', 'Pillars carousel · slide 1', '/welcome?slide=1'], ['01-03 ON-02B', 'Carousel · slide 2', '/welcome?slide=2'],
  ['01-04 ON-02C', 'Carousel · slide 3', '/welcome?slide=3'], ['01-05 ON-02D', 'Carousel · slide 4', '/welcome?slide=4'], ['01-06 ON-02E', 'Carousel · slide 5', '/welcome?slide=5'],
  ['01-07 ON-02F', 'Carousel · slide 6 · coming soon', '/welcome?slide=6'],
  ['01-08 ON-03', 'Sign up · contact', '/signup/phone'], ['01-09 ON-04', 'Sign up · verify code', '/signup/verify'], ['01-10 ON-05', 'Sign up · name + DOB', '/signup/name'],
  ['01-11 ON-05A', 'Sign up · under 18', '/signup/underage'], ['01-12 ON-06', 'Sign up · username', '/signup/username'], ['01-13 ON-07', 'Sign up · password', '/signup/password'],
  ['01-14 ON-08', 'A few important questions', '/signup/questions'], ['01-15 ON-09', 'Congratulations', '/welcome-done', { persona: 'member' }],
  ['01-16 ON-09U1', 'Verify university email', '/verify/university', { persona: 'member' }], ['01-17 ON-09U2', 'University code + Verified student', '/verify/university/done', { persona: 'member' }],
  // Row 02 · Sign in & reset
  ['02-01 ON-10', 'Sign in', '/signin'], ['02-02 ON-11', 'Sign in · error (type a wrong password)', '/signin'], ['02-03 ON-12', 'Reset password', '/reset'],
  ['02-04 ON-12B', 'Reset · new password', '/reset/new'], ['02-05 ON-12C', 'Reset · success', '/reset/done'], ['02-06 ON-13', 'Terms & Conditions', '/terms'],
  // Row 03 · Home
  ['03-01 HM-01', 'Home feed', '/home'], ['03-02 HM-02', 'ProNode thread', '/post/p_ahmed'], ['03-03 HM-03', 'Create post', '/compose'], ['03-04 HM-04', 'Notifications', '/notifications'],
  ['03-05 HM-05', 'Long post · reading view', '/post/p_mariam'], ['03-06 HM-06', 'Post menu (⋯ on any post)', '/home'],
  ['03-07 EMPTY-HM', 'Home · new user (empty)', '/home', { force: 'empty' }], ['03-08 EMPTY-NT', 'Notifications · empty', '/notifications', { force: 'empty' }],
  // Row 04 · Opportunities
  ['04-01 OP-01', 'Opportunities', '/opportunities'], ['04-02 OP-02', 'Job detail', '/job/j_sila_smi'], ['04-03 OP-03', 'Apply · slide-up', '/job/j_bayan_ux?apply=1'],
  ['04-04 OP-04', 'Applications tracker', '/applications'], ['04-05 OP-05', 'Course detail', '/course/c_ga'], ['04-06 OP-06', 'Event detail', '/event/e_fair'],
  ['04-07 EMPTY-OP', 'Opportunities · no applications', '/opportunities', { force: 'empty' }],
  // Row 05 · Explore
  ['05-01 EX-01', 'Explore grid', '/explore'], ['05-02 EX-02', 'Live event viewer (+ host tools)', '/live/e_ai?host=1'], ['05-03 EX-03', 'Search results', '/search?q=UX%20design'],
  ['05-04 EMPTY-EX', 'Explore · empty topic', '/explore', { force: 'empty' }], ['05-05 EMPTY-SR', 'Search · no results (Arabic)', '/search?q=%D9%85%D9%87%D9%86%D8%AF%D8%B3%20%D8%B7%D9%8A%D8%B1%D8%A7%D9%86'],
  // Row 06 · Network
  ['06-01 NW-01', 'Network · web view', '/network'], ['06-02 NW-02', 'Network · list by circle', '/network?view=list'], ['06-03 NW-03', 'Connect request (Connect on a profile)', '/u/aisha.hinai'],
  ['06-04 NW-04', 'Invitations', '/network/invitations'], ['06-05 NW-05', 'Suggested for you', '/network/suggested'], ['06-06 EMPTY-NW', 'Network · 0 connections', '/network', { force: 'empty' }],
  // Row 07 · Messages
  ['07-01 MS-01', 'Inbox', '/messages'], ['07-02 MS-02', 'Invitation preview', '/messages?invite=inv_bayan'], ['07-03 MS-03', 'Chat + interview slots', '/chat/c_muna'],
  ['07-04 MS-04', 'New message · restricted', '/messages/new'], ['07-05 EMPTY-MS', 'Messages · empty', '/messages', { force: 'empty' }],
  // Row 08 · Profile & settings
  ['08-01 PR-01', 'My DOCV', '/me', { persona: 'member' }], ['08-02 PR-02', 'Another person', '/u/mariam.ux'], ['08-03 PR-03', 'Settings', '/settings', { persona: 'member' }],
  ['08-04 PR-04', 'Delete (Settings → last row)', '/settings'], ['08-05 PR-05', 'Edit profile', '/me/edit'], ['08-06 PR-06', 'Add experience', '/me/section/experience/new'],
  ['08-07 PR-09', 'Career push controls', '/settings/career'], ['08-08 PR-10', 'Social alerts', '/settings/social'], ['08-09 PR-11', 'Change password', '/settings/password'],
  ['08-10 PR-12', 'Active sessions', '/settings/sessions'], ['08-11 PR-13', 'Blocked accounts', '/settings/blocked'], ['08-12 PR-14', 'Language', '/settings/language'],
  ['08-13 PR-15', 'Download my data', '/settings/data'], ['08-14 EMPTY-PR', 'DOCV · empty sections', '/me', { force: 'empty' }], ['08-15 PAY-01', 'Student premium (hidden at launch)', '/plus'],
  // Row 09 · Blooms
  ['09-02 BL-01', 'Viewer · Win', '/bloom/u_fatma'], ['09-03 BL-02', 'Viewer · Ask (poll)', '/bloom/u_salim'], ['09-04 BL-03', 'Create a Bloom', '/bloom/new'],
  ['09-05 BL-04', 'View-once Bloom', '/bloom/u_ahmed_said?start=b6'], ['09-06 BL-05', 'Recruiter · Open seat', '/bloom/co_northstar'],
  // Row 10 · Recruiter verification
  ['10-01 RC-01', 'How are you joining?', '/recruiter/start'], ['10-02 RC-02', 'Company + CR certificate', '/recruiter/company'], ['10-03 RC-02B', 'Certificate unreadable', '/recruiter/company?unreadable=1'],
  ['10-04 RC-03N', 'Verify work email', '/recruiter/email'], ['10-05 RC-05', 'Build page · Draft mode', '/recruiter/build', { persona: 'recruiter_pending' }],
  ['10-06 RC-05B', 'Draft page preview', '/recruiter/preview', { persona: 'recruiter_pending' }], ['10-07 RC-06', 'Waiting for ProNet review', '/recruiter/status', { persona: 'recruiter_pending' }],
  ['10-08 RC-06R', 'Review not approved', '/recruiter/status', { persona: 'recruiter_pending', reject: true }], ['10-09 RC-08', 'Approved · notification', '/recruiter/status', { persona: 'recruiter_verified' }],
  ['10-10 RC-10', 'Join my employer', '/recruiter/join'], ['RC-dup', 'CR already has a page (enter CR 1093321)', '/recruiter/company'],
  // Row 11 · Recruiter workspace
  ['11-01 RW-01', 'Home · posting as company', '/home', { persona: 'recruiter_verified', acting: 'company' }], ['11-02 RW-02', 'Post a job (+ → Job)', '/compose?tab=job', { persona: 'recruiter_verified' }],
  ['11-03 RW-03', 'Company workspace', '/workspace', { persona: 'recruiter_verified' }], ['11-04 RW-04', 'Company page', '/company/co_northstar', { persona: 'recruiter_verified' }],
  ['11-05 RW-05', 'Admins & roles', '/workspace/team', { persona: 'recruiter_verified' }], ['11-06 RW-06', 'Applicants list', '/workspace/jobs/j_ns_fe', { persona: 'recruiter_verified' }],
  ['11-07 RW-07', 'Candidate review', '/workspace/applicant/r1', { persona: 'recruiter_verified' }], ['11-08 RW-08', 'Vertical video post', '/compose/video', { persona: 'recruiter_verified' }],
  ['11-09 RW-09', 'Hiring campaign', '/workspace/campaign', { persona: 'recruiter_verified' }], ['11-10 EMPTY-RW', 'Workspace · new company', '/workspace', { persona: 'recruiter_verified', force: 'empty' }],
  ['11-11 EMPTY-AP', 'Applicants · none yet', '/workspace/jobs/j_ns_fe', { persona: 'recruiter_verified', force: 'empty' }], ['11-12 PAY-02', 'Recruiter plans + billing (hidden)', '/workspace/plans', { persona: 'recruiter_verified' }],
  // Row 12 · Global
  ['12-02 BADGE-01', 'Badge explainer (tap any badge)', '/post/p_ahmed'], ['12-03 SAFE-01', 'Report (⋯ → Report on any post)', '/home'], ['12-04 SAFE-02', 'Block confirmation (⋯ → Block)', '/u/ahmed.codes'],
  ['12-05 SYS-01', 'Loading (skeleton)', '/home', { force: 'loading' }], ['12-06 SYS-02', 'Something went wrong', '/job/j_sila_smi', { force: 'error' }], ['12-07 SYS-03', 'Offline', '/messages', { force: 'offline' }],
  // Row 13 · Arabic reference
  ['13-02 AR-ON-03', 'Sign up · Arabic', '/signup/phone', { lang: 'ar' }], ['13-03 AR-HM-01', 'Home feed · Arabic', '/home', { lang: 'ar' }], ['13-04 AR-OP-02', 'Job page · Arabic', '/job/j_sila_smi', { lang: 'ar' }],
  ['13-05 AR-PR-01', 'Profile · Arabic', '/me', { lang: 'ar' }], ['13-06 AR-MS-03', 'Chat · Arabic', '/chat/c_muna', { lang: 'ar' }],
];

export function DevContent() {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const personas: Persona[] = ['student', 'member', 'recruiter_pending', 'recruiter_verified'];
  const go = (code: string, path: string, o: Opt = {}) => {
    const onboarding = /ON-(0[1-8]|1[0-3])/.test(code) && !/ON-09/.test(code);
    if (o.persona && s.persona !== o.persona) setPersona(o.persona);
    else if (!o.persona && s.persona.startsWith('recruiter') && !/RC-|RW-|BL-05/.test(code)) setPersona('student');
    if (o.reject) decideCompany('co_northstar', false, t('rc.simReason'));
    if (o.acting) setActingAs(o.acting);
    if (o.lang && o.lang !== s.lang) setLang(o.lang);
    update((d) => { d.dev.force = o.force ?? 'none'; if (!onboarding) d.authed = true; });
    nav(path);
  };
  return (
    <div className="stack" style={{ gap: 14 }}>
      <div><div className="bold">{t('dev.title')}</div><div className="xs muted">{t('dev.sub')}</div></div>
      <div><h4>{t('dev.lang')}</h4><div className="opts">{(['en', 'ar'] as const).map((l) => <button key={l} type="button" className={s.lang === l ? 'on' : ''} onClick={() => setLang(l)}>{l === 'en' ? 'English' : 'العربية'}</button>)}</div></div>
      <div><h4>{t('dev.persona')}</h4><div className="opts">{personas.map((p) => <button key={p} type="button" className={s.persona === p ? 'on' : ''} onClick={() => { setPersona(p); update((d) => { d.authed = true; }); }}>{t(`dev.p.${p}`)}</button>)}</div></div>
      {s.persona === 'recruiter_verified' ? <div><h4>{t('dev.acting')}</h4><div className="opts">{(['personal', 'company'] as const).map((a) => <button key={a} type="button" className={s.actingAs === a ? 'on' : ''} onClick={() => setActingAs(a)}>{t(a === 'personal' ? 'compose.personal' : 'settings.company')}</button>)}</div></div> : null}
      <div><h4>{t('dev.state')}</h4><div className="opts">{(['none', 'loading', 'empty', 'error', 'offline'] as ForceState[]).map((f) => <button key={f} type="button" className={s.dev.force === f ? 'on' : ''} onClick={() => update((d) => { d.dev.force = f; })}>{t(`dev.s.${f}`)}</button>)}</div></div>
      <div className="opts">
        <Link to="/admin" className="btn secondary sm" target="_blank">{t('dev.admin')}</Link>
        <button type="button" onClick={() => { update((d) => { d.authed = false; d.signup = {}; d.langChosen = false; }); nav('/'); }}>{t('dev.restart')}</button>
        <button type="button" onClick={() => { resetDemo({ lang: s.lang, langChosen: true, authed: true }); nav('/home'); }}>{t('dev.reset')}</button>
      </div>
      <div><h4>{t('dev.screens')} · {SCREENS.length}</h4>
        <div style={{ display: 'grid', gap: 2 }}>
          {SCREENS.map(([code, name, path, o]) => (
            <button key={code + name} type="button" onClick={() => go(code, path, o)} style={{ display: 'flex', gap: 8, textAlign: 'start', padding: '4px 6px', borderRadius: 6, fontSize: 13 }} className="dev-link">
              <code style={{ color: 'var(--teal)', minWidth: 112 }}>{code}</code><span>{name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DevPanel() {
  const { t } = useT();
  const open = useStore((s) => s.dev.panel);
  if (!open) return <button type="button" className="devpanel" style={{ width: 'auto', padding: '10px 14px' }} onClick={() => update((d) => { d.dev.panel = true; })}>{t('dev.show')}</button>;
  return (
    <aside className="devpanel" aria-label={t('dev.title')}>
      <DevContent />
      <button type="button" className="link small" onClick={() => update((d) => { d.dev.panel = false; })}>{t('dev.hide')}</button>
    </aside>
  );
}

/** Same tools as a page, for phones (Settings → Prototype tools). */
export function DevPage() {
  const { t } = useT();
  return <Screen header={<Header back title={t('dev.title')} fallback="/settings" />}><div className="pad"><DevContent /></div></Screen>;
}
