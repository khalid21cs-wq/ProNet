import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Globe, List, Lock, MessageCircle, MoreHorizontal, Pencil, Plus, Search, Search as SearchIcon, Users, ZoomIn, ZoomOut, UserPlus, Network as NetworkIcon } from 'lucide-react';
import { useT } from '@/i18n';
import { toast, useStore } from '@/store/store';
import { fullName, isConnected, isFollowing, me, meId, myConnections, myInvitations, pendingSentTo, userById } from '@/lib/selectors';
import { RULES } from '@/lib/rules';
import { matches } from '@/lib/search';
import { acceptInvitation, addCircle, ensureChat, follow, ignoreInvitation, removeConnection, renameCircle, setCircle, unfollow, withdrawInvitation } from '@/store/actions';
import type { User } from '@/types';
import { Avatar, Name } from '@/components/Avatar';
import { DataState, useLoad } from '@/components/DataState';
import { Header, Screen, TabScreen } from '@/components/Layout';
import { Button, Chip, Chips, IconButton, Notice, Seg, TextField } from '@/components/ui';
import { Sheet, useSheets } from '@/components/Overlays';
import { MatchRing } from '@/components/Opp';

function useCircleLabel() {
  const { t } = useT();
  const circles = useStore((s) => s.circles);
  return (id: string) => circles.find((c) => c.id === id)?.label ?? (['professor', 'classmate', 'colleague', 'mentor', 'client', 'other'].includes(id) ? t(`circlesPlural.${id}`) : id);
}

/* ---------------- NW-01 · Network (web view) + NW-02 (list by circle) ---------------- */
export function Network() {
  const { t, compact } = useT();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'list' ? 'list' : 'web';
  const s = useStore((st) => st);
  const q = useLoad(`network-${view}`);
  const user = me(s);
  const invites = myInvitations(s, 'received').length;
  const vouches = user.skills.reduce((a, k) => a + k.vouchedBy.length, 0);
  const usedCircles = new Set(myConnections(s).map((c) => c.circle)).size;
  const strength = Math.min(100, Math.round(myConnections(s).length * 3 + usedCircles * 5 + Math.min(vouches, 40) * 0.5));
  if (q.status === 'ready' && (q.forceEmpty || myConnections(s).length === 0)) return <TabScreen placeholder={t('search.network')}><NetworkEmpty /></TabScreen>;
  return (
    <TabScreen placeholder={t('search.network')}>
      <div className="pad">
        <div className="card teal row" style={{ padding: 18 }}>
          <div className="grow"><div className="teal">{t('network.welcome1')}</div><div className="title teal" style={{ fontWeight: 800 }}>{t('network.welcome2')}</div><div className="small teal mt-8">{t('network.welcome3')}</div></div>
          <MatchRing value={strength} size={92} label={t('network.strength')} />
        </div>
      </div>
      <div className="stat-tiles">
        <button type="button" className="stat-tile" onClick={() => setParams({ view: 'list' })}><b>{myConnections(s).length}</b><span>{t('network.connections')}</span></button>
        <div className="stat-tile"><b>{compact(user.followers)}</b><span>{t('network.followers')}</span></div>
        <button type="button" className="stat-tile" onClick={() => setParams({ view: 'list' })}><b>{usedCircles}</b><span>{t('network.circles')}</span></button>
        <button type="button" className={`stat-tile ${invites ? 'hot' : ''}`} onClick={() => nav('/network/invitations')}><b>{invites ? t('network.new', { n: invites }) : 0}</b><span>{t('network.invites')}</span></button>
        <button type="button" className="stat-tile" onClick={() => nav('/me')}><b>{vouches}</b><span>{t('network.vouches')}</span></button>
      </div>
      <div className="pad"><Seg value={view} onChange={(v) => setParams(v === 'list' ? { view: 'list' } : {})} options={[{ value: 'web', label: <><Globe size={18} />{t('network.web')}</> }, { value: 'list', label: <><List size={18} />{t('network.list')}</> }]} /></div>
      <DataState q={q} empty={myConnections(s).length === 0} emptyIcon={<Users />} emptyTitle={t('network.emptyTitle')} emptyBody={t('network.emptyBody')}
        emptyAction={<Button size="md" onClick={() => nav('/network/suggested')}>{t('network.findPeople')}</Button>}>
        {view === 'web' ? <WebMap /> : <CircleList />}
      </DataState>
      {view === 'web' ? <SuggestedRow /> : null}
    </TabScreen>
  );
}

