import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CalendarCheck, CheckCheck, ChevronRight, FileText, Image as ImageIcon, Lock, Mic, MoreHorizontal, PenSquare, Plus, Search, Send, Video, X, Link2, Play, CalendarPlus, Inbox as InboxIcon, BellOff } from 'lucide-react';
import { useT } from '@/i18n';
import { toast, update, useStore } from '@/store/store';
import { canMessage, companyById, companyVerified, connectionOf, fullName, isConnected, isRecruiterPersona, me, meId, myChats, myConnections, userById } from '@/lib/selectors';
import { RULES } from '@/lib/rules';
import { matches } from '@/lib/search';
import { acceptOppInvite, declineOppInvite, ensureChat, markChatRead, offerSlots, pickSlot, sendMessage } from '@/store/actions';
import type { Chat, Message } from '@/types';
import { Avatar, CompanyLogo, Name } from '@/components/Avatar';
import { DataState, useLoad } from '@/components/DataState';
import { Header, Screen, TabScreen } from '@/components/Layout';
import { Button, Chip, Chips, IconButton, Notice, TextField } from '@/components/ui';
import { Sheet, useSheets } from '@/components/Overlays';

type InboxFilter = 'all' | 'opportunity' | 'peer' | 'other';

function useRoleTag() {
  const { t } = useT();
  const s = useStore((st) => st);
  return (userId: string) => {
    const u = userById(s, userId);
    const conn = connectionOf(s, userId);
    if (u?.companyId) return t('msg.recruiterAt', { c: companyById(s, u.companyId)?.name ?? '' });
    if (conn) return t(`rel.${conn.relationship}`);
    return t('msg.other');
  };
}

function preview(t: (k: string, v?: Record<string, string | number>) => string, m?: Message) {
  if (!m) return t('msg.noMessages');
  const p = m.kind === 'text' ? m.text : m.kind === 'file' ? t('msg.sharedFile') : m.kind === 'voice' ? t('msg.voice', { s: `0:${String(m.seconds ?? 0).padStart(2, '0')}` }) : m.kind === 'slots' ? t('msg.slotsPreview') : m.kind === 'docv' ? t('msg.docvShared') : t('msg.photo');
  return m.fromMe ? t('msg.you', { m: p ?? '' }) : p;
}

/* ---------------- MS-01 · Inbox ---------------- */
export function Inbox() {
  const { t, ago } = useT();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const s = useStore((st) => st);
  const roleTag = useRoleTag();
  const [f, setF] = useState<InboxFilter>('all');
  const q = useLoad(`inbox-${f}`);
  const pending = s.oppInvites.filter((i) => i.state === 'pending');
  const chats = myChats(s).filter((c) => !s.blocked.includes(c.withId) && (f === 'all' || c.kind === f))
    .sort((a, b) => (b.messages.at(-1)?.at ?? '').localeCompare(a.messages.at(-1)?.at ?? ''));
  const invite = s.oppInvites.find((i) => i.id === params.get('invite') && i.state === 'pending');
  return (
    <TabScreen placeholder={t('search.messages')} extra={<button type="button" className="fab" aria-label={t('msg.new')} onClick={() => nav('/messages/new')}><PenSquare /></button>}>
      <Chips>{(['all', 'opportunity', 'peer', 'other'] as InboxFilter[]).map((k) => <Chip key={k} on={f === k} onClick={() => setF(k)}>{t(`msg.f.${k}`)}</Chip>)}</Chips>
      {pending.length && !isRecruiterPersona(s) ? (
        <>
          <div className="overline pad-x">{t('msg.activeInvites')}</div>
          <div className="hscroll" style={{ paddingTop: 8 }}>
            {pending.map((i) => {
              const co = companyById(s, i.companyId);
              return (
                <button key={i.id} type="button" className="inv-card" onClick={() => setParams({ invite: i.id })}>
                  <CompanyLogo company={co} size={48} badge={false} />
                  <div className="grow" style={{ minWidth: 0 }}><div className="bold">{co?.name}</div><div className="small teal ellipsis">{i.jobTitle}</div></div>
                  <ChevronRight className="teal flip" />
                </button>
              );
            })}
          </div>
        </>
      ) : null}
      <DataState q={q} empty={chats.length === 0} emptyIcon={<InboxIcon />} emptyTitle={t(f === 'all' ? 'msg.emptyAllTitle' : 'msg.emptyTitle')} emptyBody={t(f === 'all' ? 'msg.emptyAllBody' : 'msg.emptyBody')}
        emptyAction={f === 'all' ? <Button size="md" onClick={() => nav('/network/suggested')}>{t('msg.findPeople')}</Button> : undefined} offlineNote={t('states.offlineQueue')}>
        {chats.map((c) => {
          const u = userById(s, c.withId);
          const last = c.messages.at(-1);
          return (
            <button key={c.id} type="button" className="chat-row" onClick={() => nav(`/chat/${c.id}`)}>
              <Avatar user={u} size={56} />
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="between"><Name user={u} /><span className={`xs ${c.unread ? 'teal bold' : 'muted'}`}>{last ? ago(last.at) : ''}</span></div>
                <span className="tag" style={{ marginTop: 2 }}>{roleTag(c.withId)}</span>
                <div className="between" style={{ marginTop: 4 }}><span className={`small ellipsis ${c.unread ? 'bold' : 'muted'}`} dir="auto">{preview(t, last)}</span>
                  {c.unread ? <span className="count-badge" style={{ position: 'static', background: 'var(--teal)', border: 0 }}>{c.unread}</span> : null}</div>
              </div>
            </button>
          );
        })}
      </DataState>
      {invite ? <InvitePreview id={invite.id} onClose={() => setParams({})} /> : null}
    </TabScreen>
  );
}

