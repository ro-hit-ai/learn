// Mouth shapes for speech. SpeechSynthesis tells us when each word starts (a "boundary" event),
// so the mouth opens for the main vowel of that word and closes before the next one.
export const VISEMES = ['aa', 'ih', 'ou', 'ee', 'oh'];
const OF_VOWEL = { a: 'aa', e: 'ee', i: 'ih', y: 'ih', o: 'oh', u: 'ou' };
const OPEN = 0.8; // never fully wide: it looks odd on a small avatar
// Some voices send no word events. After this long without one the mouth moves on a pattern instead.
const QUIET_SECONDS = 0.8;
const PATTERN = ['aa', 'oh', 'ee', 'aa', 'ou', 'ih'];

export function visemeFor(word) {
  const vowel = word.toLowerCase().match(/[aeiouy]/)?.[0];
  if (vowel) return OF_VOWEL[vowel];
  return /\d/.test(word) ? 'oh' : 'ih';
}

const none = () => Object.fromEntries(VISEMES.map((v) => [v, 0]));

export function createMouth() {
  let word = null; // { viseme, at, length }
  let spokeAt = null; // when speaking started, or the last word began
  return {
    word(text, now) {
      word = { viseme: visemeFor(text), at: now, length: Math.min(0.45, Math.max(0.16, 0.1 + text.length * 0.03)) };
      spokeAt = now;
    },
    // Called when speech starts (true) or stops (false).
    talking(on, now) {
      word = null;
      spokeAt = on ? now : null;
    },
    // Weight of each mouth shape (0 to 1) at time `now`.
    weights(now) {
      const out = none();
      if (spokeAt === null) return out;
      if (word && now - word.at < word.length) {
        out[word.viseme] = OPEN * Math.sin((Math.PI * (now - word.at)) / word.length);
      } else if (now - spokeAt > QUIET_SECONDS) {
        const t = now * 5.5;
        out[PATTERN[Math.floor(t) % PATTERN.length]] = OPEN * 0.7 * Math.abs(Math.sin(Math.PI * (t % 1)));
      }
      return out;
    },
  };
}
