import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { endpoints } from '../api/client.js';
import Icon from './Icon.jsx';

const link = ({ isActive }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${isActive
    ? 'bg-indigo-50 font-medium text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`;

export default function Sidebar({ onNavigate }) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const { data } = useApi(() => endpoints.modules(), []);

  return (
    <nav className="flex h-full flex-col gap-6 p-4" aria-label="Main">
      <div className="flex items-center gap-2 px-2">
        <img src="/favicon.svg" alt="" className="h-7 w-7" />
        <span className="text-lg font-bold">MERN Sprint</span>
      </div>

      <div className="space-y-1" onClick={onNavigate}>
        <NavLink to="/" end className={link}><Icon name="home" /> Dashboard</NavLink>
        <NavLink to="/roadmap" className={link}><Icon name="calendar" /> Roadmap</NavLink>
        <NavLink to="/review" className={link}><Icon name="refresh" /> Review queue</NavLink>
        <NavLink to="/notes" className={link}><Icon name="note" /> Notes</NavLink>
      </div>

      <div className="space-y-1" onClick={onNavigate}>
        <p className="px-3 text-xs font-semibold uppercase tracking-wide muted">Modules</p>
        {data?.modules.map((m) => (
          <NavLink key={m.slug} to={`/modules/${m.slug}`} className={link}>
            <Icon name="book" /> <span className="flex-1 truncate">{m.title}</span>
            <span className="text-xs muted">{m.percent}%</span>
          </NavLink>
        ))}
      </div>

      <div className="mt-auto space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
        <button className="btn-ghost w-full justify-start" onClick={toggle}>
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} /> {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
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