/* ---------------- EMPTY-NW · 0 connections ---------------- */
function NetworkEmpty() {
  const { t } = useT();
  const nav = useNavigate();
  const unis = useStore((s) => s.settings.universityDomains.map((d) => d.university));
  const [uni, setUni] = useState('');
  const short = (u: string) => (u === 'Sultan Qaboos University' ? 'SQU' : u);
  return (
    <div className="pad stack-lg">
      <div className="card teal" style={{ padding: 18 }}><div className="teal">{t('network.welcome1')}</div><div className="title teal" style={{ fontWeight: 800 }}>{t('network.welcome2')}</div></div>
      <div className="state" style={{ padding: '8px 0 0' }}>
        <span className="ic teal-ic"><NetworkIcon size={28} /></span>
        <h3>{t('network.findClassmates')}</h3>
        <p className="small" style={{ margin: 0, maxWidth: 300 }}>{t('network.findClassmatesBody')}</p>
      </div>
      <TextField label={t('network.searchUni')} hideLabel placeholder={t('network.searchUni')} value={uni} onChange={setUni} prefix={<SearchIcon size={18} />} />
      <div className="row-sm wrap">{unis.slice(0, 4).map((u) => <Chip key={u} on={uni === u} onClick={() => setUni(u)}>{short(u)}</Chip>)}</div>
      <Button block onClick={() => nav(uni ? `/search?q=${encodeURIComponent(uni)}` : '/network/suggested')}>{t('network.findPeople')}</Button>
    </div>
  );
}

function WebMap() {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const [zoom, setZoom] = useState(1);
  const inner = myConnections(s).filter((c) => ['professor', 'mentor'].includes(c.circle));
  const outer = myConnections(s).filter((c) => !['professor', 'mentor'].includes(c.circle));
  const place = (list: typeof inner, r: number, offset: number) => list.map((c, i) => {
    const a = ((i / Math.max(1, list.length)) * 360 + offset - 90) * (Math.PI / 180);
    return { c, x: 50 + r * Math.cos(a), y: 50 + r * Math.sin(a) };
  });
  const pts = [...place(inner, 22, 30), ...place(outer, 41, 0)];
  return (
    <div style={{ position: 'relative' }}>
      <div className="between pad-x"><span className="tag">{t('network.innerRing')}</span>
        <div className="row-sm"><IconButton label={t('network.zoomOut')} onClick={() => setZoom(Math.max(0.8, zoom - 0.15))}><ZoomOut size={18} /></IconButton><IconButton label={t('network.zoomIn')} onClick={() => setZoom(Math.min(1.5, zoom + 0.15))}><ZoomIn size={18} /></IconButton></div></div>
      <div style={{ overflow: 'hidden' }}>
        <div className="webmap" style={{ transform: `scale(${zoom})`, transition: 'transform .2s' }} aria-label={t('network.mapA11y', { n: pts.length })} role="group">
          <svg className="rings" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <circle cx="50" cy="50" r="22" fill="none" stroke="#c9cdd3" strokeDasharray="1 1" strokeWidth=".3" />
            <circle cx="50" cy="50" r="41" fill="none" stroke="#c9cdd3" strokeDasharray="1 1" strokeWidth=".3" />
            {pts.map((p) => <line key={p.c.userId} x1="50" y1="50" x2={p.x} y2={p.y} stroke="#dfe2e6" strokeWidth=".3" />)}
          </svg>
          <button type="button" className="node-person" style={{ left: '50%', top: '50%' }} onClick={() => nav('/me')}>
            <span style={{ borderRadius: '50%', boxShadow: '0 0 0 3px var(--teal-bright)' }}><Avatar user={me(s)} size={72} badge={false} /></span><span className="teal bold">{t('network.you')}</span>
          </button>
          {pts.map((p) => {
            const u = userById(s, p.c.userId)!;
            return <button key={u.id} type="button" className="node-person" style={{ left: `${p.x}%`, top: `${p.y}%` }} onClick={() => nav(`/u/${u.username}`)} aria-label={`${fullName(u)}, ${t(`rel.${p.c.relationship}`)}`}><Avatar user={u} size={44} /><span>{u.firstName.replace('Dr. ', '')}</span></button>;
          })}
        </div>
      </div>
    </div>
  );
}

