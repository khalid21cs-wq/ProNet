/// <reference types="vite/client" />

/** True on the dev server only; see vite.config.ts. Gates the phone frame, prototype panel and /dev page. */
declare const __PROTOTYPE__: boolean;

interface ImportMetaEnv {
  /** 1 = run every screen on mock data (dev server without the API). See src/api/live.ts. */
  readonly VITE_MOCK?: string;
}
