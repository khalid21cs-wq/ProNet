import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Info, Flag, Check } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useT } from '@/i18n';
import { toast, update, useStore } from '@/store/store';
import { badgeLevel, fullName, isConnected, me, pendingSentTo, userById } from '@/lib/selectors';
import { RULES } from '@/lib/rules';
import { track } from '@/lib/analytics';
import type { Relationship, ReportReason, ReportTarget } from '@/types';
import { Button, Checkbox, Chip, Chips, Notice, Switch, TextField } from './ui';
import { Avatar, VerifyBadge } from './Avatar';
import { blockUser, follow, sendConnectionRequest, submitReport } from '@/store/actions';

function Portal({ children }: { children: ReactNode }) {
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => { setEl(document.getElementById('overlay-root')); }, []);
  return el ? createPortal(children, el) : null;
}

export function Sheet({ open, onClose, title, children, footer, label }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; footer?: ReactNode; label?: string }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <Portal>
      <div className="overlay" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label ?? (typeof title === 'string' ? title : undefined)}>
        <div className="handle" aria-hidden />
        {title ? <div className="sheet-title">{title}</div> : null}
        <div className="sheet-body">{children}</div>
        {footer ? <div className="footer plain">{footer}</div> : null}
      </div>
    </Portal>
  );
}

