import { describe, expect, it } from 'vitest';
import { buildSuggestions } from './suggestions.js';

const lesson = (slug, status, estMinutes = 30) => ({ slug, title: slug.toUpperCase(), status, estMinutes, moduleTitle: 'Web Foundations' });
const index = new Map([['a', lesson('a', 'not_started', 20)], ['b', lesson('b', 'not_started', 40)], ['c', lesson('c', 'complete')], ['d', lesson('d', 'not_started')]]);
const days = [
  { day: 1, lessons: [{ slug: 'c' }] },
  { day: 2, lessons: [{ slug: 'a' }] },
  { day: 3, title: 'Loops', lessons: [{ slug: 'b' }] },
  { day: 4, lessons: [{ slug: 'd' }] },
];
const ids = (list) => list.map((s) => s.id);

describe('suggestions', () => {
  it('names the plan day and its title, never the module a borrowed lesson lives in', () => {
    const started = new Map([...index, ['a', { ...index.get('a'), status: 'complete' }]]);
    const next = buildSuggestions({ plan: { today: 1, days }, review: { due: [] }, index: started }).find((s) => s.id === 'next');
    expect(next.text).toBe('Next on your plan (day 3, Loops): "B", about 40 min.');
    expect(next.text).not.toMatch(/Web Foundations/);
  });


  it('suggests the next lesson on the plan, with a link', () => {
    const [next] = buildSuggestions({ plan: { today: 1, days }, review: { due: [] }, index });
    expect(next.id).toBe('next');
    expect(next.text).toBe('Next on your plan (day 2): "A", about 20 min.');
    expect(next.link.to).toBe('/lessons/a');
  });

  it('says how many days behind and how long it takes to catch up', () => {
    const list = buildSuggestions({ plan: { today: 4, days }, review: { due: [] }, index });
    const behind = list.find((s) => s.id === 'behind');
    expect(behind.text).toBe('You are 2 days behind the plan, with 2 lessons to finish. About 1 h will catch you up.');
    expect(behind.link.to).toBe('/roadmap');
  });

  it('counts review cards, and links the weak topic to its lesson', () => {
    const review = { due: [{ tag: 'closures', lessons: [{ slug: 'closures', title: 'Closures' }] }, { tag: 'scope', lessons: [] }] };
    const list = buildSuggestions({ plan: { today: 1, days }, review, index });
    expect(list.find((s) => s.id === 'review').text).toBe('You have 2 review cards due. A few minutes now helps it stick.');
    const weak = list.find((s) => s.id === 'weak');
    expect(weak.text).toBe('Weak topic from an assessment: closures. Read "Closures" again.');
    expect(weak.link.to).toBe('/lessons/closures');
  });

  it('suggests a break after 50 minutes, first', () => {
    expect(ids(buildSuggestions({ minutes: 49, plan: { today: 1, days }, review: { due: [] }, index }))).not.toContain('break');
    const list = buildSuggestions({ minutes: 65, plan: { today: 1, days }, review: { due: [] }, index });
    expect(list[0].id).toBe('break');
    expect(list[0].text).toContain('1 h 5 min');
  });

  it('always has something to say', () => {
    const done = new Map([['c', lesson('c', 'complete')]]);
    const list = buildSuggestions({ plan: { today: 1, days: [{ day: 1, lessons: [{ slug: 'c' }] }] }, review: { due: [] }, index: done });
    expect(ids(list)).toEqual(['done']);
    expect(buildSuggestions({})).toHaveLength(1);
  });
});
