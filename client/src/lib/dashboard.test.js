import { formatMinutes, lessonIndex, nextLesson, pace, totals } from './dashboard.js';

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
