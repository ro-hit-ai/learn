import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { femaleVoice, pickVoice, sortedVoices, speak, wordAt } from './speech.js';
import { onWord } from './assistant.js';

const david = { name: 'Microsoft David - English (United States)', lang: 'en-US' };
const hortense = { name: 'Microsoft Hortense - French (France)', lang: 'fr-FR' };
const zira = { name: 'Microsoft Zira - English (United States)', lang: 'en-US' };
const voices = [david, hortense, zira];

describe('voice choice', () => {
  it('prefers an English female voice', () => {
    expect(femaleVoice(voices)).toBe(zira);
    expect(femaleVoice([david, hortense])).toBeNull();
  });

  it('uses the saved voice while it is installed, and the default when it is not', () => {
    expect(pickVoice(voices, david.name)).toBe(david);
    expect(pickVoice(voices, 'Gone')).toBe(zira);
    expect(pickVoice(voices, '')).toBe(zira);
  });

  it('lists English voices first', () => {
    expect(sortedVoices(voices)).toEqual([david, zira, hortense]);
  });

  it('finds the word at a position', () => {
    expect(wordAt('Open the lesson', 5)).toBe('the');
    expect(wordAt('Open the lesson', 9, 6)).toBe('lesson');
  });
});

describe('speak()', () => {
  let spoken;
  beforeEach(() => {
    localStorage.clear();
    spoken = [];
    window.SpeechSynthesisUtterance = function Utterance(text) { this.text = text; };
    window.speechSynthesis = { speak: vi.fn((u) => spoken.push(u)), cancel: vi.fn(), getVoices: () => voices };
  });
  afterEach(() => {
    delete window.speechSynthesis;
    delete window.SpeechSynthesisUtterance;
  });

  it('uses the female voice, the saved speed, and reports words and the end', () => {
    localStorage.setItem('mern-sprint:assistant-settings', JSON.stringify({ rate: 1.2 }));
    const words = [];
    const stop = onWord((w) => words.push(w));
    const onEnd = vi.fn();
    const u = speak('Plan the day', { onEnd });
    expect(u.voice).toBe(zira);
    expect(u.rate).toBe(1.2);
    expect(u.pitch).toBe(1.05);
    u.onboundary({ name: 'word', charIndex: 5, charLength: 3 });
    u.onboundary({ name: 'sentence', charIndex: 0 });
    expect(words).toEqual(['the']);
    u.onend();
    expect(onEnd).toHaveBeenCalledTimes(1);
    stop();
  });

  it('ignores the end of an utterance that was replaced', () => {
    const onEnd = vi.fn();
    const first = speak('One', { onEnd });
    speak('Two');
    first.onend();
    expect(onEnd).not.toHaveBeenCalled();
  });

  it('raises the pitch when no female voice is installed', () => {
    window.speechSynthesis.getVoices = () => [david];
    expect(speak('Hi').pitch).toBe(1.3);
  });
});
