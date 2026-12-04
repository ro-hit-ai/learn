import { useEffect, useState } from 'react';
import { elapsed, formatClock, loadTimer, saveTimer, toggleTimer } from '../lib/sessionTimer.js';
import Icon from './Icon.jsx';

// Time studied in this browser tab. Click to pause or resume. It is not read out every second.
export default function SessionTimer() {
  const [timer, setTimer] = useState(() => loadTimer());
  const [now, setNow] = useState(() => Date.now());
  const paused = timer.since === null;

  useEffect(() => saveTimer(timer), [timer]);
  useEffect(() => {
    if (paused) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [paused]);

  const clock = formatClock(elapsed(timer, Math.max(now, timer.since ?? now)));
  const action = paused ? 'Resume session timer' : 'Pause session timer';
  return (
    <button type="button" className="btn-ghost gap-1.5 px-2 tabular-nums" title={action}
      aria-label={`${action}, ${clock}`}
      onClick={() => { setNow(Date.now()); setTimer((t) => toggleTimer(t)); }}>
      <Icon name={paused ? 'play' : 'clock'} />
      <span>{clock}</span>
      {paused && <span className="hidden text-xs muted sm:inline">paused</span>}
    </button>
  );
}
