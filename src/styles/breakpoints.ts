// Generated from tokens.json by scripts/build-tokens.mjs. Do not edit by hand: run `npm run tokens`.

export const BREAKPOINTS = {
  tablet: 640,
  tabletLandscape: 900,
  desktop: 1024,
  wide: 1440,
} as const;

export type Breakpoint = 'mobile' | keyof typeof BREAKPOINTS;

/** Media queries matching the @custom-media rules in media.css, for window.matchMedia. */
export const MEDIA = {
  tablet: '(min-width: 640px)',
  tabletLandscape: '(min-width: 900px)',
  desktop: '(min-width: 1024px)',
  wide: '(min-width: 1440px)',
  canHover: '(hover: hover) and (pointer: fine)',
  standalone: '(display-mode: standalone)',
} as const;
