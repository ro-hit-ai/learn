// A study-session clock kept in sessionStorage: it survives reloads, and a new tab starts from zero.
// State: { total: ms counted before the current run, since: timestamp of the current run, or null when paused }
const KEY = 'session-timer';

export function loadTimer(now = Date.now()) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY));
    if (typeof saved?.total === 'number') return saved;
  } catch {
    // unreadable storage: start fresh
  }
  return { total: 0, since: now };
}

export const saveTimer = (state) => sessionStorage.setItem(KEY, JSON.stringify(state));
export const elapsed = (state, now = Date.now()) => state.total + (state.since === null ? 0 : now - state.since);
export const toggleTimer = (state, now = Date.now()) =>
  state.since === null ? { total: state.total, since: now } : { total: elapsed(state, now), since: null };

// 0:07, 12:30, 1:05:09
export function formatClock(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const two = (n) => String(n).padStart(2, '0');
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  return hours ? `${hours}:${two(minutes)}:${two(s % 60)}` : `${minutes}:${two(s % 60)}`;
}
