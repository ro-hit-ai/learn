import { resumeLesson, topicProgress } from './moduleProgress.js';

const lesson = (slug, status) => ({ slug, status });
const topics = [
  { slug: 'a', lessons: [lesson('one', 'complete'), lesson('two', 'not_started')] },
  { slug: 'b', lessons: [lesson('three', 'in_progress'), lesson('four', 'not_started')] },
];

it('reports each topic status and percentage', () => {
  expect(topicProgress(topics[0])).toMatchObject({ done: 1, total: 2, percent: 50, status: 'in_progress' });
  expect(topicProgress({ lessons: [lesson('x', 'complete')] }).status).toBe('complete');
  expect(topicProgress({ lessons: [lesson('x', 'not_started')] }).status).toBe('not_started');
  expect(topicProgress({ lessons: [] }).status).toBe('empty');
});

it('continues with the last opened lesson, then one in progress', () => {
  expect(resumeLesson(topics, 'four').lesson.slug).toBe('four');
  expect(resumeLesson(topics, 'one').lesson.slug).toBe('three'); // "one" is already finished
  expect(resumeLesson(topics, null).lesson.slug).toBe('three');
});

it('offers a start on a fresh module and nothing on a finished one', () => {
  expect(resumeLesson([{ lessons: [lesson('x', 'not_started')] }], null)).toMatchObject({ started: false });
  expect(resumeLesson([{ lessons: [lesson('x', 'complete')] }], null)).toBeNull();
});
