import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Bell, Briefcase, Check, ChevronDown, ChevronRight, Download, FileText, Globe, Laptop, Lock, LogOut, ShieldCheck, Smartphone, Tablet, Trash2, UserX, Wrench, Building2 } from 'lucide-react';
import { useT } from '@/i18n';
import { toast, update, useStore } from '@/store/store';
import { companyVerified, fullName, isRecruiterPersona, me, myCompany, userById } from '@/lib/selectors';
import { RULES, maskPhone } from '@/lib/rules';
import { track } from '@/lib/analytics';
import { setActingAs, setLang, setPref, signOut, signOutOthers, signOutSession, unblockUser } from '@/store/actions';
import type { ViewProfile } from '@/types';
import { Avatar, VerifyBadge } from '@/components/Avatar';
import { DataState, useLoad } from '@/components/DataState';
import { Header, Screen } from '@/components/Layout';
import { Button, Checkbox, Seg, Switch, TextField } from '@/components/ui';
import { Modal, useSheets } from '@/components/Overlays';
import { PasswordFields, pwValid } from '../onboarding/Onboarding';

function Group({ icon, title, children }: { icon?: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="group" aria-label={title}>
      <div className="group-title">{icon}<span className="overline" style={{ color: 'var(--ink-2)' }}>{title}</span></div>
      {children}
    </section>
  );
}
function Row({ title, desc, end, onClick, danger, disabled }: { title: ReactNode; desc?: ReactNode; end?: ReactNode; onClick?: () => void; danger?: boolean; disabled?: boolean }) {
  const inner = <><div className="grow"><div className="t" style={danger ? { color: 'var(--red)' } : undefined}>{title}</div>{desc ? <div className="d" style={danger ? { color: 'var(--red)' } : undefined}>{desc}</div> : null}</div>{end ?? (onClick ? <ChevronRight size={20} className={`flip ${danger ? 'red' : 'faint'}`} /> : null)}</>;
  return onClick ? <button type="button" className={`settings-row ${disabled ? 'disabled' : ''}`} onClick={onClick}>{inner}</button> : <div className={`settings-row ${disabled ? 'disabled' : ''}`}>{inner}</div>;
}

