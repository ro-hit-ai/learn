import { useCallback, useEffect, useRef } from 'react';

// Calls fn only after `delay` ms without new calls. Used for autosave.
// flush() runs a pending call right away (we also flush when the component unmounts).
export function useDebouncedCallback(fn, delay) {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const timer = useRef(null);
  const pending = useRef(null);

  const flush = useCallback(() => {
    if (!pending.current) return;
    clearTimeout(timer.current);
    const args = pending.current;
    pending.current = null;
    fnRef.current(...args);
  }, []);

  const call = useCallback(
    (...args) => {
      pending.current = args;
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, delay);
    },
    [delay, flush],
  );

  useEffect(() => flush, [flush]);
  return [call, flush];
}
