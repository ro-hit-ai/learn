import { elapsed, formatClock, loadTimer, saveTimer, toggleTimer } from './sessionTimer.js';

it('counts while running and stands still while paused', () => {
  let timer = loadTimer(1000);
  expect(elapsed(timer, 6000)).toBe(5000);
  timer = toggleTimer(timer, 6000); // pause
  expect(elapsed(timer, 90000)).toBe(5000);
  timer = toggleTimer(timer, 90000); // resume
  expect(elapsed(timer, 92000)).toBe(7000);
  saveTimer(timer);
  expect(loadTimer(0)).toEqual(timer);
});

it('formats minutes and hours', () => {
  expect(formatClock(7000)).toBe('0:07');
  expect(formatClock(750000)).toBe('12:30');
  expect(formatClock(3909000)).toBe('1:05:09');
});
