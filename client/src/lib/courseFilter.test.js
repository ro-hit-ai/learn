import { describe, expect, it } from 'vitest';
import { filterModules } from './courseFilter.js';
import { loadRecentLessons, overallPercent, saveLastLesson } from './moduleProgress.js';

const modules = [
  { module: { slug: 'py', title: 'Python' }, topics: [
    { slug: 'a', title: 'Basics', lessons: [{ slug: 'v', title: 'Variables', status: 'complete' }, { slug: 'l', title: 'Loops', status: 'not_started' }] },
    { slug: 'b', title: 'Files', lessons: [{ slug: 'r', title: 'Reading files', status: 'not_started' }] },
  ] },
  { module: { slug: 'rag', title: 'RAG' }, topics: [
    { slug: 'e', title: 'Embeddings', lessons: [{ slug: 'em', title: 'What embeddings are', status: 'complete' }] },
  ] },
];

describe('filterModules', () => {
  it('returns everything for an empty query', () => {
    expect(filterModules(modules, '  ')).toBe(modules);
  });

  it('keeps a whole module when its title matches', () => {
    expect(filterModules(modules, 'rag')).toEqual([modules[1]]);
  });

  it('keeps only the matching lessons, ignoring case', () => {
    const [py] = filterModules(modules, 'LOOP');
    expect(py.topics).toHaveLength(1);
    expect(py.topics[0].lessons.map((l) => l.slug)).toEqual(['l']);
  });

  it('keeps a whole topic when its title matches', () => {
    const [py] = filterModules(modules, 'files');
    expect(py.topics.map((t) => t.slug)).toEqual(['b']);
  });

  it('returns nothing when nothing matches', () => {
    expect(filterModules(modules, 'zzz')).toEqual([]);
  });
});

describe('overallPercent', () => {
  it('counts complete lessons across modules', () => {
    expect(overallPercent(modules)).toBe(50);
    expect(overallPercent([])).toBe(0);
  });
});

describe('recent lessons', () => {
  it('keeps the last three, newest first, without repeats', () => {
    localStorage.clear();
    ['a', 'b', 'c', 'b', 'd'].forEach((slug) => saveLastLesson('m', slug));
    expect(loadRecentLessons()).toEqual(['d', 'b', 'c']);
  });
});
