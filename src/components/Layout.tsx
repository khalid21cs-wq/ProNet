import type { ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, Briefcase, Compass, Globe, Home, MessageCircle, Network, PlusSquare, Search, X } from 'lucide-react';
import { useT } from '@/i18n';
import { useStore } from '@/store/store';
import { actingAsCompany, me, myCompany, unreadCounts } from '@/lib/selectors';
import { Avatar, CompanyLogo } from './Avatar';
import { IconButton } from './ui';

export function useBack(fallback = '/home') {
  const nav = useNavigate();
  return () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) nav(-1); else nav(fallback, { replace: true });
  };
}

export function Header({ title, back, close, end, noline, fallback, onBack }: {
  title?: ReactNode; back?: boolean; close?: boolean; end?: ReactNode; noline?: boolean; fallback?: string; onBack?: () => void;
}) {
  const { t } = useT();
  const goBack = useBack(fallback);
  const handler = onBack ?? goBack;
  return (
    <header className={`header ${noline ? 'noline' : ''} ${end && typeof end !== 'string' ? 'wide' : ''}`}>
      <div>
        {back ? <IconButton label={t('nav.back')} onClick={handler}><ArrowLeft className="flip" /></IconButton> : null}
        {close ? <IconButton label={t('nav.close')} onClick={handler}><X /></IconButton> : null}
      </div>
      <h1 className="h-title">{title}</h1>
      <div className="h-end">{end}</div>
    </header>
  );
}

/** SYS-03: offline when the device says so, or when the prototype forces it. */
export function useOffline() {
  const forced = useStore((s) => s.dev.force === 'offline');
  return forced || (typeof navigator !== 'undefined' && navigator.onLine === false);
}

export function Screen({ header, footer, children, className = '', bodyRef, tabs }: {
  header?: ReactNode; footer?: ReactNode; children: ReactNode; className?: string; bodyRef?: React.Ref<HTMLDivElement>; tabs?: boolean;
}) {
  const offline = useOffline();
  return (
    <div className={`screen ${className}`}>
      {header}
      {offline && header ? <OfflineBar /> : null}
      <main className="body" ref={bodyRef}>{children}</main>
      {footer ? <div className="footer">{footer}</div> : null}
      {tabs ? <BottomNav /> : null}
    </div>
  );
}

export function OfflineBar() {
  const { t } = useT();
  return <div className="offline-bar" role="status"><Globe size={18} aria-hidden />{t('states.offlineBar')}</div>;
}

/** Same top bar on all 5 tabs: Post (+) and Notifications top-left, Search centre, Profile top-right. */
export function TopBar({ placeholder }: { placeholder: string }) {
  const { t } = useT();
  const nav = useNavigate();
  const counts = useStore(unreadCounts);
  const user = useStore(me);
  const asCompany = useStore(actingAsCompany);
  const company = useStore(myCompany);
  return (
    <div className="topbar">
      <IconButton label={t('nav.post')} onClick={() => nav('/compose')}><PlusSquare /></IconButton>
      <IconButton label={t('nav.notifications')} dot={counts.notifs > 0} onClick={() => nav('/notifications')}><Bell /></IconButton>
      <button type="button" className="searchbox" onClick={() => nav('/search')} aria-label={placeholder}>
        <Search size={18} aria-hidden /><span className="ellipsis">{placeholder}</span>
      </button>
      <button type="button" aria-label={t('nav.profile')} onClick={() => nav(asCompany ? '/workspace' : '/me')} style={{ padding: 4, borderRadius: '50%', boxShadow: '0 0 0 2px var(--teal-bright)', marginInlineStart: 6 }}>
        {asCompany ? <CompanyLogo company={company} size={36} badge={false} /> : <Avatar user={user} size={36} badge={false} />}
      </button>
    </div>
  );
}

export function BottomNav() {
  const { t } = useT();
  const counts = useStore(unreadCounts);
  const asCompany = useStore(actingAsCompany);
  const { pathname } = useLocation();
  const tabs = [
    // Recruiters acting for their company: Home = the workspace (RW-03); the feed (RW-01) is "Feed ›" from there.
    { to: asCompany ? '/workspace' : '/home', icon: Home, label: t('nav.home'), also: asCompany ? '/home' : undefined },
    ...(asCompany ? [] : [{ to: '/opportunities', icon: Briefcase, label: t('nav.opportunities') }]),
    { to: '/explore', icon: Compass, label: t('nav.explore') },
    { to: '/network', icon: Network, label: t('nav.network'), badge: counts.invites },
    { to: '/messages', icon: MessageCircle, label: t('nav.messages'), badge: counts.messages },
  ];
  return (
    <nav className="tabbar" aria-label="Main">
      {tabs.map((tb) => (
        <NavLink key={tb.to} to={tb.to} className={({ isActive }) => `tab ${isActive || ('also' in tb && tb.also && pathname.startsWith(tb.also)) ? 'active' : ''}`}>
          <tb.icon size={24} aria-hidden />
          <span>{tb.label}</span>
          {tb.badge ? <span className="count-badge">{tb.badge > 9 ? '9+' : tb.badge}</span> : null}
        </NavLink>
      ))}
    </nav>
  );
}

/** A main tab: global top bar + body + bottom nav. */
export function TabScreen({ placeholder, children, bodyRef, extra }: { placeholder: string; children: ReactNode; bodyRef?: React.Ref<HTMLDivElement>; extra?: ReactNode }) {
  const offline = useOffline();
  return (
    <div className="screen">
      <TopBar placeholder={placeholder} />
      {offline ? <OfflineBar /> : null}
      <main className="body" ref={bodyRef}>{children}</main>
      {extra}
      <BottomNav />
    </div>
  );
}