/* ---------------- PR-03 · Settings ---------------- */
export function Settings() {
  const { t } = useT();
  const nav = useNavigate();
  const sheets = useSheets();
  const s = useStore((st) => st);
  const u = me(s);
  const [del, setDel] = useState(false);
  const recruiter = isRecruiterPersona(s);
  const company = myCompany(s);
  const toggle = (k: 'hideFromSearch' | 'includePhoneOnPdf' | 'readReceipts', v: boolean) => {
    setPref(k, v);
    toast(k === 'hideFromSearch' ? (v ? 'toast.privacyOn' : 'toast.privacyOff') : 'toast.settingSaved');
  };
  return (
    <Screen header={<Header back title={t('settings.title')} fallback="/me" />}>
      <div className="pad stack-lg">
        <Group icon={<ShieldCheck size={20} className="teal" />} title={t('settings.verification')}>
          <Row title={<span className="row-sm"><VerifyBadge level={1} />{t('badge.l1')}</span>} desc={<span dir="ltr">{maskPhone('91234567')}</span>} end={<Check size={20} className="green" aria-label={t('a11y.verified')} />} />
          {u.verifiedStudent
            ? <Row title={<span className="row-sm"><VerifyBadge level={2} />{t('badge.l2')}</span>} desc={u.university} end={<Check size={20} className="green" aria-label={t('a11y.verified')} />} />
            : <Row title={<span className="row-sm"><VerifyBadge level={2} />{t('settings.verifyUni')}</span>} desc={<span className="teal">{t('settings.verifyUniDesc')}</span>} onClick={() => nav('/verify/university')} />}
          {recruiter ? <Row title={<span className="row-sm"><Building2 size={16} />{t('badge.l3')}</span>} desc={company?.status === 'approved' ? company.name : t('settings.companyPending')} end={company?.status === 'approved' ? <VerifyBadge level={3} /> : undefined} /> : null}
          {/* National digital ID — greyed "coming soon", never a checkmark. "Notify me" stores who wants it (evidence for the Fund). */}
          <div className="soon-card" style={{ marginBlock: 8 }} aria-disabled="false">
            <span className="soon-dot" /><span className="grow"><span className="bold">{t('badge.thiqa')}</span><br /><span className="xs">{t('thiqa.soonShort')}</span></span>
            <span className="small">{t('act.notifyMe')}</span>
            <Switch checked={s.prefs.thiqaNotify} label={t('act.notifyMe')} onChange={(v) => { setPref('thiqaNotify', v); if (v) { track('thiqa_notify_optin'); toast('toast.notifyOn'); } else toast('toast.settingSaved'); }} />
          </div>
          <Row title={t('badge.title')} onClick={() => sheets.open({ type: 'badges' })} />
        </Group>

        <Group icon={<Lock size={20} className="teal" />} title={t('settings.privacySafety')}>
          <Row title={t('settings.hideDocv')} desc={t('settings.hideDocvDesc')} end={<Switch checked={s.prefs.hideFromSearch} label={t('settings.hideDocv')} onChange={(v) => toggle('hideFromSearch', v)} />} />
          <Row title={t('settings.blocked')} desc={t('settings.blockedN', { n: s.blocked.length })} onClick={() => nav('/settings/blocked')} />
          <Row title={t('settings.download')} desc={t('settings.downloadDesc')} onClick={() => nav('/settings/data')} />
          <Row title={t('settings.phonePdf')} desc={t('settings.phonePdfDesc')} end={<Switch checked={s.prefs.includePhoneOnPdf} label={t('settings.phonePdf')} onChange={(v) => toggle('includePhoneOnPdf', v)} />} />
          <Row title={t('settings.receipts')} desc={t('settings.receiptsDesc')} end={<Switch checked={s.prefs.readReceipts} label={t('settings.receipts')} onChange={(v) => toggle('readReceipts', v)} />} />
        </Group>

        <Group icon={<Globe size={20} className="teal" />} title={t('settings.languageGroup')}>
          <Row title={t('settings.language')} desc={<>English · <span lang="ar">العربية</span></>} onClick={() => nav('/settings/language')} />
          <Row title={t('settings.viewProfile')} desc={t('settings.viewDesc')} end={
            <label className="tag teal lg" style={{ position: 'relative', paddingInlineEnd: 28 }}>
              <select aria-label={t('settings.viewProfile')} value={s.viewProfile} onChange={(e) => { update((d) => { d.viewProfile = e.target.value as ViewProfile; }); toast('toast.settingSaved'); }} style={{ border: 0, background: 'transparent', fontWeight: 700, color: 'inherit', appearance: 'none' }}>
                {(['student', 'job_seeker', 'employee'] as const).map((v) => <option key={v} value={v}>{t(`viewProfile.${v}`)}</option>)}
              </select><ChevronDown size={14} style={{ position: 'absolute', insetInlineEnd: 8 }} />
            </label>} />
        </Group>

        <Group icon={<Bell size={20} className="teal" />} title={t('settings.throttles')}>
          <Row title={t('settings.career')} desc={t('settings.careerDesc')} onClick={() => nav('/settings/career')} />
          <Row title={t('settings.social')} desc={t('settings.socialDesc')} onClick={() => nav('/settings/social')} />
        </Group>

        <Group icon={<Briefcase size={20} className="teal" />} title={t('settings.recruiter')}>
          {!recruiter ? <Row title={t('settings.openRecruiter')} desc={t('settings.openRecruiterDesc')} onClick={() => nav('/recruiter/start')} />
            : company?.status === 'approved' ? <>
              <Row title={t('settings.workspace')} desc={company.name} onClick={() => { setActingAs('company'); nav('/workspace'); }} />
              <Row title={t('settings.actingAs')} end={<Seg value={s.actingAs} onChange={(v) => { setActingAs(v); toast('toast.settingSaved'); }} options={[{ value: 'personal', label: t('compose.personal') }, { value: 'company', label: t('settings.company') }]} />} />
              {s.settings.features.payments ? <Row title={t('pay.plansTitle')} onClick={() => nav('/workspace/plans')} /> : null}
            </> : <Row title={t('settings.companyStatus')} desc={company?.status === 'rejected' ? t('settings.companyRejected') : t('settings.companyPending')} onClick={() => nav('/recruiter/status')} />}
        </Group>

        {/* Student premium is designed but hidden at launch (admin feature switch "payments"). */}
        {s.settings.features.payments && !recruiter ? <Group title={t('pay.plusTitle')}><Row title={t('pay.plusTitle')} desc={t('pay.plusSub')} onClick={() => nav('/plus')} /></Group> : null}

        <Group icon={<Wrench size={20} className="teal" />} title={t('settings.account')}>
          <Row title={t('settings.changePw')} desc={t('settings.changePwDesc')} onClick={() => nav('/settings/password')} />
          <Row title={t('settings.sessions')} desc={t('settings.sessionsDesc')} onClick={() => nav('/settings/sessions')} />
          <Row title={<span className="row-sm"><FileText size={16} />{t('terms.title')}</span>} onClick={() => nav('/terms')} />
          <Row title={<span className="row-sm"><LogOut size={16} />{t('act.signOut')}</span>} onClick={() => { signOut(); nav('/welcome', { replace: true }); }} />
          <Row danger title={t('settings.delete')} desc={t('settings.deleteDesc')} onClick={() => setDel(true)} />
        </Group>
        {__PROTOTYPE__ ? (
          <button type="button" className="link small" style={{ justifySelf: 'center' }} onClick={() => nav('/dev')}>{t('settings.prototypeTools')}</button>
        ) : null}
      </div>
      <DeleteModal open={del} onClose={() => setDel(false)} />
    </Screen>
  );
}

