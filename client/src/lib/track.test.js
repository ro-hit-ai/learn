import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DEFAULT_TRACK, groupByTrack, loadTrack, saveTrack, trackOf, trackOfPath, trackTitle, tracksEnabled, visibleModules } from './track.js';

const modules = [
  { module: { slug: 'js' }, topics: [{ slug: 'a', lessons: [{ slug: 'closures' }] }] },
  { module: { slug: 'senior-js', track: 'senior' }, topics: [{ slug: 'b', lessons: [{ slug: 'deep' }] }] },
  { module: { slug: 'ai-python', track: 'ai' }, topics: [{ slug: 'c', lessons: [{ slug: 'py-functions' }] }] },
];

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllEnvs());

it('finds the track of the page you are on', () => {
  expect(trackOfPath(modules, '/lessons/closures')).toBe('core');
  expect(trackOfPath(modules, '/lessons/deep')).toBe('senior');
  expect(trackOfPath(modules, '/lessons/py-functions')).toBe('ai');
  expect(trackOfPath(modules, '/modules/senior-js')).toBe('senior');
  expect(trackOfPath(modules, '/roadmap')).toBe(null);
});

it('with tracks on, starts new visitors on the AI track and keeps an earlier choice', () => {
  vi.stubEnv('VITE_TRACKS_ENABLED', 'true');
  expect(DEFAULT_TRACK).toBe('ai');
  expect(loadTrack()).toBe('ai');
  saveTrack('core'); // someone who used the Web course before
  expect(loadTrack()).toBe('core');
  localStorage.setItem('track', 'nonsense');
  expect(loadTrack()).toBe('ai');
});

it('names the tracks and lists AI first, then Web, then Senior Web', () => {
  expect([trackTitle('ai'), trackTitle('core'), trackTitle('senior')]).toEqual(['AI Engineer', 'Web (MERN)', 'Senior Web']);
  expect(trackOf({})).toBe('core');
  expect(groupByTrack(modules).map((m) => m.module.slug)).toEqual(['ai-python', 'js', 'senior-js']);
});

it('with tracks off (the default), is always AI but keeps the saved choice for later', () => {
  expect(tracksEnabled()).toBe(false);
  localStorage.setItem('track', 'core'); // someone who used the Web course before
  expect(loadTrack()).toBe('ai');
  saveTrack('ai');
  expect(localStorage.getItem('track')).toBe('core');
  expect(visibleModules(modules).map((m) => m.module.slug)).toEqual(['ai-python']);
  vi.stubEnv('VITE_TRACKS_ENABLED', 'true');
  expect(loadTrack()).toBe('core');
  expect(visibleModules(modules)).toHaveLength(3);
});
