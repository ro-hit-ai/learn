import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import AppHeader from './AppHeader.jsx';
import Splitter from './Splitter.jsx';
import { SIDEBAR, useStoredNumber } from '../lib/storedNumber.js';
import { CurriculumProvider, useCurriculum } from '../context/CurriculumContext.jsx';
import { loadTrack, saveTrack, scrollToTrack, trackOfPath } from '../lib/track.js';

// The current track. Opening a module or lesson from the other track switches to it.
function useTrack() {
  const { modules } = useCurriculum();
  const { pathname } = useLocation();
  const [track, setTrack] = useState(loadTrack);
  const here = modules ? trackOfPath(modules, pathname) : null;

  useEffect(() => {
    if (here) setTrack(here);
  }, [here, pathname]);
  useEffect(() => saveTrack(track), [track]);

  return [track, setTrack];
}

function Shell() {
  const [open, setOpen] = useState(false);
  const [track, setTrack] = useTrack();
  const chooseTrack = (next) => {
    setTrack(next);
    scrollToTrack(next);
  };
  const [sidebarWidth, setSidebarWidth] = useStoredNumber(SIDEBAR.key, SIDEBAR);
  const { pathname } = useLocation();
  const inLesson = pathname.startsWith('/lessons/');
  // Focus mode belongs to the lesson workspace: it hides the outline and the header.
  const [focusWanted, setFocus] = useState(false);
  const focus = inLesson && focusWanted;
  return (
    <div className="min-h-screen lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-control focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>
      {/* Desktop sidebar */}
      {!focus && (
        <>
          <aside style={{ width: sidebarWidth }} className="hidden shrink-0 border-r border-line bg-surface lg:block">
            <div className="sticky top-0 h-screen"><Sidebar /></div>
          </aside>
          {inLesson && (
            <Splitter label="Resize outline" value={sidebarWidth} range={SIDEBAR} step={16}
              fromPointer={(x) => x} onChange={setSidebarWidth} className="sticky top-0 -mr-3 hidden h-screen self-start lg:z-20 lg:flex" />
          )}
        </>
      )}

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-80 max-w-[90vw] bg-surface">
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {!focus && <AppHeader track={track} onTrackChange={chooseTrack} onOpenMenu={() => setOpen(true)} />}
        <main id="main" tabIndex={-1} className={`min-w-0 flex-1 p-4 focus:outline-none ${focus ? '' : 'lg:p-8'}`}>
          <Outlet context={{ focus, setFocus }} />
        </main>
      </div>
    </div>
  );
}

export default function AppShell() {
  return (
    <CurriculumProvider>
      <Shell />
    </CurriculumProvider>
  );
}
