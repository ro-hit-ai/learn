// Read aloud: voice choice, speed, and a word-by-word signal for the avatar's mouth.
import { onWordSpoken } from './assistant.js';
import { loadSettings } from './assistantSettings.js';

// Browsers don't say which voices are female, so this goes by the names of the common ones
// on Windows, Chrome, Edge and macOS.
const FEMALE = /female|zira|heera|neerja|hazel|susan|aria|jenny|sonia|libby|natasha|clara|samantha|karen|moira|tessa|veena|victoria|fiona/i;
const isEnglish = (v) => v.lang?.toLowerCase().startsWith('en');

export const femaleVoice = (voices = []) => voices.find((v) => isEnglish(v) && FEMALE.test(v.name)) ?? null;

// The voice saved in the settings if it is still installed, otherwise an English female one.
// null = let the browser choose.
export const pickVoice = (voices = [], saved = '') => voices.find((v) => v.name === saved) ?? femaleVoice(voices);

// English voices first, then the rest, each group in alphabetical order.
export function sortedVoices(voices = []) {
  const byName = (a, b) => a.name.localeCompare(b.name);
  return [...voices.filter(isEnglish).sort(byName), ...voices.filter((v) => !isEnglish(v)).sort(byName)];
}

let current = null; // only the newest utterance may report that it ended

export function stopSpeaking() {
  current = null;
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

// The word that starts at charIndex.
export function wordAt(text, charIndex, charLength) {
  const rest = text.slice(charIndex);
  return charLength ? rest.slice(0, charLength) : rest.split(/\s/)[0];
}

export function speak(text, { onEnd } = {}) {
  const synth = window.speechSynthesis;
  synth.cancel();
  const settings = loadSettings();
  const u = new window.SpeechSynthesisUtterance(text);
  const voice = pickVoice(synth.getVoices?.() ?? [], settings.voice);
  if (voice) {
    u.voice = voice;
    u.lang = voice.lang;
  }
  u.rate = settings.rate;
  // A voice you chose is left as it is. With no female voice installed, a higher pitch is the closest we can get.
  u.pitch = voice?.name === settings.voice ? 1 : voice ? 1.05 : 1.3;
  u.onboundary = (e) => {
    if (e.name && e.name !== 'word') return;
    const word = wordAt(text, e.charIndex, e.charLength);
    if (word) onWordSpoken(word);
  };
  const finish = () => {
    if (current !== u) return;
    current = null;
    onEnd?.();
  };
  u.onend = finish;
  u.onerror = finish;
  current = u;
  synth.speak(u);
  return u;
}
