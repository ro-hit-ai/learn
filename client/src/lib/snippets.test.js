import { hasUnsavedWork, loadScratch, loadSnippets, newDraft, storeSnippets, upsertSnippet } from './snippets.js';

beforeEach(() => localStorage.clear());

it('adds a snippet, updates it in place, and can save a copy', () => {
  const first = upsertSnippet([], 'js', { id: null, name: '  ', code: 'a' }, { id: 'one' });
  expect(first.snippet).toMatchObject({ id: 'one', name: 'Untitled script', code: 'a' });
  const updated = upsertSnippet(first.list, 'js', { id: 'one', name: 'Mine', code: 'b' }, { id: 'unused' });
  expect(updated.list).toHaveLength(1);
  expect(updated.list[0]).toMatchObject({ id: 'one', name: 'Mine', code: 'b' });
  const copy = upsertSnippet(updated.list, 'js', updated.snippet, { asNew: true, id: 'two' });
  expect(copy.list.map((s) => s.id)).toEqual(['two', 'one']);
});

it('keeps each account separate and survives broken storage', () => {
  storeSnippets('u1', [{ id: 'a' }]);
  expect(loadSnippets('u1')).toHaveLength(1);
  expect(loadSnippets('u2')).toEqual([]);
  localStorage.setItem('mern-sprint:scratch:u1', '{oops');
  expect(loadScratch('u1').kind).toBe('js');
});

it('knows when replacing a draft would lose work', () => {
  const draft = newDraft('js');
  expect(hasUnsavedWork([], 'js', draft)).toBe(false);
  expect(hasUnsavedWork([], 'js', { ...draft, code: 'changed' })).toBe(true);
  expect(hasUnsavedWork([{ id: 'one', code: 'changed' }], 'js', { id: 'one', code: 'changed' })).toBe(false);
});
