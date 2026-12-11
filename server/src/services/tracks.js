// The three learning tracks. Old data without a track belongs to 'core' (the MERN Web track).
export const TRACKS = ['ai', 'core', 'senior'];

// A track from a query string or body; anything unknown means 'core', as before tracks existed.
export const parseTrack = (value) => (TRACKS.includes(value) ? value : 'core');

// Which plan file feeds which track. Senior Web has no day plan.
export const PLAN_FILES = [
  { track: 'core', file: '30-day-plan.json' },
  { track: 'ai', file: 'ai-plan.json' },
];

// Day checks for the original Web plan keep their old keys ("4"), so existing ticks survive.
export const dayCheckKey = (track, day) => (track === 'core' ? String(day) : `${track}:${day}`);
