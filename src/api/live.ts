// The real backend, for the screens that are wired to it (the demo journey: sign-in, jobs, applying,
// the recruiter's applicants). Every other screen still runs on the mock store.
//
// Off in the single-file prototype build (it has no server), and when VITE_MOCK=1 (dev server
// without `npm run dev:api`, for design reviews).
import { useCallback, useEffect, useRef, useState } from 'react';
import type { inferRouterOutputs } from '@trpc/server';
import type { AppRouter } from '../../server/src/router.js';
import type { AppErrorCode } from '../../shared/errors.js';
import { api, errorCode } from './client';

export const LIVE = import.meta.env.MODE !== 'single' && import.meta.env.VITE_MOCK !== '1';

export type Outputs = inferRouterOutputs<AppRouter>;
export type Me = NonNullable<Outputs['auth']['me']>;

export type QueryStatus = 'loading' | 'ready' | 'error' | 'offline';
export interface Query<T> {
  status: QueryStatus;
  data: T | undefined;
  error: AppErrorCode | undefined;
  /** Load again (Try again button). */
  retry: () => void;
  /** Load again without showing the skeleton (after a change). */
  refresh: () => Promise<void>;
  /** For <DataState q={...}>. */
  forceEmpty: false;
}

/** Runs `fn` when `key` changes. Several calls started together go out as one HTTP request (httpBatchLink). */
export function useQuery<T>(key: string | null, fn: () => Promise<T>): Query<T> {
  const [state, setState] = useState<{ status: QueryStatus; data?: T; error?: AppErrorCode }>({ status: 'loading' });
  const [n, setN] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const seq = useRef(0);

  const run = useCallback(async (quiet: boolean) => {
    const mine = ++seq.current;
    if (!quiet) setState({ status: 'loading' });
    try {
      const data = await fnRef.current();
      if (mine === seq.current) setState({ status: 'ready', data });
    } catch (e) {
      if (mine !== seq.current) return;
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
      setState((s) => ({ status: offline ? 'offline' : 'error', data: s.data, error: errorCode(e) }));
    }
  }, []);

  useEffect(() => {
    if (key !== null) void run(false);
  }, [key, n, run]);

  return {
    status: state.status, data: state.data, error: state.error, forceEmpty: false,
    retry: useCallback(() => setN((x) => x + 1), []),
    refresh: useCallback(() => run(true), [run]),
  };
}

export { api, errorCode };
