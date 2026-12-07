import { findLocation } from './sidebarState.js';

const KEY = 'track';
export const trackOf = (mod) => (mod?.track === 'senior' ? 'senior' : 'core');
export const loadTrack = () => (localStorage.getItem(KEY) === 'senior' ? 'senior' : 'core');
export const saveTrack = (track) => localStorage.setItem(KEY, track);

// Brings that track's heading to the top of the sidebar list. Both tracks stay listed.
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
