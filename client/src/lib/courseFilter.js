// The sidebar's course filter. A module stays when its title matches (with everything in it),
// or when any of its topics or lessons match (with only the matching parts).
const norm = (text) => (text ?? '').toLowerCase();

export function filterModules(modules, query) {
  const q = norm(query).trim();
  if (!q) return modules;
  const has = (text) => norm(text).includes(q);
  return modules.flatMap((m) => {
    if (has(m.module.title)) return [m];
    const topics = m.topics.flatMap((t) => {
      if (has(t.title)) return [t];
      const lessons = t.lessons.filter((l) => has(l.title));
      return lessons.length ? [{ ...t, lessons }] : [];
    });
    return topics.length ? [{ ...m, topics }] : [];
  });
}
