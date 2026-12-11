import { trackOf, trackTitle } from './track.js';

// What the Ctrl+K search can jump to, built from the curriculum the sidebar already has.
export const PAGES = [
  { type: 'Page', title: 'Dashboard', context: 'Your progress', to: '/' },
  { type: 'Page', title: 'Roadmap', context: 'Day-by-day plan', to: '/roadmap' },
  { type: 'Page', title: 'Review queue', context: 'Questions to revisit', to: '/review' },
  { type: 'Page', title: 'Notes', context: 'Your lesson notes', to: '/notes' },
  { type: 'Page', title: 'Scratchpad', context: 'Try JavaScript or React', to: '/scratchpad' },
];

export function buildIndex(modules = []) {
  const items = [...PAGES];
  for (const { module: mod, topics } of modules) {
    items.push({ type: 'Module', title: mod.title, context: trackTitle(trackOf(mod)), to: `/modules/${mod.slug}` });
    for (const topic of topics) {
      items.push({ type: 'Topic', title: topic.title, context: mod.title, to: `/modules/${mod.slug}?topic=${topic.slug}` });
      for (const lesson of topic.lessons) {
        items.push({ type: 'Lesson', title: lesson.title, context: `${mod.title} / ${topic.title}`, to: `/lessons/${lesson.slug}` });
      }
    }
  }
  return items;
}

const ORDER = { Page: 0, Module: 1, Topic: 2, Lesson: 3 };

// Lower is better: the title starts with the query, then a word in it does, then the title has
// every word, and last the words are only found in where the item lives.
function rank(item, query, words) {
  const title = item.title.toLowerCase();
  if (title.startsWith(query)) return 0;
  if (title.includes(` ${query}`)) return 1;
  if (words.every((w) => title.includes(w))) return 2;
  return 3;
}

// Every word of the query must appear somewhere. With no query: pages and modules.
export function search(items, text, limit = 40) {
  const query = text.trim().toLowerCase();
  if (!query) return items.filter((i) => i.type === 'Page' || i.type === 'Module');
  const words = query.split(/\s+/);
  return items
    .filter((i) => {
      const all = `${i.title} ${i.context} ${i.type}`.toLowerCase();
      return words.every((w) => all.includes(w));
    })
    .map((item) => ({ item, score: rank(item, query, words) }))
    .sort((a, b) => a.score - b.score || ORDER[a.item.type] - ORDER[b.item.type])
    .slice(0, limit)
    .map((r) => r.item);
}
