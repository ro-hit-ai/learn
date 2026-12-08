import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

// Tabs with the usual keyboard support: Left/Right (wrapping), Home and End.
// Pair each tab with a panel: id={panelId(idBase, tab)} role="tabpanel" aria-labelledby={tabId(idBase, tab)}.
export const tabId = (idBase, id) => `${idBase}-tab-${id}`;
export const panelId = (idBase, id) => `${idBase}-panel-${id}`;

export default function TabList({ label, idBase, tabs, value, onChange, className = '' }) {
  const buttons = useRef({});
  const scroller = useRef(null);
  const [more, setMore] = useState(false);

  // When the tabs don't fit, a fade with an arrow on the right shows there are more.
  useEffect(() => {
    const el = scroller.current;
    const update = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    update();
    el.addEventListener('scroll', update, { passive: true });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      observer?.disconnect();
    };
  }, [tabs.length]);

  // Keep the chosen tab in view (only after a change, so loading the page doesn't scroll).
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    buttons.current[value]?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [value]);

  function onKeyDown(e) {
    const i = tabs.indexOf(value);
    const next = {
      ArrowRight: tabs[(i + 1) % tabs.length],
      ArrowLeft: tabs[(i - 1 + tabs.length) % tabs.length],
      Home: tabs[0],
      End: tabs[tabs.length - 1],
    }[e.key];
    if (!next) return;
    e.preventDefault();
    onChange(next);
    buttons.current[next]?.focus();
  }

  return (
    <div className={`relative ${className}`}>
    <div ref={scroller} role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto [scrollbar-width:none]" onKeyDown={onKeyDown}>
      {tabs.map((t) => (
        <button key={t} ref={(el) => { buttons.current[t] = el; }} type="button" role="tab" id={tabId(idBase, t)}
          aria-selected={value === t} aria-controls={panelId(idBase, t)} tabIndex={value === t ? 0 : -1}
          onClick={() => onChange(t)}
          className={`min-w-11 shrink-0 border-b-2 px-2.5 py-2 max-md:min-h-11 text-sm sm:px-3 font-medium capitalize focus-visible:-outline-offset-2 ${value === t
            ? 'border-indigo-600 text-indigo-700 dark:text-indigo-300' : 'border-transparent muted hover:text-slate-900 dark:hover:text-white'}`}>
          {t}
        </button>
      ))}
    </div>
    {more && (
      <button type="button" tabIndex={-1} aria-hidden="true" title="More tabs"
        onClick={() => scroller.current.scrollBy({ left: 160, behavior: 'smooth' })}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-end bg-linear-to-l from-surface from-40% to-transparent pr-1 text-ink-soft">
        <Icon name="chevronRight" className="h-4 w-4" />
      </button>
    )}
    </div>
  );
}
