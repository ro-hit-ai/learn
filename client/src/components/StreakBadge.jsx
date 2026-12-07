import { Link, useLocation } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import Icon from './Icon.jsx';

// Day streak, refreshed when you change page. Stays quiet if it cannot be loaded.
export default function StreakBadge() {
  const { pathname } = useLocation();
  const { data } = useApi(() => endpoints.stats(), [pathname]);
  if (!data) return null;
  const label = `${data.streak} day streak`;
  return (
    <Link to="/" className="btn-ghost gap-1.5 px-2 tabular-nums" aria-label={label} title={label}>
      <Icon name="fire" />
      <span>{data.streak}</span>
      <span className="text-xs muted" aria-hidden="true">
        <span className="md:hidden">{data.streak === 1 ? 'day' : 'days'}</span>
        <span className="hidden md:inline">day streak</span>
      </span>
    </Link>
  );
}
