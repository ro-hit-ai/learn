// The assistant dock, bottom-right on every page: quick actions, reactions and the optional 3D avatar.
// Every reaction is also one line of plain text in a live region, so it works without the avatar.
import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useCurriculum } from '../context/CurriculumContext.jsx';
import { useTrack } from '../context/TrackContext.jsx';
import { useDockLayout } from '../hooks/useDockLayout.js';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import { formatMinutes, nextLesson, pace, trackIndex } from '../lib/dashboard.js';
import { modulesOfTrack } from '../lib/track.js';
import {
  completion, dueLine, FOCUS_MS, IDLE_MS, loadFocusEnd, newlyFinished, onReaction, onTalking,
  react, REACTIONS, saveFocusEnd, takePending, wins,
} from '../lib/assistant.js';
import { formatClock } from '../lib/sessionTimer.js';
import { loadAvatarOn, storeAvatarOn } from '../lib/studyBuddy.js';
import { PHOTO_URL, usePhoto } from '../lib/photo.js';
import { loadSettings, storeSettings } from '../lib/assistantSettings.js';
import AssistantSettings from './AssistantSettings.jsx';
import Icon from './Icon.jsx';
import Suggestions from './Suggestions.jsx';

const Avatar3D = lazy(() => import('./Avatar3D.jsx'));
const MESSAGE_MS = 8000;
const MINIMISED_KEY = 'mern-sprint:assistant-minimised';

// If WebGL or the model fails, the dock keeps working without the avatar.
// (Error boundaries must be class components; React has no hook for this.)
class AvatarBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p className="p-2 text-center text-xs muted">The 3D avatar could not load here.</p> : this.props.children;
  }
}

// The current line of text and the avatar's current face.
function useReactions() {
  const [message, setMessage] = useState('');
  const [face, setFace] = useState(null);
  const current = useRef(null);
  const timer = useRef(null);

  const say = useRef((text) => {
    clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(''), MESSAGE_MS);
  }).current;

  useEffect(() => {
    const show = (name) => {
      if (!wins(name, current.current)) return;
      current.current = { name, at: Date.now() };
      setFace({ name: REACTIONS[name].face, id: current.current.at });
      say(REACTIONS[name].text);
    };
    const first = takePending();
    if (first) show(first);
    const stop = onReaction(show);
    return () => {
      stop();
      clearTimeout(timer.current);
    };
  }, [say]);

  // Rest after 10 quiet minutes; wake up again at the next sign of life.
  useEffect(() => {
    let idle;
    const wake = () => {
      clearTimeout(idle);
      if (current.current?.name === 'idle') {
        current.current = null;
        setFace(null);
        setMessage('');
      }
      idle = setTimeout(() => react('idle'), IDLE_MS);
    };
    const events = ['pointerdown', 'pointermove', 'keydown', 'scroll'];
    events.forEach((e) => window.addEventListener(e, wake, { passive: true, capture: true }));
    wake();
    return () => {
      clearTimeout(idle);
      events.forEach((e) => window.removeEventListener(e, wake, { capture: true }));
    };
  }, []);

  return { message, face, say };
}

// React when a lesson or a module becomes complete.
function useCompletionReactions() {
  const { modules } = useCurriculum();
  const before = useRef(null);
  useEffect(() => {
    if (!modules) return;
    const after = completion(modules);
    const earned = before.current && newlyFinished(before.current, after);
    before.current = after;
    if (earned) react(earned);
  }, [modules]);
}

function useFocusSession() {
  const [end, setEnd] = useState(loadFocusEnd);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    saveFocusEnd(end);
    if (!end) return undefined;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      if (time >= end) {
        setEnd(null);
        react('focus');
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [end]);
  return {
    left: end ? formatClock(Math.max(0, end - now)) : null,
    toggle: () => setEnd((e) => (e ? null : Date.now() + FOCUS_MS)),
  };
}

function useStored(initial, store) {
  const [value, setValue] = useState(initial);
  const update = (next) => {
    store(next);
    setValue(next);
  };
  return [value, update];
}

