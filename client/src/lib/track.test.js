import { beforeEach, expect, it } from 'vitest';
import { DEFAULT_TRACK, groupByTrack, loadTrack, saveTrack, trackOf, trackOfPath, trackTitle } from './track.js';

const modules = [
  { module: { slug: 'js' }, topics: [{ slug: 'a', lessons: [{ slug: 'closures' }] }] },
  { module: { slug: 'senior-js', track: 'senior' }, topics: [{ slug: 'b', lessons: [{ slug: 'deep' }] }] },
  { module: { slug: 'ai-python', track: 'ai' }, topics: [{ slug: 'c', lessons: [{ slug: 'py-functions' }] }] },
];

beforeEach(() => localStorage.clear());

it('finds the track of the page you are on', () => {
  expect(trackOfPath(modules, '/lessons/closures')).toBe('core');
  expect(trackOfPath(modules, '/lessons/deep')).toBe('senior');
  expect(trackOfPath(modules, '/lessons/py-functions')).toBe('ai');
  expect(trackOfPath(modules, '/modules/senior-js')).toBe('senior');
  expect(trackOfPath(modules, '/roadmap')).toBe(null);
});

it('starts new visitors on the AI track and keeps an earlier choice', () => {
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
