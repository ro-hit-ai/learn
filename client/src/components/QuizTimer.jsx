import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

// Counts down to endsAt and calls onExpire once when time is up.
export default function QuizTimer({ endsAt, onExpire }) {
  const [left, setLeft] = useState(() => endsAt - Date.now());
  const expired = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    const id = setInterval(() => {
      const ms = endsAt - Date.now();
      setLeft(ms);
      if (ms <= 0 && !expired.current) {
        expired.current = true;
        onExpireRef.current();
      }
    }, 500);
    return () => clearInterval(id);
  }, [endsAt]);

  const secs = Math.max(0, Math.ceil(left / 1000));
  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  return (
    <span className={`inline-flex items-center gap-1 font-mono text-sm ${secs < 60 ? 'text-red-600 dark:text-red-400' : 'muted'}`}
      aria-label={`${secs} seconds left`}>
      <Icon name="clock" /> {mm}:{ss}
    </span>
  );
}
