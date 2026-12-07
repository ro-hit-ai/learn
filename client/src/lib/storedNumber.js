import { useCallback, useSyncExternalStore } from 'react';

// A number the person chooses (pane width, font size), kept in localStorage and shared by
// every component that reads the same key.
const listeners = new Set();
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export function readNumber(key, { fallback, min, max }) {
  const raw = localStorage.getItem(key);
  const n = raw === null ? NaN : Number(raw);
  return Number.isFinite(n) ? clamp(n, min, max) : fallback;
}

export function writeNumber(key, value, { min, max }) {
  localStorage.setItem(key, String(Math.round(clamp(value, min, max) * 10) / 10));
  listeners.forEach((fn) => fn());
}

export function useStoredNumber(key, range) {
  const value = useSyncExternalStore(subscribe, () => readNumber(key, range));
  const { min, max } = range;
  const set = useCallback((n) => writeNumber(key, n, { min, max }), [key, min, max]);
  return [value, set];
}

export const SIDEBAR = { key: 'mern-sprint:pane:sidebar', fallback: 288, min: 220, max: 440 };
export const READING = { key: 'mern-sprint:pane:reading', fallback: 50, min: 28, max: 72 };
export const THEORY_SIZE = { key: 'mern-sprint:font:theory', fallback: 17.5, min: 14.5, max: 22.5 };
export const EDITOR_SIZE = { key: 'mern-sprint:font:editor', fallback: 14, min: 11, max: 22 };
export const TASK_OPEN = { key: 'mern-sprint:task-open', fallback: 0, min: 0, max: 1 };