function SuggestedRow() {
  const { t } = useT();
  const nav = useNavigate();
  const sheets = useSheets();
  const s = useStore((st) => st);
  const people = s.users.filter((u) => u.id !== meId(s) && !isConnected(s, u.id) && !s.blocked.includes(u.id) && !u.hideFromSearch).slice(0, 6);
  return (
    <div>
      <div className="between pad-x" style={{ paddingTop: 12 }}><h2 className="subtitle">{t('network.suggested')}</h2><button type="button" className="link small" onClick={() => nav('/network/suggested')}>{t('act.seeAll')}</button></div>
      <div className="hscroll">
        {people.map((u) => {
          const rec = !!u.companyId; const req = pendingSentTo(s, u.id);
          return (
            <div key={u.id} className="card row" style={{ padding: '8px 12px', width: 190 }}>
              <button type="button" onClick={() => nav(`/u/${u.username}`)}><Avatar user={u} size={36} /></button>
              <div className="grow" style={{ minWidth: 0 }}><div className="small bold ellipsis">{u.firstName}</div>
                {rec ? <button type="button" className="xs teal bold" onClick={() => { follow(u.id); toast('toast.followed', { name: u.firstName }); }}>{isFollowing(s, u.id) ? t('act.following') : t('act.follow')}</button>
                  : <button type="button" className="xs teal bold" disabled={req} onClick={() => sheets.open({ type: 'connect', userId: u.id })}>{req ? t('act.requested') : t('act.connect')}</button>}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CircleList() {
  const { t } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const label = useCircleLabel();
  const sheets = useSheets();
  const [circle, setCircleF] = useState('all');
  const [qtext, setQ] = useState('');
  const [manage, setManage] = useState(false);
  const [rowMenu, setRowMenu] = useState<string | null>(null);
  const counts = (id: string) => myConnections(s).filter((c) => c.circle === id).length;
  const visible = myConnections(s).filter((c) => (circle === 'all' || c.circle === circle) && matches(qtext, fullName(userById(s, c.userId)), userById(s, c.userId)?.nameAlt));
  const groups = s.circles.map((cc) => ({ id: cc.id, list: visible.filter((c) => c.circle === cc.id) })).filter((g) => g.list.length);
  const menuUser = rowMenu ? userById(s, rowMenu) : undefined;
  return (
    <div>
      <div className="pad-x"><div className="searchbox"><Search size={18} /><input aria-label={t('network.searchMine')} placeholder={t('network.searchMine')} value={qtext} onChange={(e) => setQ(e.target.value)} dir="auto" /></div></div>
      <Chips>
        <Chip on={circle === 'all'} onClick={() => setCircleF('all')} count={myConnections(s).length}>{t('status.all')}</Chip>
        {s.circles.filter((c) => counts(c.id)).map((c) => <Chip key={c.id} on={circle === c.id} onClick={() => setCircleF(c.id)} count={counts(c.id)}>{label(c.id)}</Chip>)}
        <Chip onClick={() => setManage(true)}><Pencil size={14} />{t('network.manageCircles')}</Chip>
      </Chips>
      <div className="pad-x"><Notice tone="blue" icon={<Lock size={18} />}>{t('network.msgRule')}</Notice></div>
      {groups.map((g) => (
        <section key={g.id}>
          <div className="overline pad-x" style={{ paddingTop: 16 }}>{label(g.id)} · {g.list.length}</div>
          {g.list.map((c) => {
            const u = userById(s, c.userId)!;
            return (
              <div key={u.id} className="list-row">
                <button type="button" onClick={() => nav(`/u/${u.username}`)}><Avatar user={u} size={48} /></button>
                <button type="button" className="grow" style={{ textAlign: 'start' }} onClick={() => nav(`/u/${u.username}`)}><Name user={u} /><div className="small muted ellipsis">{u.headline}</div></button>
                <IconButton label={t('network.chatWith', { name: u.firstName })} style={{ background: 'var(--teal-50)', color: 'var(--teal)' }} onClick={() => nav(`/chat/${ensureChat(u.id)}`)}><MessageCircle size={20} /></IconButton>
                <IconButton label={t('nav.more')} onClick={() => setRowMenu(u.id)}><MoreHorizontal size={18} /></IconButton>
              </div>
            );
          })}
        </section>
      ))}
      {manage ? <ManageCircles onClose={() => setManage(false)} /> : null}
      {menuUser ? (
        <Sheet open onClose={() => setRowMenu(null)} title={fullName(menuUser)}>
          <div className="label mb-8">{t('network.moveTo')}</div>
          <Chips wrap tight>{s.circles.map((c) => <Chip key={c.id} on={myConnections(s).find((x) => x.userId === menuUser.id)?.circle === c.id} onClick={() => { setCircle(menuUser.id, c.id); setRowMenu(null); toast('toast.settingSaved'); }}>{label(c.id)}</Chip>)}</Chips>
          <div className="mt-16">
            <button type="button" className="menu-row" onClick={() => { removeConnection(menuUser.id); setRowMenu(null); toast('toast.removed'); }}><Users size={20} />{t('network.removeConn')}</button>
            <button type="button" className="menu-row red" onClick={() => { setRowMenu(null); sheets.open({ type: 'block', userId: menuUser.id }); }}>⊘ {t('act.block')}</button>
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}

function ManageCircles({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  const circles = useStore((s) => s.circles);
  const label = useCircleLabel();
  const [names, setNames] = useState<Record<string, string>>({});
  const [add, setAdd] = useState('');
  const [err, setErr] = useState<string | null>(null);
  return (
    <Sheet open onClose={onClose} title={t('network.manageCircles')} footer={<Button block onClick={() => { Object.entries(names).forEach(([id, v]) => v.trim() && renameCircle(id, v.trim())); toast('toast.settingSaved'); onClose(); }}>{t('act.save')}</Button>}>
      <div className="stack">
        <p className="small muted" style={{ margin: 0 }}>{t('network.circlesHelp', { n: RULES.connect.maxCircles })}</p>
        {circles.map((c) => <TextField key={c.id} value={names[c.id] ?? label(c.id)} onChange={(v) => setNames({ ...names, [c.id]: v })} max={30} />)}
        {circles.length < RULES.connect.maxCircles ? (
          <div className="row"><div className="grow"><TextField value={add} onChange={setAdd} placeholder={t('network.newCircle')} error={err} /></div>
            <Button variant="outline" size="md" disabled={!add.trim()} onClick={() => { const r = addCircle(add.trim()); if (!r.ok) setErr(t('network.maxCircles')); else setAdd(''); }}><Plus size={16} />{t('act.add')}</Button></div>
        ) : <Notice tone="amber">{t('network.maxCircles')}</Notice>}
      </div>
    </Sheet>
  );
}

/* ---------------- NW-04 · Invitations ---------------- */
export function Invitations() {
  const { t, ago } = useT();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const [tab, setTab] = useState<'received' | 'sent'>('received');
  const q = useLoad(`inv-${tab}`);
  const list = myInvitations(s, tab);
  return (
    <Screen header={<Header back title={t('network.invitations')} fallback="/network" />}>
      <div className="pad"><Seg value={tab} onChange={setTab} options={[
        { value: 'received', label: t('network.received', { n: myInvitations(s, 'received').length }) },
        { value: 'sent', label: t('network.sent', { n: myInvitations(s, 'sent').length }) },
      ]} /></div>
      <DataState q={q} empty={list.length === 0} emptyIcon={<UserPlus />} emptyTitle={tab === 'received' ? t('network.noReceived') : t('network.noSent')}>
        <div className="pad stack" style={{ paddingTop: 0 }}>
          {list.map((inv) => {
            const other = userById(s, tab === 'received' ? inv.fromId : inv.toId)!;
            return (
              <div key={inv.id} className="card stack">
                <button type="button" className="row" style={{ textAlign: 'start' }} onClick={() => nav(`/u/${other.username}`)}>
                  <Avatar user={other} size={52} />
                  <div className="grow"><Name user={other} /><div className="small muted">{tab === 'received' ? t('network.wantsAdd') : t('network.youAsked')} <span className="tag teal">{t(`rel.${inv.relationship}`)}</span></div><div className="xs muted">{ago(inv.createdAt)}</div></div>
                </button>
                <div className="card soft" dir="auto">“{inv.note}”</div>
                {tab === 'received' ? (
                  <div className="row"><Button variant="secondary" block onClick={() => { ignoreInvitation(inv.id); toast('toast.ignored'); }}>{t('act.ignore')}</Button>
                    <Button block onClick={() => { acceptInvitation(inv.id); toast('toast.accepted', { name: other.firstName }); }}>{t('act.accept')}</Button></div>
                ) : <Button variant="secondary" onClick={() => { withdrawInvitation(inv.id); toast('toast.removed'); }}>{t('act.withdraw')}</Button>}
              </div>
            );
          })}
          {tab === 'received' && list.length ? <p className="xs muted center" style={{ margin: 0 }}>{t('network.ignoreNote')}</p> : null}
        </div>
      </DataState>
    </Screen>
  );
}

/* ---------------- NW-05 · Suggested for you ---------------- */
type SugFilter = 'all' | 'university' | 'field' | 'recruiters' | 'professors';
export function Suggested() {
  const { t } = useT();
  const nav = useNavigate();
  const sheets = useSheets();
  const s = useStore((st) => st);
  const [f, setF] = useState<SugFilter>('all');
  const q = useLoad(`sug-${f}`);
  const user = me(s);
  const reason = (u: User) => u.companyId ? t('network.rRecruiter') : u.university && u.university === user.university ? (u.isProfessor ? t('network.rProfessor') : t('network.rSameUni')) : u.field === user.field ? t('network.rSameField') : t('network.rMutual', { n: (u.connections % 11) + 2 });
  const list = useMemo(() => s.users.filter((u) => u.id !== user.id && !isConnected(s, u.id) && !s.blocked.includes(u.id) && !u.hideFromSearch)
    .filter((u) => f === 'all' || (f === 'university' && u.university === user.university) || (f === 'field' && u.field === user.field) || (f === 'recruiters' && !!u.companyId) || (f === 'professors' && u.isProfessor)), [s, f, user]);
  return (
    <Screen header={<Header back title={t('network.suggested')} fallback="/network" />} tabs>
      <Chips>{(['all', 'university', 'field', 'recruiters', 'professors'] as SugFilter[]).map((k) => <Chip key={k} on={f === k} onClick={() => setF(k)}>{t(`network.sf.${k}`)}</Chip>)}</Chips>
      <DataState q={q} empty={list.length === 0} emptyIcon={<Users />} emptyTitle={t('network.noSuggestions')}>
        <div className="pad" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, paddingTop: 0 }}>
          {list.map((u) => {
            const rec = !!u.companyId; const req = pendingSentTo(s, u.id); const fol = isFollowing(s, u.id);
            return (
              <div key={u.id} className="person-card">
                <button type="button" onClick={() => nav(`/u/${u.username}`)}><Avatar user={u} size={72} /></button>
                <button type="button" onClick={() => nav(`/u/${u.username}`)}><Name user={u} /></button>
                <div className="xs muted clamp-2" style={{ minHeight: 32 }}>{u.headline}</div>
                <div className="xs muted">{reason(u)}</div>
                {rec ? <Button size="sm" block variant={fol ? 'secondary' : 'outline'} onClick={() => (fol ? unfollow(u.id) : follow(u.id))}>{fol ? t('act.following') : t('act.follow')}</Button>
                  : <Button size="sm" block disabled={req} onClick={() => sheets.open({ type: 'connect', userId: u.id })}>{req ? t('act.requested') : t('act.connect')}</Button>}
              </div>
            );
          })}
        </div>
      </DataState>
    </Screen>
  );
}