/* ---------------- PR-04 · Delete confirmation (type-to-confirm) ---------------- */
function DeleteModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT();
  const nav = useNavigate();
  const [txt, setTxt] = useState('');
  const word = t('settings.deleteWord');
  return (
    <Modal open={open} onClose={onClose} label={t('settings.deleteTitle')}>
      <div className="stack center">
        <span style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--red-50)', color: 'var(--red)', display: 'grid', placeItems: 'center', justifySelf: 'center' }}><AlertTriangle /></span>
        <h2 className="title">{t('settings.deleteTitle')}</h2>
        <p className="muted small" style={{ margin: 0 }}>{t('settings.deleteBody', { n: RULES.deletionDays })}</p>
        <Button variant="secondary" onClick={() => { onClose(); nav('/settings/data'); }}><Download size={18} />{t('settings.downloadFirst')}</Button>
        <div style={{ textAlign: 'start' }}><TextField label={t('settings.typeToConfirm', { w: word })} value={txt} onChange={setTxt} /></div>
        <div className="row"><Button variant="secondary" block onClick={() => { setTxt(''); onClose(); }}>{t('act.cancel')}</Button>
          <Button variant="danger-fill" block disabled={txt.trim() !== word} onClick={() => { signOut(); nav('/welcome', { replace: true }); }}><Trash2 size={18} />{t('act.delete')}</Button></div>
      </div>
    </Modal>
  );
}

/* ---------------- PR-09 · Career push controls ---------------- */
export function CareerPush() {
  const { t } = useT();
  const s = useStore((st) => st);
  const recruiter = isRecruiterPersona(s);
  const set = (k: string, v: boolean) => { update((d) => { d.prefs.career[k] = v; }); toast('toast.settingSaved'); };
  const locked = (title: string, desc: string) => <Row disabled title={title} desc={desc} end={<Lock size={18} className="faint" aria-label={t('settings.alwaysOn')} />} />;
  return (
    <Screen header={<Header back title={t('settings.career')} fallback="/settings" />}>
      <div className="pad stack-lg">
        <div className="stack-sm"><div className="subtitle">{t('settings.jobAlerts')}</div>
          <Seg value={s.prefs.jobAlerts} onChange={(v) => { setPref('jobAlerts', v); toast('toast.settingSaved'); }} options={[{ value: 'instant', label: t('settings.instant') }, { value: 'daily', label: t('settings.daily') }, { value: 'weekly', label: t('settings.weekly') }]} />
          <div className="xs muted">{t('settings.jobAlertsDesc', { n: RULES.jobMatchPushMin })}</div></div>
        <div className="group">
          {locked(t('settings.n.oppInvite'), t('settings.alwaysOnDesc'))}
          {locked(t('settings.n.interview'), t('settings.alwaysOnDesc'))}
          {locked(t('settings.n.status'), t('settings.n.statusDesc'))}
          <Row title={t('settings.n.docvViews')} desc={t('settings.n.docvViewsDesc')} end={<Switch checked={s.prefs.career.docvViews} label={t('settings.n.docvViews')} onChange={(v) => set('docvViews', v)} />} />
          <Row title={t('settings.n.jobMatch')} desc={t('settings.n.jobMatchDesc', { n: RULES.jobMatchPushMin })} end={<Switch checked={s.prefs.career.jobMatch} label={t('settings.n.jobMatch')} onChange={(v) => set('jobMatch', v)} />} />
          <Row title={t('settings.n.courseEvent')} end={<Switch checked={s.prefs.career.courseEvent} label={t('settings.n.courseEvent')} onChange={(v) => set('courseEvent', v)} />} />
          {recruiter ? <>
            {locked(t('settings.n.company'), t('settings.alwaysOnDesc'))}
            <Row title={t('settings.n.newApplicant')} desc={t('settings.n.newApplicantDesc')} end={<Switch checked={s.prefs.career.newApplicant} label={t('settings.n.newApplicant')} onChange={(v) => set('newApplicant', v)} />} />
          </> : null}
        </div>
        <Row title={t('settings.quiet')} desc={t('settings.quietDesc')} end={<span className="teal bold" dir="ltr">{RULES.quietHours.from} – {RULES.quietHours.to}</span>} />
      </div>
    </Screen>
  );
}

