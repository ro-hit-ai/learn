// The assistant's voice and suggestion settings. Remembered in this browser.
const KEY = 'mern-sprint:assistant-settings';
export const RATE = { min: 0.6, max: 1.4, step: 0.1 };
export const DEFAULTS = { voice: '', rate: 1, suggestions: true }; // voice '' = pick an English female voice if there is one

const between = (n, min, max) => Math.min(Math.max(n, min), max);

export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) ?? {};
    return {
      voice: typeof saved.voice === 'string' ? saved.voice : DEFAULTS.voice,
      rate: between(Number(saved.rate) || DEFAULTS.rate, RATE.min, RATE.max),
      suggestions: saved.suggestions !== false,
    };
  } catch {
    return DEFAULTS;
  }
}

export function storeSettings(settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // storage blocked: the settings last until the page reloads
  }
}
