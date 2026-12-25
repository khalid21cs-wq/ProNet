# npm audit exceptions

CI fails on high or critical findings in **production** dependencies (`npm audit --omit=dev --audit-level=high`, DECISIONS #102). The findings below can't be fixed before the demo; each one is recorded here with the reason it doesn't affect how we use the package, and an expiry date. After that date the exception lapses and the finding must be fixed.

**No react-router or Vite upgrade before the demo (26 Dec 2026).**

| Package (version) | Advisory | What it is | Why it doesn't affect us | Expires |
|---|---|---|---|---|
| react-router 6.30.6 (via react-router-dom) | [GHSA-wrjc-x8rr-h8h6](https://github.com/advisories/GHSA-wrjc-x8rr-h8h6) | Open redirect via a backslash in `<Link>` / `useNavigate` | We only navigate to paths the app builds itself (constants, server UUIDs). No user- or URL-supplied string reaches `<Link to>` or `navigate()`. Notification links come from our own data. **Re-check when notifications come from the server (NOTIF-02)** | 31 Jan 2027 |
| react-router 6.30.6 | [GHSA-337j-9hxr-rhxg](https://github.com/advisories/GHSA-337j-9hxr-rhxg) | Constructor injection in `deserializeErrors()` during SSR hydration | No server rendering and no hydration: a client-only `HashRouter` (`src/App.tsx`); no data router (`createBrowserRouter` / `RouterProvider` aren't used) | 31 Jan 2027 |
| react-router 6.30.6 | [GHSA-7m2v-44vx-v55w](https://github.com/advisories/GHSA-7m2v-44vx-v55w) | Open redirect via a tab character in `redirect()` paths | We never call `redirect()`; no loaders or actions | 31 Jan 2027 |
| react-router 6.30.6 | [GHSA-x8j4-g9rr-8j87](https://github.com/advisories/GHSA-x8j4-g9rr-8j87) | Polynomial ReDoS in `matchPath` / `matchRoutes` trailing-slash handling | Client-side only: a crafted link could slow down the tab of the person who opens it. No server impact, no data exposure. We don't call `matchPath` / `matchRoutes` ourselves. **Accepted risk** until the upgrade to react-router 7.18.3+ (planned after the demo) | 31 Jan 2027 |
| effect (via @prisma/config) | [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) | ReDoS in `Schema.TemplateLiteral` | Used by Prisma's config loader when the CLI starts (migrate / generate), never on a request; no user input reaches it | 31 Jan 2027 |
| mysql2 (via prisma) | [GHSA-f763-mv98-7rv9](https://github.com/advisories/GHSA-f763-mv98-7rv9) | SQL injection under MySQL's `NO_BACKSLASH_ESCAPES` mode | We use PostgreSQL only; the MySQL driver is never loaded | 31 Jan 2027 |

The **critical** Vite 5 finding (GHSA-p4f5-76q4-ffq7) affects only the development server (never run with `--host`), so it isn't in the production audit and needs no exception.
