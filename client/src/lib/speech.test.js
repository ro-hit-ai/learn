import { describe, expect, it } from 'vitest';
import { femaleVoice, speakAsWoman } from './speech.js';

const voices = [
  { name: 'Microsoft David - English (United States)', lang: 'en-US' },
  { name: 'Microsoft Hortense - French (France)', lang: 'fr-FR' },
  { name: 'Microsoft Zira - English (United States)', lang: 'en-US' },
];

describe('Read aloud voice', () => {
  it('picks an English female voice', () => {
    const u = speakAsWoman({}, { getVoices: () => voices });
    expect(u.voice.name).toMatch(/Zira/);
    expect(u.pitch).toBe(1.05);
  });

  it('raises the pitch when there is no female voice', () => {
    expect(femaleVoice([voices[0]])).toBeNull();
    const u = speakAsWoman({}, { getVoices: () => [voices[0]] });
    expect(u.voice).toBeUndefined();
    expect(u.pitch).toBe(1.3);
  });
});
