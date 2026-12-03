import { loadOpenTopics, nextUnfinishedTopic, saveOpenTopics } from './topicAccordionState.js';

const topics = [
  { slug: 'components', lessons: [{ status: 'complete' }, { status: 'complete' }] },
  { slug: 'hooks', lessons: [{ status: 'complete' }, { status: 'in_progress' }] },
  { slug: 'routing', lessons: [{ status: 'not_started' }] },
  { slug: 'empty', lessons: [] },
];

describe('topic accordion state', () => {
  it('finds the topic with the next unfinished lesson', () => {
    expect(nextUnfinishedTopic(topics)).toBe('hooks');
  });

  it('returns null when everything is complete', () => {
    expect(nextUnfinishedTopic([{ slug: 'x', lessons: [{ status: 'complete' }] }])).toBeNull();
  });

  it('opens only that topic on a first visit', () => {
    expect([...loadOpenTopics('react', topics)]).toEqual(['hooks']);
  });

  it('restores what was saved for the module (back navigation)', () => {
    saveOpenTopics('react', new Set(['components', 'routing']));
    expect([...loadOpenTopics('react', topics)]).toEqual(['components', 'routing']);
    // other modules are unaffected
    expect([...loadOpenTopics('javascript', topics)]).toEqual(['hooks']);
  });

  it('remembers "all collapsed" instead of reopening the default', () => {
    saveOpenTopics('react', new Set());
    expect(loadOpenTopics('react', topics).size).toBe(0);
  });

  it('drops saved topics that no longer exist', () => {
    saveOpenTopics('react', new Set(['hooks', 'deleted-topic']));
    expect([...loadOpenTopics('react', topics)]).toEqual(['hooks']);
  });
});
