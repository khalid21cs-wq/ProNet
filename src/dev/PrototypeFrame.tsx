import { AppContent } from '@/components/shell/AppShell';
import { FrameContext } from '@/lib/useBreakpoint';
import { DevPanel } from './DevPanel';

/** Dev server only (open with ?frame=phone): the app in a 390×844 phone frame next to the
 *  prototype panel. The browser tests use it. Never part of a production build. */
export default function PrototypeFrame() {
  return (
    <FrameContext.Provider value>
      <div className="stage">
        <DevPanel />
        <div className="device">
          <AppContent />
        </div>
      </div>
    </FrameContext.Provider>
  );
}
