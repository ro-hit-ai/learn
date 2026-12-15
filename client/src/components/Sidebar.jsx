import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCurriculum } from '../context/CurriculumContext.jsx';
import CurriculumTree from './CurriculumTree.jsx';
import Icon from './Icon.jsx';
import { groupByTrack, visibleModules } from '../lib/track.js';
import { loadLastLessonAnywhere, nextLessonAnywhere } from '../lib/moduleProgress.js';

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

// Gmail's "Compose": the one big button. It goes to the lesson you were on, or the next one.
function ContinueButton({ modules, compact }) {
  const next = modules ? nextLessonAnywhere(modules, loadLastLessonAnywhere()) : null;
  if (!next) return null;
  const { lesson, started } = next;
  const verb = started ? 'Continue' : 'Start learning';
  return (
    <Link to={`/lessons/${lesson.slug}`} title={compact ? `${verb}: ${lesson.title}` : undefined}
      className="mx-3 flex h-12 items-center gap-3 rounded-2xl bg-indigo-100 pl-3.5 pr-4 text-indigo-950 shadow-sm transition-[box-shadow,background-color] duration-200 ease-soft hover:bg-indigo-200/70 hover:shadow-md dark:bg-indigo-900/60 dark:text-indigo-50 dark:hover:bg-indigo-900">
      <Icon name="play" className="h-5 w-5 shrink-0" />
      <span className={`flex flex-col leading-tight ${fade(compact)}`}>
        <span className="text-sm font-semibold">{verb}</span>
        <span className="truncate text-xs opacity-80"><span className="sr-only">: </span>{lesson.title}</span>
      </span>
    </Link>
  );
}

// Your own picture from client/public/avatar.png (not committed: add any image you have the
// right to use). Until it exists, a crescent-moon badge stands in.
function Avatar({ name, compact }) {
  const [missing, setMissing] = useState(false);
  const base = 'h-9 w-9 shrink-0 rounded-full ring-2 ring-slate-200 dark:ring-slate-700';
  return missing ? (
    <span aria-hidden="true" title={compact ? name : undefined}
      className={`${base} flex items-center justify-center bg-slate-900 text-slate-50 dark:bg-slate-100 dark:text-slate-900`}>
      <Icon name="moon" className="h-5 w-5" />
    </span>
  ) : (
    <img src="/avatar.png" alt="" title={compact ? name : undefined} onError={() => setMissing(true)}
      className={`${base} object-cover`} />
  );
}

export default function Sidebar({ onNavigate, compact = false, toggle, children }) {
  const { user, logout } = useAuth();
  const { modules, error, refresh } = useCurriculum();
  const { pathname } = useLocation();
  const shown = modules ? visibleModules(modules) : null;

  // In the mobile drawer, close it only when a link is followed (not when a dropdown is toggled).
  const closeOnLink = (e) => e.target.closest('a') && onNavigate?.();

  return (
    <nav className="flex h-full flex-col gap-3 py-2" aria-label="Main" onClick={closeOnLink} data-compact={compact || undefined}>
      {/* The collapse/expand (or, on phones, close) button sits where Gmail keeps it. */}
      {toggle && (
        <div className="mx-3 flex h-12 shrink-0 items-center">
          <button type="button" onClick={toggle.onClick} aria-label={toggle.label} title={toggle.label}
            aria-expanded={toggle.expanded}
            className="flex h-12 w-12 items-center justify-center rounded-full text-slate-700 transition-colors duration-150 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800 dark:active:bg-slate-700">
            <Icon name={toggle.icon ?? 'menu'} className="h-5 w-5" />
          </button>
        </div>
      )}
      {/* Phone-only controls that don't fit in the header. */}
      {children && <div className="flex flex-wrap items-center gap-2 px-5 sm:hidden">{children}</div>}

      <ContinueButton modules={shown} compact={compact} />

      <ul className="space-y-0.5">
        {NAV.map((item) => (
          <li key={item.to}>
            <NavLink to={item.to} end={item.end} className={navClass} title={compact ? item.label : undefined}>
              <Icon name={item.icon} className="h-5 w-5 shrink-0" />
              <span className={fade(compact)}>{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="scroll-soft relative min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {compact ? null : shown ? (
          <div className="fade-in">
            <p className="mb-1 px-3 pt-1 text-xs font-semibold uppercase tracking-wide muted">Courses</p>
            <CurriculumTree modules={groupByTrack(shown)} pathname={pathname} />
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