export function Modal({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
  if (!open) return null;
  return (
    <Portal>
      <div className="overlay" onClick={onClose} />
      <div className="modal" role="alertdialog" aria-modal="true" aria-label={label}>{children}</div>
    </Portal>
  );
}

export function Toast() {
  const { t } = useT();
  const tst = useStore((s) => s.toast);
  const [visible, setVisible] = useState<number | null>(null);
  useEffect(() => {
    if (!tst) return;
    setVisible(tst.id);
    const id = setTimeout(() => setVisible(null), 2600);
    return () => clearTimeout(id);
  }, [tst]);
  if (!tst || visible !== tst.id) return null;
  return (
    <Portal>
      <div className={`toast ${tst.tone === 'error' ? 'error' : ''}`} role="status" aria-live="polite">
        {tst.tone === 'error' ? <Info size={18} /> : <CheckCircle2 size={18} />}{t(tst.key, tst.vars)}
      </div>
    </Portal>
  );
}

/* ---------------- Global sheets: report, block, connect (NW-03), badge explainer ---------------- */
type SheetReq =
  | { type: 'report'; target: ReportTarget; id: string; preview?: string }
  | { type: 'block'; userId: string; after?: () => void }
  | { type: 'connect'; userId: string }
  | { type: 'badges'; userId?: string };

const Ctx = createContext<{ open: (r: SheetReq) => void }>({ open: () => {} });
export const useSheets = () => useContext(Ctx);

export function GlobalSheets({ children }: { children: ReactNode }) {
  const [req, setReq] = useState<SheetReq | null>(null);
  const close = () => setReq(null);
  const loc = useLocation();
  useEffect(() => { setReq(null); }, [loc.pathname]); // never leave a sheet open on another screen
  return (
    <Ctx.Provider value={{ open: setReq }}>
      {children}
      {req?.type === 'report' ? <ReportSheet req={req} onClose={close} /> : null}
      {req?.type === 'block' ? <BlockModal req={req} onClose={close} onReport={() => setReq({ type: 'report', target: 'person', id: req.userId })} /> : null}
      {req?.type === 'connect' ? <ConnectSheet userId={req.userId} onClose={close} /> : null}
      {req?.type === 'badges' ? <BadgeExplainer userId={req.userId} onClose={close} /> : null}
    </Ctx.Provider>
  );
}

const REASONS: ReportReason[] = ['fake', 'scam', 'harassment', 'hate', 'sexual', 'spam', 'other'];

function ReportSheet({ req, onClose }: { req: Extract<SheetReq, { type: 'report' }>; onClose: () => void }) {
  const { t } = useT();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState('');
  const canSend = reason && (reason !== 'other' || note.trim().length > 0);
  return (
    <Sheet open onClose={onClose} title={t('report.title', { what: t(`report.what.${req.target}`) })}
      footer={<Button block variant="danger-fill" disabled={!canSend} onClick={() => { submitReport(req.target, req.id, reason!, note, req.preview); toast('toast.reported'); onClose(); }}>{t('report.send')}</Button>}>
      <div className="stack">
        <p className="muted small" style={{ margin: 0 }}>{t('report.why')}</p>
        <div role="radiogroup" className="radio-list">
          {REASONS.map((r) => (
            <button key={r} type="button" role="radio" aria-checked={reason === r} className={`radio-row ${reason === r ? 'on' : ''}`} onClick={() => setReason(r)}>
              <span className={`radio-dot ${reason === r ? 'on' : ''}`} />{t(`report.reasons.${r}`)}
            </button>
          ))}
        </div>
        {/* Note is optional, except for "Other" where we need to know what happened (approved spec). */}
        <TextField label={reason === 'other' ? t('report.note') : t('report.noteOptional')} placeholder={t('report.notePh')} value={note} onChange={setNote} multiline rows={2} max={500} />
        <p className="xs muted" style={{ margin: 0 }}>{t('report.private')}</p>
      </div>
    </Sheet>
  );
}

/** SAFE-02 · Block confirmation: exactly what blocking does + optional "Also report". */
function BlockModal({ req, onClose, onReport }: { req: Extract<SheetReq, { type: 'block' }>; onClose: () => void; onReport: () => void }) {
  const { t } = useT();
  const u = useStore((s) => userById(s, req.userId));
  const name = fullName(u);
  const [alsoReport, setAlsoReport] = useState(false);
  return (
    <Modal open onClose={onClose} label={t('block.title', { name })}>
      <div className="stack" style={{ justifyItems: 'center', textAlign: 'center' }}>
        <Avatar user={u} size={72} />
        <h2 className="title">{t('block.title', { name })}</h2>
        <ul className="check-list">
          {(['b1', 'b2', 'b3'] as const).map((k) => <li key={k}><Check size={18} aria-hidden />{t(`block.${k}`)}</li>)}
        </ul>
        <div style={{ justifySelf: 'stretch', textAlign: 'start' }}><Checkbox checked={alsoReport} onChange={setAlsoReport}>{t('block.alsoReport')}</Checkbox></div>
        <div className="row" style={{ justifySelf: 'stretch' }}><Button variant="secondary" block onClick={onClose}>{t('act.cancel')}</Button>
          <Button variant="danger-fill" block onClick={() => { blockUser(req.userId); toast('block.done', { name }); if (alsoReport) onReport(); else { onClose(); req.after?.(); } }}>{t('act.block')}</Button></div>
        <p className="xs muted" style={{ margin: 0 }}>{t('block.undo')}</p>
      </div>
    </Modal>
  );
}

const REL: Relationship[] = ['professor', 'classmate', 'colleague', 'mentor', 'client', 'other'];

/** NW-03 · Connect request: relationship + required note (10–300 chars) + quick templates. */
function ConnectSheet({ userId, onClose }: { userId: string; onClose: () => void }) {
  const { t } = useT();
  const nav = useNavigate();
  const u = useStore((s) => userById(s, userId));
  const already = useStore((s) => isConnected(s, userId) || pendingSentTo(s, userId));
  const ignoredUntil = useStore((s) => s.ignoredUntil[userId]);
  const [rel, setRel] = useState<Relationship | null>(null);
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);
  if (!u) return null;
  const templates = [t('connect.tpl1', { name: u.firstName }), t('connect.tpl2'), t('connect.tpl3')];
  const len = note.trim().length;
  const valid = rel && len >= RULES.connect.noteMin && len <= RULES.connect.noteMax;
  const cooling = ignoredUntil && ignoredUntil > Date.now();
  return (
    <Sheet open onClose={onClose} title={t('connect.title2', { name: u.firstName })}
      footer={<>
        <Button block disabled={!valid || !!cooling || already} onClick={() => {
          const r = sendConnectionRequest(userId, rel!, note.trim());
          if (!r.ok) { setErr(t(`connect.err.${r.error}`)); return; }
          track('connection_requested'); toast('toast.requestSent'); onClose();
        }}>{t('connect.send')}</Button>
        <Button variant="ghost" block onClick={() => { follow(userId); toast('toast.followed', { name: u.firstName }); onClose(); nav(`/u/${u.username}`); }}>{t('connect.justFollow')}</Button>
      </>}>
      <div className="stack">
        <p className="muted" style={{ margin: 0 }}>{t('connect.explain')}</p>
        {cooling ? <Notice tone="amber" icon={<Info size={18} />}>{t('connect.err.cooldown')}</Notice> : null}
        <div>
          <div className="label mb-8">{t('connect.how')}</div>
          <Chips wrap tight label={t('connect.how')}>
            {REL.map((r) => <Chip key={r} on={rel === r} onClick={() => setRel(r)}>{t(`rel.${r}`)}</Chip>)}
          </Chips>
          <div className="hint mt-8">{t('connect.circleHint')}</div>
        </div>
        <div>
          <div className="label mb-8">{t('connect.noteReq')}</div>
          {/* The note stays required, but quick templates fill it in one tap */}
          <div className="hscroll tight" style={{ paddingInline: 0, marginBottom: 8 }} role="list" aria-label={t('connect.templates')}>
            {templates.map((tp) => <button key={tp} type="button" role="listitem" className={`chip sm ${note === tp ? 'on' : ''}`} style={{ maxWidth: 240 }} onClick={() => setNote(tp)}><span className="ellipsis">{tp}</span></button>)}
          </div>
          <TextField label={t('connect.note')} hideLabel value={note} onChange={(v) => { setNote(v); setErr(null); }} multiline rows={3}
            max={RULES.connect.noteMax} placeholder={t('connect.notePh')}
            error={err ?? (len > 0 && len < RULES.connect.noteMin ? t('connect.tooShort', { n: RULES.connect.noteMin }) : null)} />
        </div>
      </div>
    </Sheet>
  );
}

