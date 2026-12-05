// Every screen that shows data has four states: loading, empty (as designed), error with "Try again", offline.
// useLoad simulates the network call; the dev panel can force any state so the team can review them.
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { RefreshCw, AlertTriangle, Inbox } from 'lucide-react';
import { useBack } from './Layout';
import { useT } from '@/i18n';
import { getState, useStore } from '@/store/store';
import { Button } from './ui';

export type LoadStatus = 'loading' | 'ready' | 'error' | 'offline';
export interface Load { status: LoadStatus; forceEmpty: boolean; retry: () => void }

export function useLoad(key: string, ms = 450): Load {
  const force = useStore((s) => s.dev.force);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [n, setN] = useState(0);
  useEffect(() => {
    setStatus('loading');
    const f = getState().dev.force;
    if (f === 'loading') return;
    const timer = setTimeout(() => {
      if (f === 'offline' || (typeof navigator !== 'undefined' && navigator.onLine === false)) setStatus('offline');
      else if (f === 'error') setStatus('error');
      else setStatus('ready');
    }, ms);
    return () => clearTimeout(timer);
  }, [key, n, force, ms]);
  const retry = useCallback(() => setN((x) => x + 1), []);
  return { status, forceEmpty: force === 'empty', retry };
}

export function Skeleton({ kind = 'list', rows = 4 }: { kind?: 'list' | 'feed' | 'cards' | 'detail' | 'grid'; rows?: number }) {
  const { t } = useT();
  return (
    <div aria-busy="true" aria-label={t('states.loading')} className="pad stack">
      {kind === 'grid' ? (
        <div className="grid3">{Array.from({ length: 9 }, (_, i) => <div key={i} className="skel" style={{ aspectRatio: '1', borderRadius: 0 }} />)}</div>
      ) : kind === 'detail' ? (
        <>
          <div className="skel" style={{ height: 64, width: 64, borderRadius: 14 }} />
          <div className="skel" style={{ height: 26, width: '70%' }} />
          <div className="skel" style={{ height: 16, width: '50%' }} />
          <div className="skel" style={{ height: 120 }} />
          <div className="skel" style={{ height: 16 }} /><div className="skel" style={{ height: 16, width: '80%' }} />
        </>
      ) : Array.from({ length: rows }, (_, i) => (
        <div key={i} className="stack-sm">
          <div className="row">
            <div className="skel" style={{ width: kind === 'cards' ? 52 : 44, height: kind === 'cards' ? 52 : 44, borderRadius: kind === 'cards' ? 12 : '50%' }} />
            <div className="grow stack-sm"><div className="skel" style={{ height: 14, width: '60%' }} /><div className="skel" style={{ height: 12, width: '40%' }} /></div>
          </div>
          {kind === 'feed' ? <><div className="skel" style={{ height: 14 }} /><div className="skel" style={{ height: 14, width: '85%' }} /><div className="skel" style={{ height: 160, borderRadius: 0, marginInline: -16 }} /></> : null}
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="state" role="status">
      <span className="ic">{icon ?? <Inbox />}</span>
      <h3>{title}</h3>
      {body ? <p className="small" style={{ margin: 0, maxWidth: 280 }}>{body}</p> : null}
      {action}
    </div>
  );
}

/** SYS-02 · One error pattern: plain reason, "Try again" + a way back. */
export function ErrorState({ onRetry, body }: { onRetry: () => void; body?: string }) {
  const { t } = useT();
  const back = useBack();
  return (
    <div className="state" role="alert">
      <span className="ic" style={{ background: 'var(--red-50)', color: 'var(--red)' }}><AlertTriangle /></span>
      <h3>{t('states.errorTitle')}</h3>
      <p className="small" style={{ margin: 0, maxWidth: 280 }}>{body ?? t('states.errorBody')}</p>
      <Button size="md" onClick={onRetry}><RefreshCw size={16} />{t('act.tryAgain')}</Button>
      <button type="button" className="link-btn" onClick={back}>{t('states.goBack')}</button>
    </div>
  );
}

export function DataState({ q, empty, emptyIcon, emptyTitle, emptyBody, emptyAction, emptyNode, offlineNote, skeleton = 'list', children }: {
  q: Load; empty?: boolean; emptyIcon?: ReactNode; emptyTitle?: string; emptyBody?: string; emptyAction?: ReactNode;
  /** A fully designed empty state (EMPTY-* screens) instead of the generic one. */
  emptyNode?: ReactNode; offlineNote?: string;
  skeleton?: 'list' | 'feed' | 'cards' | 'detail' | 'grid'; children: ReactNode;
}) {
  const { t } = useT();
  if (q.status === 'loading') return <Skeleton kind={skeleton} />;
  if (q.status === 'error') return <ErrorState onRetry={q.retry} />;
  const isEmpty = empty || q.forceEmpty;
  const body = isEmpty ? (emptyNode ?? <EmptyState icon={emptyIcon} title={emptyTitle ?? t('states.emptyTitle')} body={emptyBody} action={emptyAction} />) : children;
  // SYS-03: the dark banner sits under the top bar (Layout); saved content stays readable here.
  if (q.status === 'offline') return (
    <>
      {body}
      {offlineNote ? <div className="pad"><div className="notice-grey small">{offlineNote}</div></div> : null}
    </>
  );
  return <>{body}</>;
}
