import { findLocation } from './sidebarState.js';

const KEY = 'track';
export const trackOf = (mod) => (mod?.track === 'senior' ? 'senior' : 'core');
export const loadTrack = () => (localStorage.getItem(KEY) === 'senior' ? 'senior' : 'core');
export const saveTrack = (track) => localStorage.setItem(KEY, track);

// The track of the module or lesson in the address bar, or null on other pages.
export function trackOfPath(modules, pathname) {
  const { moduleSlug } = findLocation(modules, pathname);
  const found = modules.find((m) => m.module.slug === moduleSlug);
  return found ? trackOf(found.module) : null;
}
