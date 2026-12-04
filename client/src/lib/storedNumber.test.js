import { readNumber, writeNumber } from './storedNumber.js';

const range = { fallback: 50, min: 28, max: 72 };

beforeEach(() => localStorage.clear());

it('uses the default until something is saved, and ignores junk', () => {
  expect(readNumber('k', range)).toBe(50);
  localStorage.setItem('k', 'wide');
  expect(readNumber('k', range)).toBe(50);
});

it('remembers a size and keeps it inside its limits', () => {
  writeNumber('k', 61.234, range);
  expect(readNumber('k', range)).toBe(61.2);
  writeNumber('k', 999, range);
  expect(readNumber('k', range)).toBe(72);
  writeNumber('k', 0, range);
  expect(readNumber('k', range)).toBe(28);
});
