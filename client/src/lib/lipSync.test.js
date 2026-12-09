import { describe, expect, it } from 'vitest';
import { createMouth, visemeFor } from './lipSync.js';

describe('lip sync', () => {
  it('chooses the mouth shape from the main vowel', () => {
    expect(visemeFor('Plan')).toBe('aa');
    expect(visemeFor('review')).toBe('ee');
    expect(visemeFor('this')).toBe('ih');
    expect(visemeFor('Open')).toBe('oh');
    expect(visemeFor('Unit')).toBe('ou');
    expect(visemeFor('why')).toBe('ih');
    expect(visemeFor('50')).toBe('oh');
    expect(visemeFor('hmm')).toBe('ih');
  });

  it('opens on a word, then closes again before the next one', () => {
    const mouth = createMouth();
    mouth.talking(true, 0);
    mouth.word('plan', 1);
    const open = mouth.weights(1.1);
    expect(open.aa).toBeGreaterThan(0.5);
    expect(open.aa).toBeLessThanOrEqual(0.8);
    expect(Object.values(mouth.weights(1.5)).every((w) => w === 0)).toBe(true);
  });

  it('keeps the mouth shut when nobody is speaking', () => {
    const mouth = createMouth();
    expect(Object.values(mouth.weights(5)).every((w) => w === 0)).toBe(true);
    mouth.talking(true, 0);
    mouth.talking(false, 1);
    expect(Object.values(mouth.weights(9)).every((w) => w === 0)).toBe(true);
  });

  it('moves on a pattern when the voice sends no word events', () => {
    const mouth = createMouth();
    mouth.talking(true, 0);
    const moving = [2.05, 2.15, 2.25, 2.35, 2.45].some((t) => Object.values(mouth.weights(t)).some((w) => w > 0.1));
    expect(moving).toBe(true);
    expect(Object.values(mouth.weights(0.3)).every((w) => w === 0)).toBe(true);
  });
});