/* ---------------- MS-02 · Opportunity invitation preview (before any chat opens) ---------------- */
function InvitePreview({ id, onClose }: { id: string; onClose: () => void }) {
  const { t, date } = useT();
  const nav = useNavigate();
  const sheets = useSheets();
  const s = useStore((st) => st);
  const inv = s.oppInvites.find((i) => i.id === id)!;
  const co = companyById(s, inv.companyId);
  return (
    <Sheet open onClose={onClose} label={inv.jobTitle} footer={<>
      <Button block onClick={() => { const cid = acceptOppInvite(inv.id); onClose(); nav(`/chat/${cid}`); }}>{t('msg.acceptOpen')}</Button>
      <Button variant="secondary" block onClick={() => { declineOppInvite(inv.id); onClose(); }}>{t('msg.declinePolitely')}</Button>
    </>}>
      <div className="stack">
        <div className="row"><CompanyLogo company={co} size={64} /><div><div className="bold">{co?.name}</div><div className="muted">{t('msg.invitesYou')}</div></div></div>
        <h2 className="title-lg">{inv.jobTitle}</h2>
        <div className="fact-grid">
          <div className="fact"><div className="k">{t('msg.stipend')}</div><div className="v">{inv.pay}</div></div>
          <div className="fact"><div className="k">{t('opp.duration')}</div><div className="v">{inv.duration}</div></div>
          <div className="fact"><div className="k">{t('msg.interview')}</div><div className="v">{inv.interview}</div></div>
          <div className="fact"><div className="k">{t('msg.respondBy')}</div><div className="v">{date(inv.respondBy, { weekday: 'short', day: 'numeric', month: 'short' })}</div></div>
        </div>
        <section><h3 className="subtitle">{t('msg.requirements')}</h3><ul style={{ margin: '6px 0 0', paddingInlineStart: 20 }}>{inv.requirements.map((r) => <li key={r}>{r}</li>)}</ul></section>
        <p className="xs muted" style={{ margin: 0 }}>{t('msg.inviteNote')}</p>
        <button type="button" className="link small red" onClick={() => { onClose(); sheets.open({ type: 'report', target: 'job', id: inv.id, preview: inv.jobTitle }); }}>⚑ {t('act.report')}</button>
      </div>
    </Sheet>
  );
}

