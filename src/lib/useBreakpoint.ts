import { createContext, useContext, useSyncExternalStore } from 'react';
import { BREAKPOINTS, MEDIA, type Breakpoint } from '@/styles/breakpoints';

/** True inside the dev-only phone frame. The browser window there is desktop-sized but the
 *  app is 390px wide, so the window size must not decide the layout: it is always mobile. */
export const FrameContext = createContext(false);

// Largest first: the first matching query is the current breakpoint.
const ORDER = ['wide', 'desktop', 'tabletLandscape', 'tablet'] as const;
const RANK: Record<Breakpoint, number> = { mobile: 0, tablet: 1, tabletLandscape: 2, desktop: 3, wide: 4 };

const canMatch = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function';

function snapshot(): Breakpoint {
  if (!canMatch()) return 'mobile';
  for (const key of ORDER) if (window.matchMedia(MEDIA[key]).matches) return key;
  return 'mobile';
}

function subscribe(onChange: () => void) {
  if (!canMatch()) return () => {};
  const lists = ORDER.map((key) => window.matchMedia(MEDIA[key]));
  lists.forEach((l) => l.addEventListener('change', onChange));
  return () => lists.forEach((l) => l.removeEventListener('change', onChange));
}

/** The current layout breakpoint ('mobile' below 640px). Re-renders only when it changes. */
export function useBreakpoint(): Breakpoint {
  const inFrame = useContext(FrameContext);
  const bp = useSyncExternalStore(subscribe, snapshot, () => 'mobile' as const);
  return inFrame ? 'mobile' : bp;
}

/** True when the layout is at least the given breakpoint, e.g. useMinWidth('desktop'). */
export function useMinWidth(min: keyof typeof BREAKPOINTS): boolean {
  return RANK[useBreakpoint()] >= RANK[min];
}
