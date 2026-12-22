import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCurriculum } from '../context/CurriculumContext.jsx';
import CurriculumTree from './CurriculumTree.jsx';
import Icon from './Icon.jsx';
import { groupByTrack, visibleModules } from '../lib/track.js';
import { loadLastLessonAnywhere, loadRecentLessons, nextLessonAnywhere, overallPercent } from '../lib/moduleProgress.js';
import { lessonIndex } from '../lib/dashboard.js';
import { filterModules } from '../lib/courseFilter.js';
import { usePhoto } from '../lib/photo.js';

export const NAV = [
  { to: '/', end: true, icon: 'home', label: 'Dashboard' },
  { to: '/roadmap', icon: 'calendar', label: 'Roadmap' },
  { to: '/review', icon: 'refresh', label: 'Review queue' },
  { to: '/notes', icon: 'note', label: 'Notes' },
  { to: '/scratchpad', icon: 'code', label: 'Scratchpad' },
];

// Every row is 48px wide in the 72px rail with its icon centred, and keeps the icon at the same
// spot when the sidebar is wide. So collapsing only clips and fades the labels: nothing jumps.
const row = 'mx-3 flex items-center rounded-full pl-3.5 pr-3 text-sm transition-colors duration-150';
const navClass = ({ isActive }) =>
  `${row} h-9 gap-4 ${isActive
    ? 'bg-indigo-100 font-semibold text-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-100'
    : 'text-slate-700 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800 dark:active:bg-slate-700'}`;
const fade = (compact) =>
  `min-w-0 truncate transition-opacity duration-200 ease-soft ${compact ? 'opacity-0' : 'opacity-100'}`;

// A ring around the play icon fills up as you finish lessons, so progress shows even in the rail.
function ProgressRing({ percent }) {
  const r = 12;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative flex h-7 w-7 shrink-0 items-center justify-center">
      <svg viewBox="0 0 28 28" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="14" cy="14" r={r} fill="none" strokeWidth="2.5" className="stroke-indigo-200 dark:stroke-indigo-800" />
        <circle cx="14" cy="14" r={r} fill="none" strokeWidth="2.5" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)}
          className="stroke-indigo-600 transition-[stroke-dashoffset] duration-500 ease-soft dark:stroke-indigo-300" />
      </svg>
      <Icon name="play" className="h-3.5 w-3.5" />
    </span>
  );
}

// Gmail's "Compose": the one big button. It goes to the lesson you were on, or the next one.
function ContinueButton({ modules, compact }) {
  const next = modules ? nextLessonAnywhere(modules, loadLastLessonAnywhere()) : null;
  if (!next) return null;
  const { lesson, started } = next;
  const verb = started ? 'Continue' : 'Start learning';
  const percent = overallPercent(modules);
  return (
    <Link to={`/lessons/${lesson.slug}`} title={compact ? `${verb}: ${lesson.title} (${percent}% of the course done)` : undefined}
      className="mx-3 flex h-12 shrink-0 items-center gap-2.5 rounded-2xl bg-indigo-100 pl-2.5 pr-4 text-indigo-950 shadow-sm transition-[box-shadow,background-color] duration-200 ease-soft hover:bg-indigo-200/70 hover:shadow-md dark:bg-indigo-900/60 dark:text-indigo-50 dark:hover:bg-indigo-900">
      <ProgressRing percent={percent} />
      <span className={`flex flex-col leading-tight ${fade(compact)}`}>
        <span className="text-sm font-semibold">{verb}</span>
        <span className="truncate text-xs opacity-80"><span className="sr-only">: </span>{lesson.title}</span>
        <span className="sr-only">, {percent}% of the course done</span>
      </span>
    </Link>
  );
}

// How many review cards are due. Asked again on every page change, so it drops as you review.
function useDueCount(pathname) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let live = true;
    endpoints.review()
      .then((r) => live && setCount(r?.due?.length ?? 0))
      .catch(() => {});
    return () => { live = false; };
  }, [pathname]);
  return count;
}

// The course list keeps its scroll position across reloads, peeks and the phone menu.
const SCROLL_KEY = 'mern-sprint:sidebar-scroll';
function useRememberedScroll(ready) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (!ready || !ref.current) return;
    ref.current.scrollTop = Number(sessionStorage.getItem(SCROLL_KEY)) || 0;
  }, [ready]);
  const onScroll = (e) => sessionStorage.setItem(SCROLL_KEY, String(Math.round(e.currentTarget.scrollTop)));
  return { ref, onScroll };
}

