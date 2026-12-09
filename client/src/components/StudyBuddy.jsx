// The study tip card: plain text with an optional Read aloud button.
// (The 3D avatar lives in the assistant dock; it nods while this card is read out.)
import { useEffect, useId, useState } from 'react';
import { setTalking as tellAssistant } from '../lib/assistant.js';
import { speakAsWoman } from '../lib/speech.js';
import Icon from './Icon.jsx';

const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

// tip: the main tip. nextStep: optional "Next step" line. extra: optional second line (a motivational tip).
export default function StudyBuddy({ tip, nextStep, extra, label = 'Study tip' }) {
  const [talking, setTalkingState] = useState(false);
  const headingId = useId();
  const speech = canSpeak();

  // Some browsers load their voice list only after it is first asked for.
  useEffect(() => { if (canSpeak()) window.speechSynthesis.getVoices?.(); }, []);

  function setTalking(on) {
    setTalkingState(on);
    tellAssistant(on);
  }

  // Stop speaking when the tip changes or the card goes away.
  useEffect(() => () => {
    if (canSpeak()) window.speechSynthesis.cancel();
    setTalking(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tip, nextStep, extra]);

  function readAloud() {
    const synth = window.speechSynthesis;
    synth.cancel();
    if (talking) {
      setTalking(false);
      return;
    }
    const text = [tip, nextStep && `Next step: ${nextStep}`, extra].filter(Boolean).join(' ');
    const u = speakAsWoman(new window.SpeechSynthesisUtterance(text), synth);
    u.onend = () => setTalking(false);
    u.onerror = () => setTalking(false);
    setTalking(true);
    synth.speak(u);
  }

  if (!tip) return null;

  return (
    <section className="card flex flex-col gap-2 p-3" aria-labelledby={headingId}>
      <h2 id={headingId} className="text-xs font-semibold uppercase tracking-wide muted">{label}</h2>
      <div className="rounded-lg bg-slate-100 px-3 py-2 dark:bg-slate-800">
        <p className="text-sm">{tip}</p>
        {nextStep && <p className="mt-1 text-sm"><span className="font-semibold">Next step:</span> {nextStep}</p>}
        {extra && <p className="mt-1 text-sm muted">{extra}</p>}
      </div>
      {speech && (
        <button type="button" className="btn-ghost self-start text-sm" onClick={readAloud} aria-pressed={talking}>
          <Icon name={talking ? 'x' : 'play'} /> {talking ? 'Stop reading' : 'Read aloud'}
        </button>
      )}
    </section>
  );
}
