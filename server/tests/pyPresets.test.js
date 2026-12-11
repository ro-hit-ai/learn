import { PY_PRESETS, lessonFile } from '../src/seed/contentSchemas.js';
import { PY_COMMANDS } from '../../client/src/lib/shell.js';

test('the seed accepts exactly the Python command presets the Local Lab can show', () => {
  expect([...PY_PRESETS].sort()).toEqual(Object.keys(PY_COMMANDS).sort());
});

test('a lesson can use py-worker practice and Python command presets', () => {
  const lesson = {
    slug: 'x', order: 1, title: 'X',
    practice: { mode: 'py-worker', prompt: 'p', tests: [{ name: 't', code: 'assert add(1, 2) == 3' }],
      steps: [{ text: 'install', py: 'install', args: 'httpx' }] },
    assignment: { type: 'written', question: 'q' },
  };
  expect(lessonFile.safeParse(lesson).success).toBe(true);
  lesson.practice.steps[0].py = 'not-a-preset';
  expect(lessonFile.safeParse(lesson).success).toBe(false);
});
