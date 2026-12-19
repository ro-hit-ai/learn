import { tracksEnabled } from './track.js';
// Pure calculations for the dashboard (no React), so they are easy to test.

// Every lesson with where it lives: slug -> { ...lesson, moduleTitle, moduleSlug, topicTitle }
export function lessonIndex(modules) {
  const index = new Map();
  for (const m of modules) {
    for (const t of m.topics) {
      for (const l of t.lessons) {
        index.set(l.slug, { ...l, moduleTitle: m.module.title, moduleSlug: m.module.slug, topicTitle: t.title });
      }
    }
  }
  return index;
}

// The lessons a track's dashboard looks at: the track's own lessons, plus lessons from other
// tracks that its plan reuses (the AI plan starts with the Web track's terminal and Git lessons).
export function trackIndex(modules, trackModules, days = []) {
  const all = lessonIndex(modules);
  const index = lessonIndex(trackModules);
  for (const slug of days.flatMap((d) => d.lessons.map((l) => l.slug))) {
    if (!index.has(slug) && all.has(slug)) index.set(slug, all.get(slug));
  }
  return index;
}

// The lessons the assistant, dashboard and Continue button work from. With the Web tracks switched
// off (AI-only mode) that is only the AI modules: the plan's borrowed Terminal and Git lessons
// belong to the hidden Web course, so they are skipped and nothing points back at it.
export function studyIndex(modules, trackModules, days = []) {
  return tracksEnabled() ? trackIndex(modules, trackModules, days) : lessonIndex(trackModules);
}

// The lessons in a track's index that live in another track's modules (borrowed by its plan).
export function borrowedLessons(index, trackModules) {
  const own = lessonIndex(trackModules);
  return [...index.values()].filter((l) => !own.has(l.slug));
}

// Lesson slugs in the order the track's plan teaches them, then anything not in the plan.
function planOrder(days, index) {
  const ordered = days.flatMap((d) => d.lessons.map((l) => l.slug)).filter((s) => index.has(s));
  return [...new Set([...ordered, ...index.keys()])];
}

// What to open next: a lesson you already started, otherwise the first unfinished one in the plan.
export function nextLesson(days, index) {
  const open = planOrder(days, index).map((s) => index.get(s)).filter((l) => l.status !== 'complete');
  return open.find((l) => l.status === 'in_progress') ?? open[0] ?? null;
}

// How you compare with the plan: lessons scheduled before today that are not complete are "behind".
export function pace(days, today, index) {
  const unfinished = (test) =>
    [...new Set(days.filter(test).flatMap((d) => d.lessons.map((l) => l.slug)))]
      .map((s) => index.get(s))
      .filter((l) => l && l.status !== 'complete');
  const todayOpen = unfinished((d) => d.day === today);
  return {
    behind: unfinished((d) => d.day < today).length,
    todayOpen: todayOpen.length,
    todayMinutes: todayOpen.reduce((sum, l) => sum + (l.estMinutes ?? 0), 0),
  };
}

// extraLessons: lessons the track's plan borrows, so they count towards its totals too.
export function totals(modules, extraLessons = []) {
  const topics = modules.flatMap((m) => m.topics);
  const lessons = [...topics.flatMap((t) => t.lessons), ...extraLessons];
  const assessments = topics.map((t) => t.assessment).filter(Boolean);
  return {
    lessons: lessons.length,
    completed: lessons.filter((l) => l.status === 'complete').length,
    inProgress: lessons.filter((l) => l.status === 'in_progress').length,
    minutesLeft: lessons.filter((l) => l.status !== 'complete').reduce((s, l) => s + (l.estMinutes ?? 0), 0),
    assessments: assessments.length,
    passed: assessments.filter((a) => a.passed).length,
    // "Ready" means every lesson is done. Others can still be taken early, to test out.
    ready: topics
      .filter((x) => x.assessment && !x.assessment.passed && x.lessons.length > 0 && x.lessons.every((l) => l.status === 'complete'))
      .map((x) => x.assessment),
  };
}

export function formatMinutes(min) {
  if (!min) return '0 min';
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(' ');
}
