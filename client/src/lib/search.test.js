import { buildIndex, search } from './search.js';

const index = buildIndex([
  {
    module: { slug: 'js', title: 'JavaScript' },
    topics: [{ slug: 'functions', title: 'Functions', lessons: [{ slug: 'closures', title: 'Closures' }, { slug: 'this', title: 'How this works' }] }],
  },
]);

it('offers pages and modules before anything is typed', () => {
  expect(new Set(search(index, '  ').map((i) => i.type))).toEqual(new Set(['Page', 'Module']));
});

it('finds lessons, topics and pages, best title match first', () => {
  expect(search(index, 'clos')[0]).toMatchObject({ type: 'Lesson', to: '/lessons/closures' });
  expect(search(index, 'functions')[0]).toMatchObject({ type: 'Topic', to: '/modules/js?topic=functions' });
  expect(search(index, 'scratch')[0].to).toBe('/scratchpad');
});

it('needs every word, in any order, and can use the module name', () => {
  expect(search(index, 'javascript works').map((i) => i.title)).toEqual(['How this works']);
  expect(search(index, 'closures python')).toEqual([]);
});
