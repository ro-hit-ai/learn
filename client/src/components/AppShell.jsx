import { useEffect, useMemo, useRef, useState } from 'react';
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

const RAIL = 72; // px, the collapsed sidebar (Tailwind's `rail` spacing token)
const COLLAPSED = 'mern-sprint:sidebar-hidden'; // '1' = rail. Old key, so an earlier choice carries over.

// Wide sidebar or rail, remembered once chosen. On a first visit narrow laptops start with the rail, like Gmail.
function useSidebarExpanded() {
  const [expanded, setExpanded] = useState(() => {
    const saved = localStorage.getItem(COLLAPSED);
    return saved === null ? window.innerWidth >= 1280 : saved !== '1';
  });
  const toggle = () => {
    localStorage.setItem(COLLAPSED, expanded ? '1' : '0');
    setExpanded(!expanded);
  };
  return [expanded, toggle];
}

// "[" collapses or expands the sidebar, like Gmail's keyboard shortcuts. Never while typing.
const typing = (el) => el?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"], .monaco-editor, .cm-editor');
function useToggleShortcut(enabled, toggle) {
  useEffect(() => {
    if (!enabled) return undefined;
    const onKey = (e) => {
      if (e.key !== '[' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || typing(e.target)) return;
      if (!window.matchMedia?.('(min-width: 1024px)').matches) return; // the phone menu has its own button
      e.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, toggle]);
}

// While collapsed, resting the pointer on the rail (or tabbing into it) slides the full sidebar
// out over the page without moving it. Short delays stop it flickering as the mouse passes by.
function usePeek(enabled) {
  const [peek, setPeek] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const set = (value, ms) => {
    clearTimeout(timer.current);
    if (ms) timer.current = setTimeout(() => setPeek(value), ms);
    else setPeek(value);
  };
  const handlers = enabled ? {
    onMouseEnter: () => set(true, 180),
    onMouseLeave: () => set(false, 140),
    onFocus: () => set(true, 0),
    onBlur: (e) => !e.currentTarget.contains(e.relatedTarget) && set(false, 0),
    onKeyDown: (e) => {
      if (e.key !== 'Escape') return;
      set(false, 0);
      document.getElementById('main')?.focus();
    },
  } : {};
  return [enabled && peek, handlers];
}

// The phone drawer slides in and out. It stays mounted while closing so the exit can play.
function useDrawer() {
  const [state, setState] = useState('closed'); // closed | open | closing
  const timer = useRef();
  const opener = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (state === 'closed') return undefined;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden'; // the page behind doesn't scroll
    return () => { document.body.style.overflow = overflow; };
  }, [state === 'closed']); // eslint-disable-line react-hooks/exhaustive-deps
  const open = () => {
    clearTimeout(timer.current);
    opener.current = document.activeElement;
    setState('open');
  };
  const close = () => {
    if (state !== 'open') return;
    setState('closing');
    timer.current = setTimeout(() => setState('closed'), 220);
    opener.current?.focus?.();
  };
  return { state, open, close };
}

function Shell() {
  const drawer = useDrawer();
  const { track, chooseTrack } = useTrack();
  const [sidebarWidth, setSidebarWidth] = useStoredNumber(SIDEBAR.key, SIDEBAR);
  const { pathname } = useLocation();
  const inLesson = pathname.startsWith('/lessons/');
  // Focus mode belongs to the lesson workspace: it hides the outline and the header.
  const [focusWanted, setFocus] = useState(false);
  const focus = inLesson && focusWanted;
  const [expanded, toggleSidebar] = useSidebarExpanded();
  const [peeking, peekHandlers] = usePeek(!expanded && !focus);
  useToggleShortcut(!focus, toggleSidebar);
  const [searching, setSearching] = usePalette();
  const { modules } = useCurriculum();
  const index = useMemo(() => buildIndex(visibleModules(modules ?? [])), [modules]);
  const navigate = useNavigate();
  const jump = (item) => {
    setSearching(false);
    drawer.close();
    document.getElementById('main')?.focus();
    navigate(item.to);
  };
  return (
    <div className="min-h-screen lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-control focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>
      {/* Desktop sidebar: wide, or a 72px rail that peeks open on hover */}
      {!focus && (
        <>
          <aside data-sidebar style={{ width: expanded ? sidebarWidth : RAIL }}
            className={`relative hidden shrink-0 transition-[width] duration-300 ease-soft lg:block ${peeking ? 'z-40' : 'z-20'}`}>
            <div {...peekHandlers} data-peeking={peeking || undefined}
              style={{ width: expanded || peeking ? sidebarWidth : RAIL }}
              className={`sticky top-0 h-screen overflow-hidden border-r border-line bg-surface transition-[width,box-shadow,border-radius] duration-300 ease-soft ${peeking ? 'rounded-r-2xl shadow-2xl shadow-slate-900/20' : ''}`}>
              <Sidebar compact={!expanded && !peeking}
                toggle={{ onClick: toggleSidebar, expanded, shortcut: '[', label: expanded ? 'Collapse sidebar' : 'Expand sidebar' }} />
            </div>
          </aside>
          {inLesson && expanded && (
            <Splitter label="Resize outline" value={sidebarWidth} range={SIDEBAR} step={16}
              fromPointer={(x) => x} onChange={setSidebarWidth} className="sticky top-0 -mr-3 hidden h-screen self-start lg:z-20 lg:flex" />
          )}
        </>
      )}

      {/* Phone drawer */}
      {drawer.state !== 'closed' && (
        <div className="fixed inset-0 z-40 lg:hidden" onKeyDown={(e) => e.key === 'Escape' && drawer.close()}>
          <div className={`absolute inset-0 bg-black/40 ${drawer.state === 'open' ? 'backdrop-in' : 'backdrop-out'}`}
            onClick={drawer.close} aria-hidden="true" />
          <aside role="dialog" aria-modal="true" aria-label="Menu"
            ref={(el) => drawer.state === 'open' && el && !el.contains(document.activeElement) && el.querySelector('a, button')?.focus()}
            onTouchStart={(e) => { e.currentTarget.dataset.x = e.touches[0].clientX; }}
            onTouchEnd={(e) => e.changedTouches[0].clientX - Number(e.currentTarget.dataset.x) < -60 && drawer.close()}
            className={`absolute inset-y-0 left-0 w-80 max-w-[85vw] rounded-r-2xl bg-surface shadow-2xl ${drawer.state === 'open' ? 'drawer-in' : 'drawer-out'}`}>
            <Sidebar onNavigate={drawer.close} toggle={{ onClick: drawer.close, label: 'Close menu', icon: 'x' }}>
              {tracksEnabled() && <TrackSwitch track={track} onTrackChange={chooseTrack} />}
              <ThemeSwitch />
            </Sidebar>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {!focus && <AppHeader track={track} onTrackChange={chooseTrack} onOpenMenu={drawer.open} onOpenSearch={() => setSearching(true)} />}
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