function RecentLessons({ modules, pathname }) {
  const index = useMemo(() => lessonIndex(modules), [modules]);
  // Read again on every page change: opening a lesson moves it to the top.
  const recent = useMemo(() => loadRecentLessons().map((slug) => index.get(slug)).filter(Boolean), [index, pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  if (recent.length === 0) return null;
  return (
    <section aria-labelledby="recent-heading" className="mb-3">
      <p id="recent-heading" className="mb-1 px-3 pt-1 text-xs font-semibold uppercase tracking-wide muted">Recent</p>
      <ul className="space-y-0.5">
        {recent.map((l) => (
          <li key={l.slug}>
            <NavLink to={`/lessons/${l.slug}`}
              className={({ isActive }) => `flex items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] transition-colors duration-150 ${isActive
                ? 'bg-indigo-50 font-medium text-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-100'
                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}>
              <Icon name={l.status === 'complete' ? 'checkCircle' : 'clock'} className="h-4 w-4 shrink-0 muted" />
              <span className="min-w-0 truncate">{l.title}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CourseFilter({ value, onChange }) {
  return (
    <div className="relative mx-1 mb-2">
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 muted" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape' && value) { e.stopPropagation(); onChange(''); } }}
        aria-label="Filter courses" placeholder="Filter courses"
        className="h-9 w-full rounded-full border border-transparent bg-slate-100 pl-9 pr-3 text-sm outline-none transition-colors duration-150 placeholder:text-slate-500 focus:border-indigo-400 focus:bg-surface dark:bg-slate-800 dark:placeholder:text-slate-400" />
    </div>
  );
}

// Your own picture (the cartoon or photo in client/public, git-ignored); a crescent-moon badge until it exists.
function Avatar({ name, compact }) {
  const photo = usePhoto();
  const base = 'h-9 w-9 shrink-0 rounded-full ring-2 ring-slate-200 dark:ring-slate-700';
  return photo ? (
    <span title={compact ? name : undefined} className={`${base} overflow-hidden`}>
      <img src={photo.badge ?? photo.src} alt="" className="h-full w-full object-cover"
        style={photo.badgeZoom ? { transform: `scale(${photo.badgeZoom})`, transformOrigin: '50% 45%' } : undefined} />
    </span>
  ) : (
    <span aria-hidden="true" title={compact ? name : undefined}
      className={`${base} flex items-center justify-center bg-slate-900 text-slate-50 dark:bg-slate-100 dark:text-slate-900`}>
      <Icon name="moon" className="h-5 w-5" />
    </span>
  );
}

export default function Sidebar({ onNavigate, compact = false, toggle, children }) {
  const { user, logout } = useAuth();
  const { modules, error, refresh } = useCurriculum();
  const { pathname } = useLocation();
  const shown = modules ? visibleModules(modules) : null;
  const due = useDueCount(pathname);
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => (shown ? filterModules(groupByTrack(shown), query) : null), [modules, query]); // eslint-disable-line react-hooks/exhaustive-deps
  const scroll = useRememberedScroll(!compact && Boolean(shown));

  // In the mobile drawer, close it only when a link is followed (not when a dropdown is toggled).
  const closeOnLink = (e) => e.target.closest('a') && onNavigate?.();

  return (
    <nav className="flex h-full flex-col gap-3 py-2" aria-label="Main" onClick={closeOnLink} data-compact={compact || undefined}>
      {/* The collapse/expand (or, on phones, close) button sits where Gmail keeps it. */}
      {toggle && (
        <div className="mx-3 flex h-12 shrink-0 items-center">
          <button type="button" onClick={toggle.onClick} aria-label={toggle.label}
            title={toggle.shortcut ? `${toggle.label} (${toggle.shortcut})` : toggle.label}
            aria-expanded={toggle.expanded} aria-keyshortcuts={toggle.shortcut}
            className="flex h-12 w-12 items-center justify-center rounded-full text-slate-700 transition-colors duration-150 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800 dark:active:bg-slate-700">
            <Icon name={toggle.icon ?? 'menu'} className="h-5 w-5" />
          </button>
        </div>
      )}
      {/* Phone-only controls that don't fit in the header. */}
      {children && <div className="flex flex-wrap items-center gap-2 px-5 sm:hidden">{children}</div>}

      <ContinueButton modules={shown} compact={compact} />

      <ul className="space-y-0.5">
        {NAV.map((item) => {
          const badge = item.to === '/review' ? due : 0;
          return (
            <li key={item.to}>
              <NavLink to={item.to} end={item.end} className={navClass}
                title={compact ? (badge ? `${item.label} (${badge} due)` : item.label) : undefined}>
                <span className="relative shrink-0">
                  <Icon name={item.icon} className="h-5 w-5" />
                  {badge > 0 && compact && (
                    <span aria-hidden="true" className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-surface" />
                  )}
                </span>
                <span className={`flex-1 ${fade(compact)}`}>{item.label}</span>
                {badge > 0 && (
                  <span className={`rounded-full bg-rose-100 px-2 text-xs font-semibold tabular-nums text-rose-800 dark:bg-rose-950 dark:text-rose-200 ${fade(compact)}`}>
                    {badge}<span className="sr-only"> due</span>
                  </span>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>

      <div ref={scroll.ref} onScroll={scroll.onScroll} className="scroll-soft relative min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {compact ? null : shown ? (
          <div className="fade-in">
            {!query && <RecentLessons modules={shown} pathname={pathname} />}
            <p className="mb-1 px-3 pt-1 text-xs font-semibold uppercase tracking-wide muted">Courses</p>
            <CourseFilter value={query} onChange={setQuery} />
            {filtered.length > 0
              ? <CurriculumTree modules={filtered} pathname={pathname} expandAll={Boolean(query.trim())} />
              : <p className="px-3 py-2 text-xs muted" role="status">Nothing matches "{query}".</p>}
          </div>
        ) : error ? (
          <p className="px-3 text-xs text-slate-600 dark:text-slate-300">
            Could not load modules. <button className="underline" onClick={refresh}>Try again</button>
          </p>
        ) : (
          <p className="px-3 text-xs muted" role="status">Loading modules...</p>
        )}
      </div>

      <div className="mx-3 flex h-12 shrink-0 items-center gap-3 border-t border-line pl-1.5 pt-2">
        <Avatar name={user?.name} compact={compact} />
        <span className={`flex-1 text-sm ${fade(compact)}`}>{user?.name}</span>
        <button className={`btn-ghost rounded-full px-2 ${compact ? 'invisible' : ''}`} onClick={logout} aria-label="Log out" title="Log out">
          <Icon name="logout" />
        </button>
      </div>
    </nav>
  );
}
