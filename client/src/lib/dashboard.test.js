import { formatMinutes, lessonIndex, nextLesson, pace, totals } from './dashboard.js';
import { modulesOfTrack } from './track.js';

const modules = [{
  module: { slug: 'js', title: 'JavaScript' },
  topics: [{
    title: 'Functions',
    lessons: [
      { slug: 'a', status: 'complete', estMinutes: 60 },
      { slug: 'b', status: 'not_started', estMinutes: 90 },
      { slug: 'c', status: 'in_progress', estMinutes: 30 },
    ],
    assessment: { id: 'x', unlocked: false, passed: false },
  }],
}];
const days = [
  { day: 1, lessons: [{ slug: 'a' }, { slug: 'b' }] },
  { day: 2, lessons: [{ slug: 'c' }, { slug: 'not-written' }] },
];
const index = lessonIndex(modules);

it('prefers a lesson already in progress', () => {
  expect(nextLesson(days, index).slug).toBe('c');
});

it('counts what is behind and what is left today', () => {
  expect(pace(days, 2, index)).toEqual({ behind: 1, todayOpen: 1, todayMinutes: 30 });
});

it('totals lessons and assessments', () => {
  expect(totals(modules)).toMatchObject({ lessons: 3, completed: 1, inProgress: 1, minutesLeft: 120, assessments: 1, passed: 0, ready: [] });
});

it('formats minutes', () => {
  expect([formatMinutes(0), formatMinutes(45), formatMinutes(120), formatMinutes(150)]).toEqual(['0 min', '45 min', '2 h', '2 h 30 min']);
});

it('measures each track on its own', () => {
  const senior = { module: { slug: 's', track: 'senior' }, topics: [{ lessons: [{ slug: 'z', status: 'not_started' }] }] };
  const ai = { module: { slug: 'ai-python', track: 'ai' }, topics: [{ lessons: [{ slug: 'py', status: 'complete' }] }] };
  const all = [...modules, senior, ai];
  expect(totals(modulesOfTrack(all, 'core')).lessons).toBe(3);
  expect(modulesOfTrack(all, 'senior')).toEqual([senior]);
  expect(totals(modulesOfTrack(all, 'ai'))).toMatchObject({ lessons: 1, completed: 1 });
});

it("includes lessons from other tracks that a track's plan reuses", async () => {
  const { trackIndex } = await import('./dashboard.js');
  const web = { module: { slug: 'web', title: 'Web', track: 'core' }, topics: [{ title: 'Tools', lessons: [{ slug: 'git-basics', status: 'not_started' }, { slug: 'css', status: 'not_started' }] }] };
  const ai = { module: { slug: 'ai-python', title: 'Python', track: 'ai' }, topics: [{ title: 'Basics', lessons: [{ slug: 'py-values', status: 'not_started' }] }] };
  const days = [{ day: 1, lessons: [{ slug: 'git-basics' }] }, { day: 2, lessons: [{ slug: 'py-values' }] }];
  const index = trackIndex([web, ai], [ai], days);
  expect([...index.keys()].sort()).toEqual(['git-basics', 'py-values']);
  expect(nextLesson(days, index).slug).toBe('git-basics');
  expect(pace(days, 1, index).todayOpen).toBe(1);

  // The borrowed lesson counts towards the AI totals; the rest of the Web module doesn't.
  const { borrowedLessons } = await import('./dashboard.js');
  const shared = borrowedLessons(index, [ai]);
  expect(shared.map((l) => l.slug)).toEqual(['git-basics']);
  expect(totals([ai], shared)).toMatchObject({ lessons: 2, completed: 0 });
});

it('in AI-only mode skips the borrowed Web lessons, so the next lesson is an AI one', async () => {
  const { studyIndex } = await import('./dashboard.js');
  const web = { module: { slug: 'web', title: 'Web', track: 'core' }, topics: [{ title: 'Tools', lessons: [{ slug: 'terminal-basics', status: 'not_started' }] }] };
  const ai = { module: { slug: 'ai-python', title: 'Python', track: 'ai' }, topics: [{ title: 'Basics', lessons: [{ slug: 'py-setup', status: 'not_started' }] }] };
  const days = [{ day: 1, lessons: [{ slug: 'terminal-basics' }] }, { day: 2, lessons: [{ slug: 'py-setup' }] }];
  const index = studyIndex([web, ai], [ai], days);
  expect([...index.keys()]).toEqual(['py-setup']);
  expect(nextLesson(days, index).slug).toBe('py-setup');
  expect(pace(days, 2, index).behind).toBe(0);
});

it('with the Web tracks on, keeps the borrowed lessons', async () => {
  vi.stubEnv('VITE_TRACKS_ENABLED', 'true');
  const { studyIndex } = await import('./dashboard.js');
  const web = { module: { slug: 'web', title: 'Web', track: 'core' }, topics: [{ title: 'Tools', lessons: [{ slug: 'terminal-basics', status: 'not_started' }] }] };
  const ai = { module: { slug: 'ai-python', title: 'Python', track: 'ai' }, topics: [{ title: 'Basics', lessons: [] }] };
  expect([...studyIndex([web, ai], [ai], [{ day: 1, lessons: [{ slug: 'terminal-basics' }] }]).keys()]).toEqual(['terminal-basics']);
  vi.unstubAllEnvs();
});
