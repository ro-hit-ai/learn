import { trackOfPath } from './track.js';

const modules = [
  { module: { slug: 'js' }, topics: [{ slug: 'a', lessons: [{ slug: 'closures' }] }] },
  { module: { slug: 'senior-js', track: 'senior' }, topics: [{ slug: 'b', lessons: [{ slug: 'deep' }] }] },
];

it('finds the track of the page you are on', () => {
  expect(trackOfPath(modules, '/lessons/closures')).toBe('core');
  expect(trackOfPath(modules, '/lessons/deep')).toBe('senior');
  expect(trackOfPath(modules, '/modules/senior-js')).toBe('senior');
  expect(trackOfPath(modules, '/roadmap')).toBe(null);
});
