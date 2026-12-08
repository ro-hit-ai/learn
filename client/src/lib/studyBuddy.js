// Study buddy: the on/off setting for the 3D avatar, and the generic tips.
// The setting lives in this browser only (localStorage).

const KEY = 'mern-sprint:study-buddy';

const matches = (query) => window.matchMedia?.(query).matches ?? false;

// Off by default on phones (small or touch-only screens) and when the user asked for less motion.
export function defaultAvatarOn() {
  return !(matches('(max-width: 767px)') || matches('(pointer: coarse)') || matches('(prefers-reduced-motion: reduce)'));
}

export function loadAvatarOn() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'on') return true;
    if (saved === 'off') return false;
  } catch {
    // storage blocked: fall through to the default
  }
  return defaultAvatarOn();
}

export function storeAvatarOn(on) {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // storage blocked: the choice lasts until the page reloads
  }
}

export const MOTIVATION_TIPS = [
  'Small steps every day beat one long session a week.',
  'Stuck for 20 minutes? Write down what you tried, then take a short walk.',
  'Explain today’s lesson out loud. If you can teach it, you know it.',
  'Read the error message slowly. It usually tells you the line.',
  'Finish one lesson before opening the next tab.',
  'Revisit yesterday’s revision card for two minutes before you start.',
  'Type the examples yourself instead of copying them.',
];

export const SCRATCHPAD_TIPS = [
  'Try a tiny version first: one function, one console.log.',
  'Save snippets you want to come back to. They stay in this browser.',
  'Press Ctrl+Enter to run your code.',
  'Change one thing at a time, then run again.',
  'Predict the output before you press Run.',
];

// Same tip all day, a different one tomorrow.
export function tipOfTheDay(tips, date = new Date()) {
  const day = Math.floor(date.getTime() / 86_400_000);
  return tips[day % tips.length];
}
