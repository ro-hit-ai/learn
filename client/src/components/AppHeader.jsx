import { Link } from 'react-router-dom';
import SegmentedControl from './SegmentedControl.jsx';
import SessionTimer from './SessionTimer.jsx';
import StreakBadge from './StreakBadge.jsx';
import ThemeSwitch from './ThemeSwitch.jsx';
import Icon from './Icon.jsx';

const tracks = [
  { value: 'core', label: 'Core' },
  { value: 'senior', label: 'Senior' },
];

// The slim bar above every signed-in page.
export default function AppHeader({ track, onTrackChange, onOpenMenu, onOpenSearch }) {
  return (
    <header className="sticky top-0 z-30 flex min-h-header flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-surface px-3 py-1.5 lg:h-header lg:flex-nowrap lg:px-8 lg:py-0">
      <button className="btn-ghost px-2 lg:hidden" onClick={onOpenMenu} aria-label="Open menu"><Icon name="menu" className="h-5 w-5" /></button>
      <SegmentedControl label="Track" options={tracks} value={track} onChange={onTrackChange} />
      <div className="ml-auto flex items-center gap-1 sm:gap-3">
        <button type="button" className="btn-ghost px-2" onClick={onOpenSearch} aria-label="Search (Ctrl+K)" aria-keyshortcuts="Control+K Meta+K" title="Search (Ctrl+K)">
          <Icon name="search" /> <kbd className="hidden text-xs md:inline">Ctrl K</kbd>
        </button>
        <Link className="btn-ghost px-2" to="/scratchpad" aria-label="Scratchpad" title="Scratchpad"><Icon name="code" /></Link>
        <StreakBadge />
        <SessionTimer />
        <ThemeSwitch />
      </div>
    </header>
  );
}
