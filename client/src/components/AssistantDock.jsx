// The assistant dock, bottom-right on every page: quick actions, reactions and the optional 3D robot.
// Every reaction is also one line of plain text in a live region, so it works without the robot.
import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useCurriculum } from '../context/CurriculumContext.jsx';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import { formatMinutes, lessonIndex, nextLesson, pace, splitTracks } from '../lib/dashboard.js';
import {
  completion, dueLine, FOCUS_MS, IDLE_MS, loadFocusEnd, newlyFinished, onReaction, onTalking,
  react, REACTIONS, saveFocusEnd, takePending, wins,
} from '../lib/assistant.js';
import { formatClock } from '../lib/sessionTimer.js';
import { loadAvatarOn, storeAvatarOn } from '../lib/studyBuddy.js';
import Icon from './Icon.jsx';

const Avatar3D = lazy(() => import('./Avatar3D.jsx'));
const MESSAGE_MS = 8000;
const MINIMISED_KEY = 'mern-sprint:assistant-minimised';

// If WebGL or the model fails, the dock keeps working without the robot.
// (Error boundaries must be class components; React has no hook for this.)
class AvatarBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p className="p-2 text-center text-xs muted">The 3D robot could not load here.</p> : this.props.children;
  }
}

// The current line of text and the robot's current animation.
function useReactions() {
  const [message, setMessage] = useState('');
  const [clip, setClip] = useState(null);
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
      setClip({ name: REACTIONS[name].clip, id: current.current.at });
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

  // Sit down after 10 quiet minutes; stand up again at the next sign of life.
  useEffect(() => {
    let idle;
    const wake = () => {
      clearTimeout(idle);
      if (current.current?.name === 'idle') {
        current.current = null;
        setClip(null);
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

  return { message, clip, say };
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

const Action = ({ icon, children, ...props }) => (
  <button type="button" className="btn-ghost w-full justify-start gap-2 px-2 text-left text-sm" {...props}>
    <Icon name={icon} /> {children}
  </button>
);

export default function AssistantDock({ onSearch }) {
  const navigate = useNavigate();
  const { modules } = useCurriculum();
  const [open, setOpen] = useState(false);
  const [avatarOn, setAvatarOn] = useStored(loadAvatarOn, storeAvatarOn);
  const [minimised, setMinimised] = useStored(
    () => localStorage.getItem(MINIMISED_KEY) === 'yes',
    (on) => localStorage.setItem(MINIMISED_KEY, on ? 'yes' : 'no'),
  );
  const [talking, setTalking] = useState(false);
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { message, clip, say } = useReactions();
  const focus = useFocusSession();
  const toggleRef = useRef(null);
  useCompletionReactions();
  useEffect(() => onTalking(setTalking), []);

  const showRobot = avatarOn && (open || !minimised);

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
      const [plan, review] = await Promise.all([endpoints.plan(), endpoints.review()]);
      fn(plan, review, lessonIndex(splitTracks(modules ?? []).core));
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

  return (
    <div className="pointer-events-none fixed bottom-3 right-3 z-30 flex flex-col items-end gap-2"
      onKeyDown={(e) => e.key === 'Escape' && open && close()}>
      {/* Always in the page, so screen readers hear new lines. */}
      <div role="status" className="max-w-64">
        {message && <p className="card pointer-events-auto px-3 py-2 text-sm shadow-lg">{message}</p>}
      </div>

      {(open || showRobot) && (
        <div data-assistant-robot={showRobot && !open ? '' : undefined} className={`card pointer-events-auto shadow-lg ${open ? 'w-64 p-2' : 'relative w-24 p-1'}`}>
          {showRobot && (
            <div className={`cursor-grab touch-none overflow-hidden rounded-lg bg-indigo-50 active:cursor-grabbing dark:bg-indigo-950/40 ${open ? 'h-40' : 'h-28'}`}
              title="Drag to turn, scroll to zoom">
              <AvatarBoundary>
                <Suspense fallback={<div className="h-full w-full animate-pulse bg-indigo-100 dark:bg-indigo-900/40" />}>
                  <Avatar3D clip={clip} talking={talking} still={reduceMotion} />
                </Suspense>
              </AvatarBoundary>
            </div>
          )}
          {showRobot && !open && (
            <button type="button" className="btn-ghost absolute right-1 top-1 px-1" onClick={() => setMinimised(true)} aria-label="Minimise the robot">
              <Icon name="x" className="h-3 w-3" />
            </button>
          )}

          {open && (
            <div id="assistant-panel" role="group" aria-label="Assistant quick actions" className="mt-1">
              <Action icon="play" onClick={continueLesson}>Continue my lesson</Action>
              <Action icon="calendar" onClick={dueToday}>What&rsquo;s due today?</Action>
              <Action icon="refresh" onClick={() => go('/review')}>Review cards due</Action>
              <Action icon="clock" onClick={focus.toggle}>
                {focus.left ? `Stop focus session (${focus.left})` : 'Start a 25-minute focus session'}
              </Action>
              <Action icon="code" onClick={() => go('/scratchpad')}>Open the scratchpad</Action>
              <Action icon="search" onClick={() => { setOpen(false); onSearch(); }}>Search lessons</Action>
              <button type="button" role="switch" aria-checked={avatarOn}
                onClick={() => { setAvatarOn(!avatarOn); setMinimised(false); }}
                className="mt-1 flex w-full items-center gap-2 border-t border-line px-2 pt-2 text-xs muted">
                <span aria-hidden="true" className={`relative h-4 w-7 rounded-full transition-colors ${avatarOn ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'}`}>
                  <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${avatarOn ? 'left-3.5' : 'left-0.5'}`} />
                </span>
                3D robot
              </button>
            </div>
          )}
        </div>
      )}

      <button ref={toggleRef} type="button" aria-expanded={open} aria-controls={open ? 'assistant-panel' : undefined}
        onClick={() => { setOpen((o) => !o); setMinimised(false); }}
        className="btn-primary pointer-events-auto rounded-full px-3 py-2 shadow-lg">
        <Icon name={open ? 'chevronDown' : 'bulb'} />
        <span className={open || showRobot || focus.left ? '' : 'sr-only'}>{focus.left && !open ? focus.left : 'Assistant'}</span>
      </button>
    </div>
  );
}
