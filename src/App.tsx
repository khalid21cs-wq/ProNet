import { Suspense, lazy, useEffect } from 'react';
import { HashRouter, MemoryRouter, Route, Routes } from 'react-router-dom';
import { useStore } from '@/store/store';
import { GlobalSheets, Toast } from '@/components/Overlays';
import { AppRoutes } from './routes';
import { DevPanel } from './dev/DevPanel';
// The admin panel is only for the ProNet team, so it loads separately from the app.
const AdminApp = lazy(() => import('./admin/Admin').then((m) => ({ default: m.AdminApp })));

function PhoneStage() {
  return (
    <div className="stage">
      <DevPanel />
      <div className="device">
        <div className="app" id="app">
          <GlobalSheets>
            <AppRoutes />
            <Toast />
          </GlobalSheets>
          <div id="overlay-root" />
        </div>
      </div>
    </div>
  );
}

// Some embedded viewers (e.g. sandboxed previews) have no real page address, which
// breaks hash routing. Fall back to in-memory routing there.
function hashRoutingWorks() {
  try { new URL('/', window.location.href); return window.location.protocol !== 'about:'; } catch { return false; }
}
const Router = hashRoutingWorks() ? HashRouter : MemoryRouter;

export default function App() {
  const lang = useStore((s) => s.lang);
  useEffect(() => {
    // Layouts flip automatically for right-to-left (approved spec).
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/admin/*" element={<Suspense fallback={null}><AdminApp /></Suspense>} />
        <Route path="*" element={<PhoneStage />} />
      </Routes>
    </Router>
  );
}
