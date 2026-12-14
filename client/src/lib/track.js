import { findLocation } from './sidebarState.js';

const KEY = 'track';

// The three tracks, in the order the sidebar lists them. 'core' is the original MERN course.
export const TRACKS = [
  { value: 'ai', label: 'AI', title: 'AI Engineer' },
  { value: 'core', label: 'Web', title: 'Web (MERN)' },
  { value: 'senior', label: 'Senior Web', title: 'Senior Web' },
];
const VALUES = TRACKS.map((t) => t.value);
// New visitors start on the AI track. Anyone who already used the app has a saved choice and keeps it.
export const DEFAULT_TRACK = 'ai';

// The one switch for the Web and Senior Web tracks. Off (the default) the app is the AI Engineer course only:
// no track switch, only AI modules in the sidebar and search, and the track never changes. Nothing is deleted:
// Web and Senior Web lessons and progress stay in the database. Turn it on with VITE_TRACKS_ENABLED=true in
// client/.env and restart `npm run dev`.
export const tracksEnabled = () => import.meta.env.VITE_TRACKS_ENABLED === 'true';

export const trackOf = (mod) => (VALUES.includes(mod?.track) ? mod.track : 'core');
export const trackTitle = (track) => TRACKS.find((t) => t.value === track)?.title ?? 'Web (MERN)';

export function loadTrack() {
  if (!tracksEnabled()) return DEFAULT_TRACK;
  try {
    const saved = localStorage.getItem(KEY);
    return VALUES.includes(saved) ? saved : DEFAULT_TRACK;
  } catch {
    return DEFAULT_TRACK;
  }
}

export function saveTrack(track) {
  // With tracks off the saved Web or Senior Web choice is left alone, ready for when they come back.
  if (!tracksEnabled()) return;
  try {
    localStorage.setItem(KEY, track);
  } catch {
    // storage blocked: the choice lasts until the page reloads
  }
}

export const modulesOfTrack = (modules, track) => modules.filter((m) => trackOf(m.module) === track);

// The modules the sidebar and search list: every track, or only AI when tracks are off.
export const visibleModules = (modules) => (tracksEnabled() ? modules : modulesOfTrack(modules, DEFAULT_TRACK));

// AI first, then Web, then Senior Web; inside a track, the server's order is kept.
export const groupByTrack = (modules) =>
  [...modules].sort((a, b) => VALUES.indexOf(trackOf(a.module)) - VALUES.indexOf(trackOf(b.module)));

// Brings that track's heading to the top of the sidebar list. Every track stays listed.
export function scrollToTrack(track) {
  // The desktop sidebar and the phone drawer both have headings; use the one on screen.
  const headings = [...document.querySelectorAll(`[data-track-heading="${track}"]`)];
  (headings.find((h) => h.offsetParent !== null) ?? headings[0])?.scrollIntoView?.({ block: 'start' });
}

// The track of the module or lesson in the address bar, or null on other pages.
export function trackOfPath(modules, pathname) {
  const { moduleSlug } = findLocation(modules, pathname);
  const found = modules.find((m) => m.module.slug === moduleSlug);
  return found ? trackOf(found.module) : null;
}