/* ---------------- MS-03 · Chat ---------------- */
export function ChatScreen() {
  const { id } = useParams();
  const { t, time, dayTime } = useT();
  const nav = useNavigate();
  const sheets = useSheets();
  const s = useStore((st) => st);
  const chat = s.chats.find((c) => c.id === id);
  const roleTag = useRoleTag();
  const [text, setText] = useState('');
  const [attach, setAttach] = useState(false);
  const [menu, setMenu] = useState(false);
  const [slotsOpen, setSlotsOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const q = useLoad(`chat-${id}`, 250);
  useEffect(() => { if (chat?.unread) markChatRead(chat.id); }, [chat?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [chat?.messages.length, q.status]);
  if (!chat) return <Screen header={<Header back />}><DataState q={q} empty><span /></DataState></Screen>;
  const u = userById(s, chat.withId)!;
  const allowed = canMessage(s, chat.withId);
  const recruiterMe = isRecruiterPersona(s) && companyVerified(s);
  const send = (m: Omit<Message, 'id' | 'at' | 'fromMe'>) => {
    const r = sendMessage(chat.id, m);
    if (!r.ok) { setErr(t(`msg.err.${r.error}`)); return false; }
    setErr(null); return true;
  };
  return (
    <Screen header={
      <header className="header wide" style={{ gridTemplateColumns: '48px 1fr auto' }}>
        <IconButton label={t('nav.back')} onClick={() => nav(-1)}><span className="flip">←</span></IconButton>
        <button type="button" className="row" style={{ textAlign: 'start', minWidth: 0 }} onClick={() => nav(`/u/${u.username}`)}>
          <Avatar user={u} size={40} />
          <div style={{ minWidth: 0 }}><div className="ellipsis"><Name user={u} /></div><div className="xs muted ellipsis">{roleTag(u.id)}</div></div>
        </button>
        <IconButton label={t('nav.more')} onClick={() => setMenu(true)}><MoreHorizontal /></IconButton>
      </header>}
      footer={allowed ? (
        <div className="stack-sm" style={{ margin: -4 }}>
          {err ? <div className="hint error">{err}</div> : null}
          <div className="row">
            <IconButton label={t('msg.attach')} style={{ background: 'var(--bg-2)' }} onClick={() => setAttach(true)}><Plus /></IconButton>
            <div className="input grow" style={{ minHeight: 44, borderRadius: 22, background: 'var(--bg-2)', borderColor: 'transparent' }}>
              <input aria-label={t('msg.placeholder')} placeholder={t('msg.placeholder')} value={text} onChange={(e) => setText(e.target.value)} dir="auto" style={{ padding: '10px 0' }}
                onKeyDown={(e) => { if (e.key === 'Enter' && text.trim()) { if (send({ kind: 'text', text: text.trim() })) setText(''); } }} />
            </div>
            <button type="button" className="round-dark" aria-label={t('act.send')} style={{ background: 'var(--teal)' }} disabled={!text.trim()} onClick={() => { if (send({ kind: 'text', text: text.trim() })) setText(''); }}><Send size={20} className="flip" /></button>
          </div>
        </div>
      ) : (
        <div className="stack-sm"><Notice tone="blue" icon={<Lock size={18} />}>{t('msg.connectToMessage')}</Notice><Button block onClick={() => sheets.open({ type: 'connect', userId: u.id })}>{t('act.connect')}</Button></div>
      )}>
      <DataState q={q}>
        <div className="center" style={{ padding: '10px 16px' }}><span className="tag lg"><Lock size={14} />{t('msg.private', { name: u.firstName })}</span></div>
        <div className="center xs muted" style={{ padding: 6 }}>{t('time.today')}</div>
        {chat.messages.map((m) => (
          <div key={m.id} className={`bubble-row ${m.fromMe ? 'me' : ''}`}>
            {m.kind === 'slots' && m.slots ? (
              <div className="card" style={{ width: '82%', padding: 14 }}>
                <div className="overline">{t('msg.slotsTitle')}</div>
                <div className="bold" style={{ marginBottom: 8 }}>{t('msg.slotsJob', { j: m.slots.jobTitle, n: m.slots.minutes })}</div>
                <div className="stack-sm" role="radiogroup">
                  {m.slots.slots.map((sl, i) => (
                    <button key={sl} type="button" role="radio" aria-checked={m.slots!.picked === i} className={`slot ${m.slots!.picked === i ? 'on' : ''}`} disabled={m.fromMe || m.slots!.picked !== undefined} onClick={() => pickSlot(chat.id, m.id, i)}>
                      {dayTime(sl)}{m.slots!.picked === i ? <CalendarCheck size={18} /> : null}
                    </button>
                  ))}
                </div>
                {m.slots.picked !== undefined ? (
                  <div className="stack-sm mt-8">
                    <div className="small green bold">{t('msg.booked')}</div>
                    <div className="xs muted">{t('msg.reminder', { n: RULES.slots.reminderMinutes })}</div>
                    {m.slots.link ? <a className="link small" href={m.slots.link} target="_blank" rel="noreferrer"><Link2 size={14} />{t('msg.joinLink')}</a> : null}
                    <button type="button" className="link small" onClick={() => toast('toast.calendar')}><CalendarPlus size={14} />{t('opp.addCal')}</button>
                  </div>
                ) : <div className="xs muted mt-8">{m.fromMe ? t('msg.waitingPick') : t('msg.pickOne')}</div>}
              </div>
            ) : (
              <div className="bubble">
                {m.kind === 'text' ? <span dir="auto">{m.text}</span> : null}
                {m.kind === 'file' ? <span className="row-sm"><FileText size={18} />{m.fileName}</span> : null}
                {m.kind === 'image' ? <span className="row-sm"><ImageIcon size={18} />{t('msg.photo')}</span> : null}
                {m.kind === 'docv' ? <span className="row-sm"><FileText size={18} />{t('msg.docvShared')}</span> : null}
                {m.kind === 'voice' ? <span className="voice"><Play size={18} /><span className="wave" />0:{String(m.seconds ?? 0).padStart(2, '0')}</span> : null}
                <div className="meta">{time(m.at)}{m.fromMe && s.prefs.readReceipts ? <CheckCheck size={14} aria-label={m.read ? t('msg.read') : t('msg.sent')} /> : null}</div>
              </div>
            )}
          </div>
        ))}
        <div ref={endRef} style={{ height: 8 }} />
      </DataState>
      <Sheet open={attach} onClose={() => setAttach(false)} title={t('msg.attach')}>
        <button type="button" className="menu-row" onClick={() => { send({ kind: 'docv' }); setAttach(false); }}><FileText size={20} />{t('msg.shareDocv')}</button>
        <button type="button" className="menu-row" onClick={() => { send({ kind: 'image' }); setAttach(false); }}><ImageIcon size={20} />{t('msg.photo')}</button>
        <button type="button" className="menu-row" onClick={() => { send({ kind: 'file', fileName: 'Portfolio.pdf' }); setAttach(false); }}><FileText size={20} />{t('msg.file', { n: RULES.message.pdfMb })}</button>
        <button type="button" className="menu-row" onClick={() => { send({ kind: 'voice', seconds: 18 }); setAttach(false); }}><Mic size={20} />{t('msg.voiceNote', { n: RULES.message.voiceSeconds / 60 })}</button>
        {recruiterMe ? <button type="button" className="menu-row" onClick={() => { setAttach(false); setSlotsOpen(true); }}><CalendarCheck size={20} />{t('msg.offerSlots')}</button> : null}
      </Sheet>
      {slotsOpen ? <OfferSlots chat={chat} onClose={() => setSlotsOpen(false)} /> : null}
      <Sheet open={menu} onClose={() => setMenu(false)} label={t('nav.more')}>
        <button type="button" className="menu-row" onClick={() => { setMenu(false); nav(`/u/${u.username}`); }}><Video size={20} />{t('msg.viewProfile')}</button>
        <button type="button" className="menu-row" onClick={() => { update((d) => { const c = d.chats.find((x) => x.id === chat.id); if (c) c.muted = !c.muted; }); setMenu(false); toast(chat.muted ? 'msg.unmuted' : 'msg.muted'); }}><BellOff size={20} />{chat.muted ? t('msg.unmute') : t('msg.mute')}</button>
        <div className="xs muted" style={{ padding: '8px 4px' }}>{s.prefs.readReceipts ? t('msg.receiptsOn') : t('msg.receiptsOff')}</div>
        <button type="button" className="menu-row red" onClick={() => { setMenu(false); sheets.open({ type: 'report', target: 'message', id: chat.id, preview: chat.messages.at(-1)?.text }); }}>⚑ {t('act.report')}</button>
        <button type="button" className="menu-row red" onClick={() => { setMenu(false); sheets.open({ type: 'block', userId: u.id, after: () => nav('/messages') }); }}>⊘ {t('act.block')}</button>
      </Sheet>
    </Screen>
  );
}

/** Recruiter offers 1–5 slots; candidate picks one; both get a reminder 1 hour before. Video link pasted by the recruiter. */
function OfferSlots({ chat, onClose }: { chat: Chat; onClose: () => void }) {
  const { t } = useT();
  const s = useStore((st) => st);
  const jobs = s.jobs.filter((j) => j.companyId === me(s).companyId);
  const [job, setJob] = useState(jobs[0]?.title ?? '');
  const [slots, setSlots] = useState<string[]>([new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 16)]);
  const [link, setLink] = useState('');
  return (
    <Sheet open onClose={onClose} title={t('msg.offerSlots')} footer={<Button block disabled={!slots.filter(Boolean).length || !link} onClick={() => { offerSlots(chat.id, job, slots.filter(Boolean).map((x) => new Date(x).toISOString()), link); onClose(); }}>{t('msg.sendSlots')}</Button>}>
      <div className="stack">
        <div className="field"><label>{t('msg.forJob')}</label><div className="input"><select value={job} onChange={(e) => setJob(e.target.value)}>{jobs.map((j) => <option key={j.id}>{j.title}</option>)}</select></div></div>
        {slots.map((sl, i) => (
          <div key={i} className="row"><div className="grow"><TextField type="datetime-local" label={t('msg.slotN', { n: i + 1 })} value={sl} onChange={(v) => setSlots(slots.map((x, k) => (k === i ? v : x)))} /></div>
            {slots.length > 1 ? <IconButton label={t('act.remove')} onClick={() => setSlots(slots.filter((_, k) => k !== i))}><X size={18} /></IconButton> : null}</div>
        ))}
        {slots.length < RULES.slots.max ? <Button variant="outline" size="md" onClick={() => setSlots([...slots, ''])}><Plus size={16} />{t('msg.addSlot', { n: RULES.slots.max })}</Button> : null}
        <TextField label={t('msg.videoLink')} value={link} onChange={setLink} placeholder="https://" dir="ltr" hint={t('msg.videoLinkHint')} />
      </div>
    </Sheet>
  );
}

/* ---------------- MS-04 · New message (restricted) ---------------- */
export function NewMessage() {
  const { t } = useT();
  const nav = useNavigate();
  const sheets = useSheets();
  const s = useStore((st) => st);
  const [qtext, setQ] = useState('');
  const conns = myConnections(s).map((c) => userById(s, c.userId)!).filter((u) => matches(qtext, u.firstName, u.lastName, u.username, u.nameAlt));
  const recruiters = s.users.filter((u) => u.companyId && !isConnected(s, u.id) && u.id !== meId(s) && canMessage(s, u.id) && matches(qtext, u.firstName, u.lastName, u.username));
  const others = s.users.filter((u) => u.id !== meId(s) && !isConnected(s, u.id) && !canMessage(s, u.id) && !s.blocked.includes(u.id) && !u.hideFromSearch && qtext.length > 0 && matches(qtext, u.firstName, u.lastName, u.username, u.nameAlt));
  const othersShown = qtext ? others : s.users.filter((u) => u.id !== meId(s) && !isConnected(s, u.id) && !canMessage(s, u.id) && !s.blocked.includes(u.id) && !u.hideFromSearch).slice(0, 2);
  const row = (uid: string, sub: string) => {
    const u = userById(s, uid)!;
    return <button key={uid} type="button" className="list-row tap no-line" onClick={() => nav(`/chat/${ensureChat(uid, u.companyId ? 'opportunity' : 'peer')}`, { replace: true })}><Avatar user={u} size={48} /><div className="grow"><Name user={u} /><div className="small muted">{sub}</div></div></button>;
  };
  return (
    <Screen header={<Header close title={t('msg.new')} />}>
      <div className="pad"><div className="searchbox"><Search size={18} /><input autoFocus aria-label={t('msg.to')} placeholder={t('msg.to')} value={qtext} onChange={(e) => setQ(e.target.value)} dir="auto" /></div></div>
      <div className="overline pad-x">{t('msg.connections')}</div>
      {conns.map((u) => row(u.id, t(`rel.${connectionOf(s, u.id)!.relationship}`)))}
      {recruiters.length ? <><div className="overline pad-x" style={{ paddingTop: 12 }}>{t('msg.recruiters')}</div>{recruiters.map((u) => row(u.id, companyById(s, u.companyId!)?.name ?? ''))}</> : null}
      <div className="overline pad-x" style={{ paddingTop: 12 }}>{t('msg.others')}</div>
      {othersShown.map((u) => (
        <div key={u.id} className="list-row" style={{ opacity: 0.65 }}>
          <Avatar user={u} size={48} badge={false} /><div className="grow"><div className="bold">{fullName(u)}</div><div className="small muted">{u.headline}</div></div>
          <Button size="sm" variant="outline" onClick={() => sheets.open({ type: 'connect', userId: u.id })}>{t('act.connect')}</Button>
        </div>
      ))}
      <div className="pad"><Notice tone="blue" icon={<Lock size={18} />}>{t('msg.restricted')}</Notice></div>
    </Screen>
  );
}
