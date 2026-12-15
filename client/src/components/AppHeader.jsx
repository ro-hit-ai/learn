import { Link } from 'react-router-dom';
import SegmentedControl from './SegmentedControl.jsx';
import SessionTimer from './SessionTimer.jsx';
import StreakBadge from './StreakBadge.jsx';
import ThemeSwitch from './ThemeSwitch.jsx';
import Icon from './Icon.jsx';
import { TRACKS, tracksEnabled } from '../lib/track.js';

export function TrackSwitch({ track, onTrackChange }) {
  return <SegmentedControl label="Track" options={TRACKS} value={track} onChange={onTrackChange} />;
}

// The slim bar above every signed-in page. Always one row: on phones the track and theme
// switches live in the menu drawer instead (see AppShell).
export default function AppHeader({ track, onTrackChange, onOpenMenu, onOpenSearch, sidebarShown, onToggleSidebar }) {
  const sidebarLabel = sidebarShown ? 'Collapse sidebar' : 'Expand sidebar';
  return (
    <header className="sticky top-0 z-30 flex h-header items-center gap-1 border-b border-line bg-surface px-2 sm:gap-3 sm:px-3 lg:px-8">
      <button type="button" className="btn-ghost px-2 lg:hidden" onClick={onOpenMenu}>
        <Icon name="menu" className="h-5 w-5" /> Menu
      </button>
      <button type="button" className="btn-ghost hidden h-10 w-10 justify-center rounded-full p-0 lg:-ml-4 lg:inline-flex" onClick={onToggleSidebar}
        aria-label={sidebarLabel} title={sidebarLabel} aria-expanded={sidebarShown}>
        <Icon name="menu" className="h-5 w-5" />
      </button>
      {tracksEnabled() && <span className="hidden sm:contents"><TrackSwitch track={track} onTrackChange={onTrackChange} /></span>}
      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <button type="button" className="btn-ghost px-2" onClick={onOpenSearch} aria-keyshortcuts="Control+K Meta+K" title="Search (Ctrl+K)">
          <Icon name="search" /> Search <kbd className="hidden rounded border border-line px-1 font-sans text-xs muted md:inline">Ctrl K</kbd>
        </button>
        <Link className="btn-ghost hidden px-2 sm:inline-flex" to="/scratchpad" title="Scratchpad">
          <Icon name="code" /> <span className="hidden xl:inline">Scratchpad</span><span className="sr-only xl:hidden">Scratchpad</span>
        </Link>
        <StreakBadge />
        <SessionTimer />
        <span className="hidden sm:contents"><ThemeSwitch /></span>
      </div>
    </header>
  );
}
