const KEY = 'mern-sprint:sidebar-open';

export function loadSidebarOpen() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY));
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}

export function saveSidebarOpen(set) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify([...set]));
  } catch {
    // storage unavailable: the sidebar just won't remember
  }
}

// Which module and topic does the current page belong to?
export function findLocation(modules, pathname) {
  const [, section, slug] = pathname.split('/');
  if (section === 'modules') return { moduleSlug: slug ?? null, topicKey: null };
  if (section === 'lessons') {
    for (const m of modules) {
      const topic = m.topics.find((t) => t.lessons.some((l) => l.slug === slug));
      if (topic) return { moduleSlug: m.module.slug, topicKey: `${m.module.slug}/${topic.slug}` };
    }
  }
  return { moduleSlug: null, topicKey: null };
}