/** BADGE-01 · Opens from any badge. Shows the 3 active levels + which one this person has.
 *  The 4th level (national digital ID) is greyed "coming soon" — never shown as active in v1. */
function BadgeExplainer({ userId, onClose }: { userId?: string; onClose: () => void }) {
  const { t } = useT();
  const s = useStore((st) => st);
  const notify = s.prefs.thiqaNotify;
  const u = userId ? userById(s, userId) : me(s);
  const level = badgeLevel(s, u ?? undefined);
  return (
    <Sheet open onClose={onClose} title={t('badge.sheetTitle')} footer={<Button variant="secondary" block onClick={onClose}>{t('badge.gotIt')}</Button>}>
      <div className="stack">
        {u ? <div className="teal bold" style={{ marginTop: -8 }}>{t('badge.isLevel', { name: u.firstName, level: t(`badge.l${level}`) })}</div> : null}
        {([1, 2, 3] as const).map((l) => (
          <div key={l} className={`row badge-level ${l === level ? 'current' : ''}`} style={{ alignItems: 'flex-start' }}>
            <VerifyBadge level={l} size={30} />
            <div className="grow"><div className="bold">{t(`badge.l${l}`)}</div><div className="small muted">{t(`badge.l${l}s`)}</div></div>
            {l === level ? <span className="tag teal">{t('a11y.selected')}</span> : null}
          </div>
        ))}
        <div className="soon-card" aria-disabled="true">
          <span className="soon-dot" />
          <span className="grow"><span className="bold">{t('badge.thiqa')}</span><br /><span className="xs">{t('badge.thiqaD')}</span></span>
          <span className="tag">{t('badge.thiqaSoon')}</span>
        </div>
        <div className="between card soft">
          <div className="small">{t('thiqa.notifyHint')}</div>
          <Switch checked={notify} label={t('act.notifyMe')} onChange={(v) => {
            update((d) => { d.prefs.thiqaNotify = v; }); if (v) { track('thiqa_notify_optin'); toast('toast.notifyOn'); }
          }} />
        </div>
      </div>
    </Sheet>
  );
}

export function ReportButtonRow({ onClick, label }: { onClick: () => void; label: string }) {
  return <button type="button" className="menu-row red" onClick={onClick}><Flag size={20} />{label}</button>;
}
