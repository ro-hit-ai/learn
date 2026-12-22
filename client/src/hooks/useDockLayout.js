// Dragging, resizing and "stay above the footer" for the assistant dock.
import { useEffect, useLayoutEffect, useState } from 'react';
import { clampPosition, clampSize, footerFloor, GAP, HOME, loadLayout, SIZE, storeLayout, TALL, tallFit } from '../lib/dockLayout.js';

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const STEP = 16;

// Calls move(dx, dy) while the pointer is held down.
function drag(event, move) {
  if (event.button !== 0) return;
  event.preventDefault();
  const from = { x: event.clientX, y: event.clientY };
  const onMove = (e) => move(e.clientX - from.x, e.clientY - from.y);
  const stop = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', stop);
    window.removeEventListener('pointercancel', stop);
    document.body.style.userSelect = '';
  };
  document.body.style.userSelect = 'none';
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', stop);
  window.addEventListener('pointercancel', stop);
}

// portrait: the avatar is a half-body picture, which has its own, taller size.
export function useDockLayout(ref, portrait = false) {
  const [{ position, size: normal, tall }, setLayout] = useState(loadLayout);
  const size = portrait ? tall : normal;
  // What the screen allows right now: the wanted position, pushed back inside if needed.
  const [fit, setFit] = useState({ ...HOME, room: null });

  useEffect(() => storeLayout({ position, size: normal, tall }), [position, normal, tall]);

  // The footer can appear, move or disappear at any time, so watch the page.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let frame = 0;
    const again = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; setTick((t) => t + 1); });
    };
    window.addEventListener('resize', again);
    window.addEventListener('scroll', again, { passive: true, capture: true });
    const watcher = new MutationObserver(again);
    watcher.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', again);
      window.removeEventListener('scroll', again, { capture: true });
      watcher.disconnect();
    };
  }, []);

  // Runs after every render, because opening the panel changes the dock's size.
  useLayoutEffect(() => {
    const view = { width: window.innerWidth, height: window.innerHeight };
    const footer = document.querySelector('[data-assistant-avoid]')?.getBoundingClientRect();
    const floor = footerFloor(view.height, footer);
    const box = { width: ref.current.offsetWidth, height: ref.current.offsetHeight };
    const wanted = position ?? HOME;
    const next = { ...clampPosition(wanted, box, view, Math.max(floor, position ? GAP : HOME.bottom)), room: view.height - floor - GAP };
    if (next.right !== fit.right || next.bottom !== fit.bottom || next.room !== fit.room) setFit(next);
  });
  void tick; // a new tick only exists to run the effect above again

  // Never save a spot outside the screen.
  const place = (right, bottom) => {
    const box = { width: ref.current.offsetWidth, height: ref.current.offsetHeight };
    const view = { width: window.innerWidth, height: window.innerHeight };
    setLayout((l) => ({ ...l, position: clampPosition({ right, bottom }, box, view) }));
  };
  const resize = (width, height) => setLayout((l) => ({ ...l, [portrait ? 'tall' : 'size']: clampSize({ width, height }, portrait) }));

  const shown = portrait ? tallFit(size, fit.room, window.innerWidth) : null;
  return {
    size: { ...size, ...shown },
    beside: Boolean(shown?.beside), // the picture stands next to the buttons, not above them
    moved: position !== null,
    style: { right: fit.right, bottom: fit.bottom },
    room: fit.room, // the most height the dock may use
    // Drag with the mouse, or use the arrow keys. Home or a double click puts it back.
    moveHandle: {
      onPointerDown: (e) => drag(e, (dx, dy) => place(fit.right - dx, fit.bottom - dy)),
      onDoubleClick: () => setLayout({ position: null, size: SIZE, tall: TALL }),
      onKeyDown: (e) => {
        if (e.key === 'Home') setLayout({ position: null, size: SIZE, tall: TALL });
        if (!ARROWS[e.key]) return;
        e.preventDefault();
        const [x, y] = ARROWS[e.key];
        place(fit.right - x * STEP, fit.bottom - y * STEP);
      },
    },
    // The handle is at the top-left corner: dragging up and left makes the panel bigger.
    resizeHandle: {
      onPointerDown: (e) => drag(e, (dx, dy) => resize(size.width - dx, size.height - dy)),
      onKeyDown: (e) => {
        if (!ARROWS[e.key]) return;
        e.preventDefault();
        const [x, y] = ARROWS[e.key];
        resize(size.width - x * STEP, size.height - y * STEP);
      },
    },
  };
}
