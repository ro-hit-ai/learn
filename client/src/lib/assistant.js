// The assistant's reactions, and the small bit of logic behind its quick actions.
// Pages announce what happened with react(); the dock listens. Nothing here calls any service.

// Each reaction: the avatar's face, one line of plain text, and a priority.
export const REACTIONS = {
  login: { face: 'happy', priority: 1, text: 'Welcome back! Click me if you need a shortcut.' },
  lesson: { face: 'happy', priority: 2, text: 'Lesson complete. Nice work.' },
  test: { face: 'happy', priority: 3, text: 'You passed the test.' },
  module: { face: 'surprised', priority: 4, text: 'You finished a whole module!' },
  error: { face: 'sad', priority: 1, text: 'Your code threw an error. The error coach explains it.' },
  idle: { face: 'relaxed', priority: 0, text: 'No activity for 10 minutes, so I am taking a rest.' },
  focus: { face: 'happy', priority: 2, text: 'Focus session finished. Take a short break.' },
};

// A reaction holds the stage this long before a less important one may replace it.
export const HOLD_MS = 4000;
export const IDLE_MS = 10 * 60_000;

const REACT = 'buddy:react';
const TALK = 'buddy:talk';
const WORD = 'buddy:word';
let pending = null; // for reactions sent before the dock is on screen (login)

export function react(name, now = Date.now()) {
  pending = { name, at: now };
  window.dispatchEvent(new CustomEvent(REACT, { detail: name }));
}

export function takePending(now = Date.now()) {
  const p = pending;
  pending = null;
  return p && now - p.at < 10_000 ? p.name : null;
}

export function onReaction(handler) {
  const listener = (e) => {
    pending = null;
    handler(e.detail);
  };
  window.addEventListener(REACT, listener);
  return () => window.removeEventListener(REACT, listener);
}

// The tip card tells the dock when it is reading aloud, so the avatar can talk along.
export const setTalking = (on) => window.dispatchEvent(new CustomEvent(TALK, { detail: on }));

export function onTalking(handler) {
  const listener = (e) => handler(e.detail);
  window.addEventListener(TALK, listener);
  return () => window.removeEventListener(TALK, listener);
}

// Read aloud reports each word as it starts, so the avatar can move its mouth.
export const onWordSpoken = (word) => window.dispatchEvent(new CustomEvent(WORD, { detail: word }));

export function onWord(handler) {
  const listener = (e) => handler(e.detail);
  window.addEventListener(WORD, listener);
  return () => window.removeEventListener(WORD, listener);
}

// Should `name` replace the reaction that started at `current.at`?
export function wins(name, current, now = Date.now()) {
  if (!current || now - current.at >= HOLD_MS) return true;
  return REACTIONS[name].priority >= REACTIONS[current.name].priority;
}

// What is finished in the curriculum right now.
export function completion(modules) {
  const lessons = new Set();
  const done = new Set();
  for (const m of modules) {
    const all = m.topics.flatMap((t) => t.lessons);
    for (const l of all) if (l.status === 'complete') lessons.add(l.slug);
    if (all.length > 0 && all.every((l) => l.status === 'complete')) done.add(m.module.slug);
  }
  return { lessons, modules: done };
}

// The reaction (if any) earned between two snapshots.
export function newlyFinished(before, after) {
  if ([...after.modules].some((slug) => !before.modules.has(slug))) return 'module';
  if ([...after.lessons].some((slug) => !before.lessons.has(slug))) return 'lesson';
  return null;
}

// "What's due today?" in one line.
export function dueLine({ day, todayOpen, todayMinutesText, behind, reviews }) {
  const parts = [
    todayOpen > 0 ? `${todayOpen} ${todayOpen === 1 ? 'lesson' : 'lessons'} to finish, about ${todayMinutesText}` : 'no lessons left for today',
    `${reviews} ${reviews === 1 ? 'review' : 'reviews'} due`,
  ];
  if (behind > 0) parts.push(`${behind} still open from earlier days`);
  return `Day ${day}: ${parts.join('; ')}.`;
}

// 25-minute focus session. The end time lives in sessionStorage, so it survives a reload.
export const FOCUS_MS = 25 * 60_000;
const FOCUS_KEY = 'mern-sprint:focus-until';

export const loadFocusEnd = () => Number(sessionStorage.getItem(FOCUS_KEY)) || null;
export function saveFocusEnd(end) {
  if (end) sessionStorage.setItem(FOCUS_KEY, String(end));
  else sessionStorage.removeItem(FOCUS_KEY);
}
