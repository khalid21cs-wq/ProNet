import { GlobalSheets, Toast } from '@/components/Overlays';
import { AppRoutes } from '@/routes';

/** The routed screens plus the global sheets, toast and overlay root.
 *  Shared by the real app shell and the dev-only phone frame. */
export function AppContent() {
  return (
    <div className="app" id="app">
      <GlobalSheets>
        <AppRoutes />
        <Toast />
      </GlobalSheets>
      <div id="overlay-root" />
    </div>
  );
}

/** The app as real users get it: fills the browser window at every screen size.
 *  Responsive rules live under `.shell` in global.css; navigation areas are added in step 3. */
export function AppShell() {
  return (
    <div className="shell">
      <AppContent />
    </div>
  );
}
