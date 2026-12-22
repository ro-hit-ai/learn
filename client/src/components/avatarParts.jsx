// Pieces both 3D avatars share (the VRM character and your talking photo).
import { useEffect, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';

// 30 pictures a second is smooth enough for idle movement and half the work of 60.
const FRAME_MS = 1000 / 30;

// The cursor anywhere on the page, not only over the picture.
export function useCursor(invalidate) {
  const cursor = useRef(null);
  useEffect(() => {
    const move = (e) => {
      cursor.current = { x: e.clientX, y: e.clientY };
      invalidate();
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [invalidate]);
  return cursor;
}

// Asks for a new picture 30 times a second, and not at all while the tab is hidden or the avatar rests.
export function Ticker({ running }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let id = null;
    const sync = () => {
      clearInterval(id);
      if (running && !document.hidden) id = setInterval(invalidate, FRAME_MS);
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [running, invalidate]);
  return null;
}

// After the "idle" reaction the face settles for a moment, then drawing stops.
export function useResting(face) {
  const [resting, setResting] = useState(false);
  useEffect(() => {
    setResting(false);
    if (face?.name !== 'relaxed') return undefined;
    const id = setTimeout(() => setResting(true), 2000);
    return () => clearTimeout(id);
  }, [face]);
  return resting;
}
