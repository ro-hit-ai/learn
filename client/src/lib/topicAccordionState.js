// Which topics are open on a module page.
// - First visit: open the topic that contains the next unfinished lesson.
// - After that: remember what you opened or closed for this browser tab (sessionStorage),
//   so coming back to the page restores it.

const storageKey = (moduleSlug) => `mern-sprint:open-topics:${moduleSlug}`;

// The topic holding the first lesson (in reading order) that isn't complete, or null.
export function nextUnfinishedTopic(topics) {
  const topic = topics.find((t) => t.lessons.some((l) => l.status !== 'complete'));
  return topic?.slug ?? null;
}

export function loadOpenTopics(moduleSlug, topics) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey(moduleSlug)));
    if (Array.isArray(saved)) {
      const known = new Set(topics.map((t) => t.slug));
      return new Set(saved.filter((slug) => known.has(slug)));
    }
  } catch {
    // ignore broken or unavailable storage and fall back to the default
  }
  const next = nextUnfinishedTopic(topics);
  return new Set(next ? [next] : []);
}

export function saveOpenTopics(moduleSlug, openSet) {
  try {
    sessionStorage.setItem(storageKey(moduleSlug), JSON.stringify([...openSet]));
  } catch {
    // storage full or disabled: the page still works, it just won't remember
  }
}
