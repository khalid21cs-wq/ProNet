import { Suspense, lazy, useEffect } from 'react';
import { HashRouter, MemoryRouter, Route, Routes } from 'react-router-dom';
import { useStore } from '@/store/store';
import { AppShell } from '@/components/shell/AppShell';
import { LIVE } from '@/api/live';
import { restoreSession } from '@/api/session';
// The admin panel is only for the ProNet team, so it loads separately from the app.
const AdminApp = lazy(() => import('./admin/Admin').then((m) => ({ default: m.AdminApp })));

// Dev server only: ?frame=phone shows the app in a phone frame next to the prototype panel.
// In builds __PROTOTYPE__ is false, so the frame and the panel are not bundled at all.
const PrototypeFrame = __PROTOTYPE__ ? lazy(() => import('./dev/PrototypeFrame')) : null;
const showFrame = __PROTOTYPE__ && (() => {
  try { return new URLSearchParams(window.location.search).get('frame') === 'phone'; } catch { return false; }
})();

// Some embedded viewers (e.g. sandboxed previews) have no real page address, which
// breaks hash routing. Fall back to in-memory routing there.
function hashRoutingWorks() {
  try { new URL('/', window.location.href); return window.location.protocol !== 'about:'; } catch { return false; }
}
const Router = hashRoutingWorks() ? HashRouter : MemoryRouter;

export default function App() {
  const lang = useStore((s) => s.lang);
  // With the backend on, the session cookie decides who is signed in (AUTH-01).
  useEffect(() => { if (LIVE) void restoreSession(); }, []);
  useEffect(() => {
    // Layouts flip automatically for right-to-left (approved spec).
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/admin/*" element={<Suspense fallback={null}><AdminApp /></Suspense>} />
        <Route path="*" element={showFrame && PrototypeFrame ? <Suspense fallback={null}><PrototypeFrame /></Suspense> : <AppShell />} />
      </Routes>
    </Router>
  );
}
