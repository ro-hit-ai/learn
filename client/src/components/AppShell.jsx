import { useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import AppHeader, { TrackSwitch } from './AppHeader.jsx';
import ThemeSwitch from './ThemeSwitch.jsx';
import Splitter from './Splitter.jsx';
import CommandPalette from './CommandPalette.jsx';
import AssistantDock from './AssistantDock.jsx';
import { buildIndex } from '../lib/search.js';
import { tracksEnabled, visibleModules } from '../lib/track.js';
import { SIDEBAR, useStoredNumber } from '../lib/storedNumber.js';
import { CurriculumProvider, useCurriculum } from '../context/CurriculumContext.jsx';
import { TrackProvider, useTrack } from '../context/TrackContext.jsx';

// Ctrl/Cmd+K opens the search from anywhere. It listens before the code editors do,
// because they would otherwise keep the shortcut for themselves.
function usePalette() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'k') return;
      e.preventDefault();
      e.stopPropagation();
      setOpen(true);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
  return [open, setOpen];
}

const SIDEBAR_HIDDEN = 'mern-sprint:sidebar-hidden';

// Whether the desktop sidebar is showing, remembered for next time.
function useSidebarShown() {
  const [shown, setShown] = useState(() => localStorage.getItem(SIDEBAR_HIDDEN) !== '1');
  useEffect(() => localStorage.setItem(SIDEBAR_HIDDEN, shown ? '0' : '1'), [shown]);
  return [shown, () => setShown((value) => !value)];
}

function Shell() {
  const [open, setOpen] = useState(false);
  const { track, chooseTrack } = useTrack();
  const [sidebarWidth, setSidebarWidth] = useStoredNumber(SIDEBAR.key, SIDEBAR);
  const { pathname } = useLocation();
  const inLesson = pathname.startsWith('/lessons/');
  // Focus mode belongs to the lesson workspace: it hides the outline and the header.
  const [focusWanted, setFocus] = useState(false);
  const focus = inLesson && focusWanted;
  const [sidebarShown, toggleSidebar] = useSidebarShown();
  const [searching, setSearching] = usePalette();
  const { modules } = useCurriculum();
  const index = useMemo(() => buildIndex(visibleModules(modules ?? [])), [modules]);
  const navigate = useNavigate();
  const jump = (item) => {
    setSearching(false);
    setOpen(false);
    document.getElementById('main')?.focus();
    navigate(item.to);
  };
  return (
    <div className="min-h-screen lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-control focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>
      {/* Desktop sidebar */}
      {!focus && sidebarShown && (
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
            <Sidebar onNavigate={() => setOpen(false)}>
              {tracksEnabled() && <TrackSwitch track={track} onTrackChange={chooseTrack} />}
              <ThemeSwitch />
            </Sidebar>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {!focus && <AppHeader track={track} onTrackChange={chooseTrack} onOpenMenu={() => setOpen(true)} onOpenSearch={() => setSearching(true)}
          sidebarShown={sidebarShown} onToggleSidebar={toggleSidebar} />}
        <main id="main" tabIndex={-1} className={`min-w-0 flex-1 p-4 pb-20 focus:outline-none ${focus ? '' : 'lg:p-8 lg:pb-8'}`}>
          <Outlet context={{ focus, setFocus }} />
        </main>
      </div>
      <AssistantDock onSearch={() => setSearching(true)} />
      {searching && <CommandPalette items={index} loading={!modules} onChoose={jump} onClose={() => setSearching(false)} />}
    </div>
  );
}

export default function AppShell() {
  return (
    <CurriculumProvider>
      <TrackProvider>
        <Shell />
      </TrackProvider>
    </CurriculumProvider>
  );
}
