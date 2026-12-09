// Picks a female voice for Read aloud. Browsers don't say which voices are female,
// so this goes by the names of the common ones on Windows, Chrome, Edge and macOS.
const FEMALE = /female|zira|heera|neerja|hazel|susan|aria|jenny|sonia|libby|natasha|clara|samantha|karen|moira|tessa|veena|victoria|fiona/i;

// English voices only, and a female one if there is one. null = let the browser choose.
export function femaleVoice(voices = []) {
  const english = voices.filter((v) => v.lang?.toLowerCase().startsWith('en'));
  return english.find((v) => FEMALE.test(v.name)) ?? null;
}

export function speakAsWoman(utterance, synth) {
  const voice = femaleVoice(synth.getVoices?.() ?? []);
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  }
  // With no female voice installed, a higher pitch is the closest we can get.
  utterance.pitch = voice ? 1.05 : 1.3;
  return utterance;
}
