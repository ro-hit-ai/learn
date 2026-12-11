import { expect, it } from 'vitest';
import { weeksOf } from './Roadmap.jsx';

it('keeps the Web plan in four weeks and splits longer plans into 6-day weeks', () => {
  expect(weeksOf(30)).toEqual([[1, 7], [8, 14], [15, 21], [22, 30]]);
  const ai = weeksOf(72);
  expect(ai).toHaveLength(12);
  expect(ai[0]).toEqual([1, 6]);
  expect(ai[11]).toEqual([67, 72]);
  expect(weeksOf(8)).toEqual([[1, 6], [7, 8]]);
});
