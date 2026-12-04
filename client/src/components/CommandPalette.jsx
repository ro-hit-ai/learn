import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { search } from '../lib/search.js';

// Ctrl+K search (WAI-ARIA "combobox with a listbox"). Focus stays in the text box;
// Up/Down choose, Enter opens, Escape closes and puts focus back where it was.
// Mounted only while open.
export default function CommandPalette({ items, loading, onChoose, onClose }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef(null);
  const returnTo = useRef(document.activeElement);
  const results = useMemo(() => search(items, query), [items, query]);

  useEffect(() => input.current.focus(), []);
  useEffect(() => {
    document.getElementById(`palette-option-${active}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [active]);

  const cancel = () => {
    onClose();
    returnTo.current?.focus?.();
  };

  function onKeyDown(e) {
    const count = results.length;
    const move = { ArrowDown: active + 1, ArrowUp: active - 1 }[e.key];
    if (move !== undefined) {
      e.preventDefault();
      if (count) setActive((move + count) % count);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[active]) onChoose(results[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancel();
    } else if (e.key === 'Tab') {
      e.preventDefault(); // the box is the only control, so focus stays in the dialog
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[10vh]">
      <div className="absolute inset-0 bg-black/40" onClick={cancel} />
      <div role="dialog" aria-modal="true" aria-label="Search" className="card relative flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Icon name="search" className="h-4 w-4 shrink-0 muted" />
          <input ref={input} role="combobox" aria-expanded="true" aria-controls="palette-results" aria-autocomplete="list"
            aria-activedescendant={results.length ? `palette-option-${active}` : undefined}
            aria-label="Search lessons, topics and pages" placeholder="Jump to a lesson, topic or page..."
            className="w-full bg-transparent py-3 text-base outline-none focus-visible:outline-none" autoComplete="off" spellCheck="false"
            value={query} onKeyDown={onKeyDown} onChange={(e) => { setQuery(e.target.value); setActive(0); }} />
          <kbd className="text-xs muted">Esc</kbd>
        </div>
        <ul id="palette-results" role="listbox" aria-label="Results" className="relative min-h-0 overflow-y-auto p-2">
          {results.map((r, i) => (
            <li key={r.to} id={`palette-option-${i}`} role="option" aria-selected={i === active}
              onMouseMove={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => onChoose(r)}
              className={`flex cursor-pointer items-center gap-3 rounded-control border-l-2 px-3 py-2 ${i === active
                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60' : 'border-transparent'}`}>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{r.title}</span>
                <span className="block truncate text-xs muted">{r.context}</span>
              </span>
              <span className="shrink-0 text-xs muted">{r.type}</span>
            </li>
          ))}
        </ul>
        <p role="status" className={results.length ? 'sr-only' : 'px-5 pb-4 text-sm muted'}>
          {results.length ? `${results.length} results` : loading ? 'Still loading lessons...' : 'Nothing matches.'}
        </p>
      </div>
    </div>
  );
}
