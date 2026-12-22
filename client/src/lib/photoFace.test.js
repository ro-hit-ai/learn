import { describe, expect, it } from 'vitest';
import { DEFAULT_FACE, eyeFrame, figureView, mouthFrame, mouthOpen, readFace, tilt } from './photoFace.js';

describe('readFace', () => {
  it('uses the defaults when avatar.json is missing or broken', () => {
    expect(readFace(null).mouth).toEqual(DEFAULT_FACE.mouth);
    expect(readFace({ mouth: 'x', chin: -3 }).chin).toBe(DEFAULT_FACE.chin);
  });

  it('keeps good values and shows the whole photo when no crop is given', () => {
    const face = readFace({ size: [630, 1400], mouth: [330, 838] });
    expect(face.mouth).toEqual([330, 838]);
    expect(face.crop).toEqual([0, 0, 630, 1400]);
  });
});

describe('half-body pictures', () => {
  const size = [1200, 2350];
  const figure = { head: [375, 73, 472, 747], neck: [605, 830], waist: 1900 };

  it('turns fractions of the picture into pixels', () => {
    const face = readFace({ units: 'fraction', size: [1000, 2000], mouth: [0.5, 0.25], figure: { head: [0.25, 0.1, 0.5, 0.3], neck: [0.5, 0.4], waist: 0.8 } });
    expect(face.mouth).toEqual([500, 500]);
    expect(face.figure).toEqual({ head: [250, 200, 500, 600], neck: [500, 800], waist: 1600 });
    expect(readFace({ figure: { head: [1] } }).figure).toBeNull();
  });

  it.each([[206, 404], [86, 120], [206, 190], [302, 140], [206, 620], [302, 500]])('never stretches, and keeps the head in view, at %i x %i', (w, h) => {
    const [x, y, cw, ch] = figureView([w, h], size, figure);
    expect(ch / cw).toBeCloseTo(h / w);
    expect(x).toBeLessThanOrEqual(375);
    expect(x + cw).toBeGreaterThanOrEqual(847);
    expect(y).toBeLessThanOrEqual(73);
    expect(y + ch).toBeGreaterThanOrEqual(820);
    expect(y + ch).toBeLessThanOrEqual(2350.01);
  });

  it('shows the whole figure when tall, and head and shoulders when small', () => {
    expect(figureView([206, 403], size, figure)[3]).toBeGreaterThan(2300);
    expect(figureView([86, 120], size, figure)[3]).toBeLessThan(1250);
  });
});

describe('tilt', () => {
  it('is zero for level eyes and positive when the right eye is higher', () => {
    expect(tilt(readFace({ leftEye: [0, 10], rightEye: [10, 10] }))).toBe(0);
    expect(tilt(readFace({ leftEye: [0, 10], rightEye: [10, 0] }))).toBeCloseTo(Math.PI / 4);
  });
});

describe('mouthOpen', () => {
  it('is closed in silence and widest on "aa"', () => {
    expect(mouthOpen({ aa: 0, ee: 0 })).toBe(0);
    expect(mouthOpen({ aa: 0.8 })).toBeCloseTo(0.8);
    expect(mouthOpen({ ee: 0.8 })).toBeCloseTo(0.32);
  });
});

describe('drawn frames', () => {
  const parts = {
    src: '/p.png', size: [10, 10], eyes: { rect: [0, 0, 4, 2], half: [0, 0], closed: [4, 0] },
    mouth: { rect: [0, 4, 4, 2], aa: [0, 2], oh: [4, 2], ou: [0, 4], ee: [4, 4] },
  };

  it('are used only when the face file describes all of them', () => {
    expect(readFace({ parts }).parts).toEqual(parts);
    expect(readFace({}).parts).toBeNull();
    expect(readFace({ parts: { ...parts, mouth: { rect: [0, 4, 4, 2], aa: [0, 2] } } }).parts).toBeNull();
  });

  it('pick a mouth for the sound, through a smaller one on the way', () => {
    expect(mouthFrame({ aa: 0, oh: 0 })).toBe('rest');
    expect(mouthFrame({ aa: 0.3, oh: 0 })).toBe('ee');
    expect(mouthFrame({ aa: 0.8, oh: 0 })).toBe('aa');
    expect(mouthFrame({ oh: 0.8 })).toBe('oh');
    expect(mouthFrame({ ou: 0.5 })).toBe('ou');
    expect(mouthFrame({ ih: 0.5 })).toBe('ee');
  });

  it('close the eyes in two steps', () => {
    expect([0, 0.3, 1].map(eyeFrame)).toEqual(['open', 'half', 'closed']);
  });
});
