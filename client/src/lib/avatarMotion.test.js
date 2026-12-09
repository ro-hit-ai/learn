import { describe, expect, it } from 'vitest';
import { blinkWeight, breathing, ease, gaze, headSway, nextBlink } from './avatarMotion.js';

describe('avatar movement', () => {
  it('blinks closed and open again, every 2 to 6 seconds', () => {
    expect(blinkWeight(10, 10)).toBe(0);
    expect(blinkWeight(10.08, 10)).toBeCloseTo(1);
    expect(blinkWeight(10.3, 10)).toBe(0);
    expect(nextBlink(0, () => 0)).toBe(2);
    expect(nextBlink(0, () => 1)).toBe(6);
  });

  it('keeps breathing and head sway subtle', () => {
    for (let t = 0; t < 60; t += 0.5) {
      expect(Math.abs(breathing(t))).toBeLessThanOrEqual(0.02);
      for (const angle of Object.values(headSway(t))) expect(Math.abs(angle)).toBeLessThanOrEqual(0.06);
    }
  });

  it('eases towards the goal without passing it', () => {
    const step = ease(0, 1, 0.1);
    expect(step).toBeGreaterThan(0);
    expect(step).toBeLessThan(1);
  });

  it('looks towards the cursor, never further than the edge', () => {
    const view = { width: 1000, height: 800 };
    const centre = { x: 900, y: 700 };
    expect(gaze(centre, centre, view)).toEqual({ x: 0, y: 0 });
    expect(gaze({ x: -5000, y: 0 }, centre, view)).toEqual({ x: -1, y: 1 });
  });
});
