// Voice, speed and suggestions on/off. Saved in this browser (lib/assistantSettings.js).
import { useEffect, useState } from 'react';
import { RATE } from '../lib/assistantSettings.js';
import { pickVoice, sortedVoices, speak } from '../lib/speech.js';

// The installed voices. Some browsers fill the list in a moment after the page loads.
function useVoices() {
  const [voices, setVoices] = useState(() => window.speechSynthesis?.getVoices?.() ?? []);
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth?.addEventListener) return undefined;
    const update = () => setVoices(synth.getVoices());
    update();
    synth.addEventListener('voiceschanged', update);
    return () => synth.removeEventListener('voiceschanged', update);
  }, []);
  return voices;
}

export default function AssistantSettings({ settings, onChange }) {
  const voices = useVoices();
  const sorted = sortedVoices(voices);
  const automatic = pickVoice(voices, '');
  const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

  const hear = (patch) => {
    onChange(patch);
    // Say a few words in the new voice, so you can hear the change.
    if (canSpeak) setTimeout(() => speak('Hello, I am your study guide.'), 0);
  };

  return (
    <div className="col-span-2 mt-1 space-y-2 rounded-lg bg-slate-100 p-2 text-xs dark:bg-slate-800">
      {canSpeak && (
        <>
          <label className="block">
            <span className="font-medium">Voice</span>
            <select className="input mt-0.5 w-full py-1 text-xs" value={settings.voice}
              onChange={(e) => hear({ voice: e.target.value })}>
              <option value="">
                {automatic ? `Automatic: ${automatic.name}` : 'Automatic (browser default)'}
              </option>
              {sorted.map((v) => <option key={v.name} value={v.name}>{v.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="font-medium">Speed: {settings.rate.toFixed(1)}&times;</span>
            <input type="range" className="mt-0.5 w-full" min={RATE.min} max={RATE.max} step={RATE.step} value={settings.rate}
              onChange={(e) => onChange({ rate: Number(e.target.value) })} onPointerUp={() => hear({})} onKeyUp={() => hear({})} />
          </label>
        </>
      )}
      <button type="button" role="switch" aria-checked={settings.suggestions} onClick={() => onChange({ suggestions: !settings.suggestions })}
        className="flex w-full items-center gap-2">
        <span aria-hidden="true" className={`relative h-4 w-7 rounded-full transition-colors ${settings.suggestions ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'}`}>
          <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${settings.suggestions ? 'left-3.5' : 'left-0.5'}`} />
        </span>
        Suggestions
      </button>
    </div>
  );
}
