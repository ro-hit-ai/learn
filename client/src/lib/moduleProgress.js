// Pure helpers for the module page.

export const PLACEMENT_SCORE = 70; // the server's rule, repeated here for the on-screen text

export function topicProgress(topic) {
  const total = topic.lessons.length;
  const done = topic.lessons.filter((l) => l.status === 'complete').length;
  const started = topic.lessons.some((l) => l.status !== 'not_started');
  const status = total === 0 ? 'empty' : done === total ? 'complete' : started ? 'in_progress' : 'not_started';
  return { total, done, percent: total ? Math.round((done / total) * 100) : 0, status };
}

const key = (moduleSlug) => `mern-sprint:last-lesson:${moduleSlug}`;

const LAST_ANYWHERE = 'mern-sprint:last-lesson';
const RECENT = 'mern-sprint:recent-lessons';
export const RECENT_MAX = 3;

export function saveLastLesson(moduleSlug, lessonSlug) {
  try {
    localStorage.setItem(key(moduleSlug), lessonSlug);
    localStorage.setItem(LAST_ANYWHERE, lessonSlug);
    const recent = [lessonSlug, ...loadRecentLessons().filter((s) => s !== lessonSlug)].slice(0, RECENT_MAX);
    localStorage.setItem(RECENT, JSON.stringify(recent));
  } catch {
    // storage unavailable: "continue" falls back to the first unfinished lesson
  }
}

export function loadLastLesson(moduleSlug) {
  try {
    return localStorage.getItem(key(moduleSlug));
  } catch {
    return null;
  }
}

// Where to go next: the lesson you opened last (if unfinished), else one in progress,
// else the first unfinished one. Null when the module is finished or empty.
export function resumeLesson(topics, lastSlug) {
  const all = topics.flatMap((topic) => topic.lessons.map((lesson) => ({ lesson, topic })));
  const open = all.filter((x) => x.lesson.status !== 'complete');
  const found =
    open.find((x) => x.lesson.slug === lastSlug) ?? open.find((x) => x.lesson.status === 'in_progress') ?? open[0];
  if (!found) return null;
  return { ...found, started: all.some((x) => x.lesson.status !== 'not_started') || Boolean(lastSlug) };
}

export function loadLastLessonAnywhere() {
  try {
    return localStorage.getItem(LAST_ANYWHERE);
  } catch {
    return null;
  }
}

// The sidebar's "Continue" button: the same rule as resumeLesson, across every module shown.
export function nextLessonAnywhere(modules, lastSlug) {
  return resumeLesson(modules.flatMap((m) => m.topics ?? []), lastSlug);
}

// The lessons you opened most recently, newest first (slugs only).
export function loadRecentLessons() {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT) ?? '[]');
    return Array.isArray(list) ? list.filter((s) => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

// Lessons complete out of all lessons in these modules, as a whole percent.
export function overallPercent(modules) {
  const lessons = modules.flatMap((m) => (m.topics ?? []).flatMap((t) => t.lessons));
  if (lessons.length === 0) return 0;
  return Math.round((lessons.filter((l) => l.status === 'complete').length / lessons.length) * 100);
}