/* ---------------- PR-10 · Social alerts ---------------- */
export function SocialAlerts() {
  const { t } = useT();
  const s = useStore((st) => st);
  const paused = (s.prefs.socialPausedUntil ?? 0) > Date.now();
  const set = (k: string, v: boolean) => { update((d) => { d.prefs.social[k] = v; }); toast('toast.settingSaved'); };
  const keys: { k: string; desc?: string }[] = [
    { k: 'connection' }, { k: 'vouch' }, { k: 'likes', desc: t('settings.s.likesDesc') }, { k: 'comments' }, { k: 'reposts' }, { k: 'mentions' }, { k: 'follower', desc: t('settings.s.followerDesc') },
  ];
  return (
    <Screen header={<Header back title={t('settings.social')} fallback="/settings" />}>
      <div className="pad stack">
        <Button variant={paused ? 'primary' : 'secondary'} onClick={() => { update((d) => { d.prefs.socialPausedUntil = paused ? undefined : Date.now() + 3600_000; }); if (!paused) toast('toast.paused'); }} style={{ justifySelf: 'start' }}>{paused ? t('settings.resume') : t('settings.pause')}</Button>
        <div className="group" style={paused ? { opacity: 0.55 } : undefined}>
          {keys.map(({ k, desc }) => <Row key={k} title={t(`settings.s.${k}`)} desc={desc} end={<Switch checked={!!s.prefs.social[k]} disabled={paused} label={t(`settings.s.${k}`)} onChange={(v) => set(k, v)} />} />)}
        </div>
      </div>
    </Screen>
  );
}

/* ---------------- PR-11 · Change password ---------------- */
export function ChangePassword() {
  const { t } = useT();
  const nav = useNavigate();
  const [cur, setCur] = useState(''); const [pw, setPw] = useState(''); const [confirm, setConfirm] = useState('');
  const [others, setOthers] = useState(true);
  return (
    <Screen header={<Header back title={t('settings.changePw')} fallback="/settings" />} footer={<Button block disabled={!cur || !pwValid(pw, confirm)} onClick={() => { if (others) signOutOthers(); toast('toast.passwordUpdated'); nav(-1); }}>{t('settings.updatePw')}</Button>}>
      <div className="pad stack">
        <div className="stack-sm"><TextField label={t('settings.currentPw')} value={cur} onChange={setCur} toggleShow autoComplete="current-password" />
          <button type="button" className="link small" style={{ justifySelf: 'end' }} onClick={() => nav('/reset')}>{t('settings.forgotCurrent')}</button></div>
        <PasswordFields pw={pw} setPw={setPw} confirm={confirm} setConfirm={setConfirm} newLabels />
        <Checkbox checked={others} onChange={setOthers}>{t('onb.signOutOthers')}</Checkbox>
      </div>
    </Screen>
  );
}

