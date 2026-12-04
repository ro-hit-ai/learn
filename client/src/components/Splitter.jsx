import { useState } from 'react';

// The draggable bar between two panes (WAI-ARIA "window splitter").
// Mouse or touch: drag it; double-click resets. Keyboard: Left/Right arrows, Home, End, Enter resets.
// fromPointer(clientX, barElement) turns a pointer position into a pane size.
export default function Splitter({ label, value, range, step, fromPointer, onChange, className = '' }) {
  const [dragging, setDragging] = useState(false);

  function onKeyDown(e) {
    const next = {
      ArrowLeft: value - step,
      ArrowRight: value + step,
      Home: range.min,
      End: range.max,
      Enter: range.fallback,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    onChange(next);
  }

  // While dragging, iframes (the preview) must not swallow the pointer.
  const setDrag = (on) => {
    setDragging(on);
    document.documentElement.classList.toggle('resizing', on);
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={Math.round(value)}
      aria-valuemin={range.min}
      aria-valuemax={range.max}
      tabIndex={0}
      title={`${label}: drag, or use the arrow keys. Double-click to reset.`}
      onKeyDown={onKeyDown}
      onDoubleClick={() => onChange(range.fallback)}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.focus();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        setDrag(true);
      }}
      onPointerMove={(e) => dragging && onChange(fromPointer(e.clientX, e.currentTarget))}
      onPointerUp={() => setDrag(false)}
      onPointerCancel={() => setDrag(false)}
      onLostPointerCapture={() => setDrag(false)}
      className={`group flex w-3 shrink-0 cursor-col-resize touch-none justify-center ${className}`}
    >
      <span aria-hidden="true" className={`h-full w-0.5 rounded-full group-hover:bg-indigo-500 group-focus-visible:bg-indigo-500 ${dragging ? 'bg-indigo-500' : 'bg-line'}`} />
    </div>
  );
}
