const DAY_MS = 24 * 60 * 60 * 1000;

// Day key (YYYY-MM-DD) in the user's local time.
// tzOffsetMin is what the browser's Date#getTimezoneOffset() returns (India: -330).
export function dayKey(date, tzOffsetMin = 0) {
  return new Date(new Date(date).getTime() - tzOffsetMin * 60000).toISOString().slice(0, 10);
}

export function daysBetween(fromKey, toKey) {
  return Math.round((Date.parse(toKey) - Date.parse(fromKey)) / DAY_MS);
}

export function addDays(date, n) {
  return new Date(new Date(date).getTime() + n * DAY_MS);
}

export function parseTz(value) {
  const n = Number(value);
  return Number.isFinite(n) && Math.abs(n) <= 14 * 60 ? n : 0;
}