/* ---------------- PR-12 · Active sessions ---------------- */
export function Sessions() {
  const { t, ago } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const q = useLoad('sessions');
  const icon = (d: string) => (/iPhone|Android/.test(d) ? <Smartphone /> : /iPad/.test(d) ? <Tablet /> : <Laptop />);
  return (
    <Screen header={<Header back title={t('settings.sessions')} fallback="/settings" />} footer={<Button variant="danger" block disabled={s.sessions.length <= 1} onClick={() => { signOutOthers(); toast('toast.signedOutAll'); }}>{t('settings.signOutAll')}</Button>}>
      <DataState q={q}>
        <div className="pad stack">
          {s.sessions.map((x) => (
            <div key={x.id} className="card row" style={x.unusual ? { borderColor: 'var(--red)' } : undefined}>
              <span className="state ic" style={{ width: 48, height: 48, padding: 0, display: 'grid', placeItems: 'center', background: 'var(--bg-2)', borderRadius: '50%' }}>{icon(x.device)}</span>
              <div className="grow"><div className="bold">{x.device}</div><div className="small muted">{x.city} · {x.current ? t('settings.activeNow') : ago(x.lastActive)}</div></div>
              {x.current ? <span className="tag green">{t('settings.thisDevice')}</span> : (
                <div className="stack-sm" style={{ justifyItems: 'end' }}>
                  {x.unusual ? <span className="tag red">{t('settings.notYou')}</span> : null}
                  <button type="button" className="link small red" style={{ minHeight: 32 }} onClick={() => { signOutSession(x.id); toast('toast.signedOut', { device: x.device }); if (x.unusual) nav('/settings/password'); }}>{t('act.signOut')}</button>
                </div>
              )}
            </div>
          ))}
          <p className="xs muted" style={{ margin: 0 }}>{t('settings.sessionNote', { n: RULES.signin.sessionDays })}</p>
        </div>
      </DataState>
    </Screen>
  );
}

/* ---------------- Blocked accounts ---------------- */
export function Blocked() {
  const { t, date } = useT();
  const s = useStore((st) => st);
  return (
    <Screen header={<Header back title={t('settings.blocked')} fallback="/settings" />}>
      <p className="pad small muted" style={{ margin: 0 }}>{t('settings.blockedExplain')}</p>
      {s.blocked.length === 0 ? <div className="state"><span className="ic"><UserX /></span><h3>{t('settings.noBlocked')}</h3></div> : (
        <div>{s.blocked.map((id) => { const u = userById(s, id); return u ? (
          <div key={id} className="list-row"><Avatar user={u} size={44} badge={false} /><div className="grow"><div className="bold">{fullName(u)}</div>{s.blockedAt?.[id] ? <div className="xs muted">{t('settings.blockedOn', { d: date(s.blockedAt[id]) })}</div> : null}</div><Button size="sm" variant="secondary" onClick={() => { unblockUser(id); toast('block.unblocked', { name: u.firstName }); }}>{t('act.unblock')}</Button></div>
        ) : null; })}</div>
      )}
    </Screen>
  );
}

/* ---------------- PR-14 · Language ---------------- */
export function LanguageScreen() {
  const { t } = useT();
  const lang = useStore((s) => s.lang);
  return (
    <Screen header={<Header back title={t('settings.language')} fallback="/settings" />}>
      <div className="pad stack">
        <div role="radiogroup" className="stack-sm" aria-label={t('settings.language')}>
          {(['en', 'ar'] as const).map((l) => (
            <button key={l} type="button" role="radio" aria-checked={lang === l} className={`choice ${lang === l ? 'on' : ''}`} onClick={() => { if (l !== lang) { setLang(l); toast('toast.languageChanged'); } }}>
              <span className={`radio-dot ${lang === l ? 'on' : ''}`} />
              <span className="grow"><span className="bold" lang={l}>{l === 'en' ? 'English' : 'العربية'}</span><br /><span className="small muted">{l === 'en' ? 'English' : 'Arabic'}</span></span>
            </button>
          ))}
        </div>
        <div className="notice-grey">{t('settings.rtlNote')}</div>
      </div>
    </Screen>
  );
}

/* ---------------- PR-15 · Download my data ---------------- */
export function DownloadData() {
  const { t } = useT();
  const nav = useNavigate();
  const requested = useStore((s) => s.dataRequestedAt);
  return (
    <Screen header={<Header back title={t('settings.download')} fallback="/settings" />}
      footer={<Button block disabled={!!requested} onClick={() => { update((d) => { d.dataRequestedAt = new Date().toISOString(); }); toast('toast.dataRequested'); nav(-1); }}>{requested ? t('settings.dataRequested') : t('settings.requestData')}</Button>}>
      <div className="pad stack-lg">
        <div><h2 className="subtitle">{t('settings.dataTitle')}</h2><div className="overline mt-8">{t('settings.included')}</div></div>
        <ul className="check-list">
          {(['d1', 'd2', 'd3', 'd4', 'd5'] as const).map((k) => <li key={k}><Check size={18} className="green" aria-hidden />{t(`settings.${k}`)}</li>)}
        </ul>
        <div className="notice-grey">{t('settings.dataTime')}</div>
      </div>
    </Screen>
  );
}

export const _companyVerified = companyVerified;
