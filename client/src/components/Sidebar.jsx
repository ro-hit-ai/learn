import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCurriculum } from '../context/CurriculumContext.jsx';
import CurriculumTree from './CurriculumTree.jsx';
import Icon from './Icon.jsx';

const link = ({ isActive }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${isActive
    ? 'bg-indigo-50 font-medium text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`;

export default function Sidebar({ onNavigate, children }) {
  const { user, logout } = useAuth();
  const { modules, error, refresh } = useCurriculum();
  const { pathname } = useLocation();

  // In the mobile drawer, close it only when a link is followed (not when a dropdown is toggled).
  const closeOnLink = (e) => e.target.closest('a') && onNavigate?.();

  return (
    <nav className="flex h-full flex-col gap-4 p-3" aria-label="Main" onClick={closeOnLink}>
      <div className="flex items-center gap-2 px-2 pt-1">
        <img src="/favicon.svg" alt="" className="h-7 w-7" />
        <span className="text-lg font-bold">MERN Sprint</span>
      </div>
      {/* Phone-only controls that don't fit in the header. */}
      {children && <div className="flex flex-wrap items-center gap-2 px-2 sm:hidden">{children}</div>}

      <div className="space-y-1">
        <NavLink to="/" end className={link}><Icon name="home" /> Dashboard</NavLink>
        <NavLink to="/roadmap" className={link}><Icon name="calendar" /> Roadmap</NavLink>
        <NavLink to="/review" className={link}><Icon name="refresh" /> Review queue</NavLink>
        <NavLink to="/notes" className={link}><Icon name="note" /> Notes</NavLink>
        <NavLink to="/scratchpad" className={link}><Icon name="code" /> Scratchpad</NavLink>
      </div>

      <div className="relative min-h-0 flex-1 overflow-y-auto pb-2">
        <h2 data-track-heading="core" className="mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Core modules</h2>
        {modules ? (
          <CurriculumTree modules={modules} pathname={pathname} />
        ) : error ? (
          <p className="px-2 text-xs text-slate-600 dark:text-slate-300">
            Could not load modules. <button className="underline" onClick={refresh}>Try again</button>
          </p>
        ) : (
          <p className="px-2 text-xs muted" role="status">Loading modules...</p>
        )}
      </div>

      <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
        <div className="flex items-center gap-2 px-3 text-sm">
          <span className="flex-1 truncate muted">{user?.name}</span>
          <button className="btn-ghost px-2" onClick={logout} aria-label="Log out" title="Log out">
            <Icon name="logout" />
          </button>
        </div>
      </div>
    </nav>
  );
}
