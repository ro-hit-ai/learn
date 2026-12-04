import { earnsPlacement } from '../src/services/placement.js';
import { gradeQuestions, isCorrect, publicQuestion } from '../src/services/scoring.js';
import { computeStatus } from '../src/services/progress.js';
import { computeStreak } from '../src/controllers/statsController.js';

describe('isCorrect', () => {
  test('mcq compares option index', () => {
    expect(isCorrect({ type: 'mcq', answer: 1 }, 1)).toBe(true);
    expect(isCorrect({ type: 'mcq', answer: 1 }, '1')).toBe(true);
    expect(isCorrect({ type: 'mcq', answer: 1 }, 2)).toBe(false);
  });

  test('multi needs exactly the right set, in any order', () => {
    const q = { type: 'multi', answer: [0, 2] };
    expect(isCorrect(q, [2, 0])).toBe(true);
    expect(isCorrect(q, [0])).toBe(false);
    expect(isCorrect(q, [0, 1, 2])).toBe(false);
  });

  test('predict-output ignores surrounding whitespace and blank lines', () => {
    const q = { type: 'predict-output', answer: '1\n2' };
    expect(isCorrect(q, '  1\r\n\n2 ')).toBe(true);
    expect(isCorrect(q, '1 2')).toBe(false);
  });

  test('short accepts any listed answer, case-insensitive', () => {
    const q = { type: 'short', answer: ['key'] };
    expect(isCorrect(q, 'The KEY prop')).toBe(true);
    expect(isCorrect(q, 'id')).toBe(false);
  });

  test('empty answers are wrong', () => {
    expect(isCorrect({ type: 'short', answer: [''] }, '')).toBe(false);
  });
});

describe('gradeQuestions', () => {
  const questions = [
    { key: 'a', type: 'mcq', answer: 0, tag: 'x' },
    { key: 'b', type: 'mcq', answer: 0, tag: 'y' },
    { key: 'c', type: 'mcq', answer: 0, tag: 'y' },
  ];

  test('scores as a percent and collects unique weak tags', () => {
    const r = gradeQuestions(questions, { a: 0, b: 1, c: 1 }, 70);
    expect(r.score).toBe(33);
    expect(r.passed).toBe(false);
    expect(r.weakTags).toEqual(['y']);
  });

  test('passes at the pass mark', () => {
    expect(gradeQuestions(questions, { a: 0, b: 0, c: 0 }, 70).passed).toBe(true);
  });

  test('publicQuestion never leaks the answer or explanation', () => {
    const pq = publicQuestion({ key: 'a', type: 'mcq', prompt: 'p', options: ['x'], answer: 0, explanation: 'e' });
    expect(pq).not.toHaveProperty('answer');
    expect(pq).not.toHaveProperty('explanation');
  });
});

describe('lesson status', () => {
  test('complete only when all three steps are done', () => {
    expect(computeStatus({ theoryRead: true, practiceRun: true, assignmentSubmitted: true })).toBe('complete');
    expect(computeStatus({ theoryRead: true })).toBe('in_progress');
    expect(computeStatus({})).toBe('not_started');
  });
});

describe('computeStreak', () => {
  const now = new Date('2026-03-10T12:00:00Z');
  test('counts consecutive days ending today', () => {
    const dates = ['2026-03-10T08:00:00Z', '2026-03-09T08:00:00Z', '2026-03-08T08:00:00Z', '2026-03-05T08:00:00Z'];
    expect(computeStreak(dates, 0, now)).toBe(3);
  });
  test('a streak survives until the end of today', () => {
    expect(computeStreak(['2026-03-09T08:00:00Z'], 0, now)).toBe(1);
  });
  test('missing yesterday breaks it', () => {
    expect(computeStreak(['2026-03-08T08:00:00Z'], 0, now)).toBe(0);
  });
});

test('placement needs a topic assessment and at least 70%', () => {
  expect(earnsPlacement({ scope: 'topic' }, 70)).toBe(true);
  expect(earnsPlacement({ scope: 'topic' }, 69)).toBe(false);
  expect(earnsPlacement({ scope: 'module' }, 100)).toBe(false);
});
