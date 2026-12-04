import { describe, expect, it } from 'vitest';
import { buildTestFiles } from './sandpackTests.js';

describe('buildTestFiles', () => {
  it('adds nothing when a lesson has no tests', () => {
    expect(buildTestFiles([])).toEqual({});
    expect(buildTestFiles(undefined)).toEqual({});
  });

  it('builds a hidden test file and helper file', () => {
    const files = buildTestFiles([{ name: 'shows "Hi"', code: 'await render(App);' }]);
    expect(Object.keys(files)).toEqual(['/lessonTest.js', '/App.test.js']);
    expect(Object.values(files).every((f) => f.hidden)).toBe(true);
    expect(files['/App.test.js'].code).toContain('test("shows \\"Hi\\""');
    expect(files['/App.test.js'].code).toContain('await render(App);');
  });
});
