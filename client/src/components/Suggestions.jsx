// One suggestion at a time in a speech bubble. Local rules only (see lib/suggestions.js).
// The text is a normal paragraph in a polite live region, so screen readers get every suggestion.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useCurriculum } from '../context/CurriculumContext.jsx';
import { useTrack } from '../context/TrackContext.jsx';
import { setTalking } from '../lib/assistant.js';
import { studyIndex } from '../lib/dashboard.js';
import { modulesOfTrack } from '../lib/track.js';
import { elapsed, loadTimer } from '../lib/sessionTimer.js';
import { speak, stopSpeaking } from '../lib/speech.js';
import { buildSuggestions } from '../lib/suggestions.js';
import Icon from './Icon.jsx';

const UNAVAILABLE = [{ id: 'error', text: 'Suggestions are not available right now.' }];

export default function Suggestions({ onNavigate }) {
  const { modules } = useCurriculum();
  const modulesRef = useRef(modules);
  modulesRef.current = modules;
  // The track when the panel opened: suggestions follow that track's plan.
  const { track } = useTrack();
  const trackRef = useRef(track);
  const [list, setList] = useState(null);
  const [position, setPosition] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const speakingRef = useRef(false);

  // Ask for the plan and the review queue each time the panel opens (this component only exists while it is open).
  useEffect(() => {
    let live = true;
    Promise.all([endpoints.plan(trackRef.current), endpoints.review()])
      .then(([plan, review]) => {
        if (!live) return;
        const minutes = Math.floor(elapsed(loadTimer()) / 60_000);
        setList(buildSuggestions({ minutes, plan, review, index: studyIndex(modulesRef.current ?? [], modulesOfTrack(modulesRef.current ?? [], trackRef.current), plan.days) }));
        setPosition(0);
      })
      .catch(() => live && setList(UNAVAILABLE));
    return () => { live = false; };
  }, []);

  function setSpeakingNow(on) {
    speakingRef.current = on;
    setSpeaking(on);
    setTalking(on);
  }

  // Closing the panel stops the voice.
  useEffect(() => () => {
    if (speakingRef.current) {
      stopSpeaking();
      setTalking(false);
    }
  }, []);

  const suggestion = list?.[position];
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

  function next() {
    if (speakingRef.current) {
      stopSpeaking();
      setSpeakingNow(false);
    }
    setPosition((p) => (p + 1) % list.length);
  }

  function readAloud() {
    if (speakingRef.current) {
      stopSpeaking();
      setSpeakingNow(false);
      return;
    }
    setSpeakingNow(true);
    speak(suggestion.text, { onEnd: () => setSpeakingNow(false) });
  }

  return (
    <section aria-label="Suggestion" aria-live="polite" className="relative col-span-2 mb-1 mt-2 rounded-lg bg-indigo-50 p-2 text-xs dark:bg-indigo-950/40">
      <span aria-hidden="true" className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-indigo-50 dark:bg-indigo-950/40" />
      {!suggestion ? (
        <p className="muted">Thinking&hellip;</p>
      ) : (
        <>
          <p className="text-sm leading-snug">{suggestion.text}</p>
          {suggestion.link && (
            <Link to={suggestion.link.to} onClick={onNavigate} className="tap mt-1 text-indigo-700 underline dark:text-indigo-300">
              {suggestion.link.label}
            </Link>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <button type="button" className="btn-ghost px-1.5 text-xs" onClick={next} disabled={list.length < 2}>
              <Icon name="chevronRight" className="h-3.5 w-3.5" /> Next suggestion
            </button>
            {canSpeak && (
              <button type="button" className="btn-ghost px-1.5 text-xs" onClick={readAloud} aria-pressed={speaking}>
                <Icon name={speaking ? 'x' : 'volume'} className="h-3.5 w-3.5" /> {speaking ? 'Stop' : 'Read aloud'}
              </button>
            )}
            {list.length > 1 && <span className="ml-auto muted">{position + 1} of {list.length}</span>}
          </div>
        </>
      )}
    </section>
  );
}
