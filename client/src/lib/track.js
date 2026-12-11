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

export const trackOf = (mod) => (VALUES.includes(mod?.track) ? mod.track : 'core');
export const trackTitle = (track) => TRACKS.find((t) => t.value === track)?.title ?? 'Web (MERN)';

export function loadTrack() {
  try {
    const saved = localStorage.getItem(KEY);
    return VALUES.includes(saved) ? saved : DEFAULT_TRACK;
  } catch {
    return DEFAULT_TRACK;
  }
}

export function saveTrack(track) {
  try {
    localStorage.setItem(KEY, track);
  } catch {
    // storage blocked: the choice lasts until the page reloads
  }
}

export const modulesOfTrack = (modules, track) => modules.filter((m) => trackOf(m.module) === track);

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