// A short label on screen; the full sentence is what screen readers and the tooltip say.
const Action = ({ icon, label, children, ...props }) => (
  <button type="button" className="btn-ghost min-w-0 justify-start gap-1.5 px-1.5 text-left text-xs" aria-label={label} title={label} {...props}>
    <Icon name={icon} className="h-3.5 w-3.5 shrink-0" /> {children}
  </button>
);

export default function AssistantDock({ onSearch }) {
  const navigate = useNavigate();
  const { modules } = useCurriculum();
  const { track } = useTrack();
  const [open, setOpen] = useState(false);
  const [avatarOn, setAvatarOn] = useStored(loadAvatarOn, storeAvatarOn);
  const [minimised, setMinimised] = useStored(
    () => localStorage.getItem(MINIMISED_KEY) === 'yes',
    (on) => localStorage.setItem(MINIMISED_KEY, on ? 'yes' : 'no'),
  );
  const [talking, setTalking] = useState(false);
  const photo = usePhoto(); // your own picture replaces the 3D character when it exists
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState(loadSettings);
  const changeSettings = (patch) => setSettings((s) => {
    const next = { ...s, ...patch };
    storeSettings(next);
    return next;
  });
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { message, face, say } = useReactions();
  const focus = useFocusSession();
  const toggleRef = useRef(null);
  const dockRef = useRef(null);
  const layout = useDockLayout(dockRef);
  useCompletionReactions();

  // A click anywhere else closes the panel, so it doesn't stay over the page.
  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => {
      if (!dockRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  useEffect(() => onTalking(setTalking), []);

  const showAvatar = avatarOn && (open || !minimised);

  function close() {
    setOpen(false);
    toggleRef.current?.focus();
  }

  function go(to) {
    setOpen(false);
    navigate(to);
  }

  // The quick actions that need data ask for it only when clicked.
  async function withPlan(fn) {
    try {
      const [plan, review] = await Promise.all([endpoints.plan(track), endpoints.review()]);
      fn(plan, review, trackIndex(modules ?? [], modulesOfTrack(modules ?? [], track), plan.days));
    } catch (error) {
      say(error.message);
    }
  }

  const continueLesson = () => withPlan((plan, _review, index) => {
    const next = nextLesson(plan.days, index);
    if (next) go(`/lessons/${next.slug}`);
    else say('Every lesson is complete. Time for your capstone.');
  });

  const dueToday = () => withPlan((plan, review, index) => {
    const p = pace(plan.days, plan.today, index);
    say(dueLine({ ...p, day: plan.today, todayMinutesText: formatMinutes(p.todayMinutes), reviews: review.due.length }));
  });

  function minimise() {
    setMinimised(true);
    close();
  }

  // Panel and avatar never grow past the space above the footer (the toggle button needs about 56px).
  const cardStyle = {
    width: open ? layout.size.width : undefined,
    maxHeight: layout.room ? Math.max(120, layout.room - 56) : undefined,
  };

  return (
    <div ref={dockRef} style={layout.style} className="pointer-events-none fixed z-30 flex flex-col items-end gap-2"
      onKeyDown={(e) => e.key === 'Escape' && open && close()}>
      {/* Always in the page, so screen readers hear new lines. */}
      <div role="status" className="max-w-64">
        {message && <p className="card pointer-events-auto px-3 py-2 text-sm shadow-lg">{message}</p>}
      </div>

      {(open || showAvatar) && (
        <div data-assistant-avatar={showAvatar && !open && !layout.moved ? '' : undefined} style={cardStyle}
          className={`card pointer-events-auto flex flex-col overflow-y-auto shadow-lg ${open ? 'max-w-[calc(100vw-1rem)] p-2' : 'w-24 p-1'}`}>
          <div className="mb-1 flex shrink-0 items-center gap-1">
            {open && (
              <button type="button" className="btn-ghost cursor-nwse-resize touch-none px-1" {...layout.resizeHandle}
                aria-label="Resize the assistant (drag, or use the arrow keys)" title="Drag to resize">
                <span aria-hidden="true">&#8598;</span>
              </button>
            )}
            <button type="button" className="btn-ghost min-w-0 flex-1 cursor-move touch-none justify-center px-1 text-xs muted" {...layout.moveHandle}
              aria-label="Move the assistant (drag, or use the arrow keys; Home resets)" title="Drag to move, double-click to reset">
              <span aria-hidden="true">&#8942;&#8942;</span>
            </button>
            <button type="button" className="btn-ghost px-1" onClick={minimise} aria-label="Minimise the assistant">
              <Icon name="x" className="h-3 w-3" />
            </button>
          </div>

          {showAvatar && (
            <div style={{ height: open ? layout.size.height : 120 }}
              className={`shrink-0 overflow-hidden rounded-lg bg-indigo-50 dark:bg-indigo-950/40 ${photo ? '' : 'cursor-grab touch-none active:cursor-grabbing'}`}
              title={photo ? undefined : 'Drag to turn, scroll to zoom. The eyes follow your cursor.'}>
              {photo ? (
                // While the guide speaks, a soft ring pulses around your picture.
                <div className="flex h-full w-full items-center justify-center p-2">
                  <img src={PHOTO_URL} alt="" data-talking={talking || undefined}
                    className={`aspect-square h-full max-h-full rounded-full object-cover shadow-md ring-4 transition-shadow duration-300 ease-soft ${talking && !reduceMotion ? 'animate-pulse ring-indigo-400' : 'ring-white dark:ring-slate-800'}`} />
                </div>
              ) : (
                <AvatarBoundary>
                  <Suspense fallback={<div className="h-full w-full animate-pulse bg-indigo-100 dark:bg-indigo-900/40" />}>
                    <Avatar3D face={face} talking={talking} still={reduceMotion} />
                  </Suspense>
                </AvatarBoundary>
              )}
            </div>
          )}

          {open && (
            <div id="assistant-panel" role="group" aria-label="Assistant quick actions" className="mt-1 grid grid-cols-2 gap-1">
              {settings.suggestions && <Suggestions onNavigate={() => setOpen(false)} />}
              <Action icon="play" label="Continue my lesson" onClick={continueLesson}>Continue</Action>
              <Action icon="calendar" label="Due today: what is due?" onClick={dueToday}>Due today</Action>
              <Action icon="refresh" label="Review cards due" onClick={() => go('/review')}>Review</Action>
              <Action icon="clock" label={focus.left ? `Stop focus session (${focus.left})` : 'Focus: start a 25-minute focus session'} onClick={focus.toggle}>
                {focus.left ? `Stop ${focus.left}` : 'Focus 25m'}
              </Action>
              <Action icon="code" label="Open the scratchpad" onClick={() => go('/scratchpad')}>Scratchpad</Action>
              <Action icon="search" label="Search lessons" onClick={() => { setOpen(false); onSearch(); }}>Search</Action>
              <div className="col-span-2 flex items-center gap-1 border-t border-line pt-2">
                <button type="button" role="switch" aria-checked={avatarOn}
                  onClick={() => { setAvatarOn(!avatarOn); setMinimised(false); }}
                  className="tap flex flex-1 items-center gap-2 px-1 text-xs muted">
                  <span aria-hidden="true" className={`relative h-4 w-7 rounded-full transition-colors ${avatarOn ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'}`}>
                    <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${avatarOn ? 'left-3.5' : 'left-0.5'}`} />
                  </span>
                  {photo ? 'Avatar' : '3D avatar'}
                </button>
                <button type="button" className="btn-ghost px-1.5 text-xs" aria-expanded={settingsOpen} aria-controls="assistant-settings"
                  onClick={() => setSettingsOpen((o) => !o)}>
                  <Icon name="sliders" className="h-3.5 w-3.5" /> Voice
                </button>
              </div>
              {settingsOpen && <div id="assistant-settings" className="col-span-2"><AssistantSettings settings={settings} onChange={changeSettings} /></div>}
            </div>
          )}
        </div>
      )}

      <button ref={toggleRef} type="button" aria-expanded={open} aria-controls={open ? 'assistant-panel' : undefined}
        onClick={() => { setOpen((o) => !o); setMinimised(false); }}
        className="btn-primary pointer-events-auto rounded-full px-3 py-2 shadow-lg">
        <Icon name={open ? 'chevronDown' : 'bulb'} />
        <span className={open || showAvatar || focus.left ? '' : 'sr-only'}>{focus.left && !open ? focus.left : 'Assistant'}</span>
      </button>
    </div>
  );
}
