import { useRef } from 'react';

// Tabs with the usual keyboard support: Left/Right (wrapping), Home and End.
// Pair each tab with a panel: id={panelId(idBase, tab)} role="tabpanel" aria-labelledby={tabId(idBase, tab)}.
export const tabId = (idBase, id) => `${idBase}-tab-${id}`;
export const panelId = (idBase, id) => `${idBase}-panel-${id}`;

export default function TabList({ label, idBase, tabs, value, onChange, className = '' }) {
  const buttons = useRef({});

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
    <div role="tablist" aria-label={label} className={`flex gap-1 overflow-x-auto ${className}`} onKeyDown={onKeyDown}>
      {tabs.map((t) => (
        <button key={t} ref={(el) => { buttons.current[t] = el; }} type="button" role="tab" id={tabId(idBase, t)}
          aria-selected={value === t} aria-controls={panelId(idBase, t)} tabIndex={value === t ? 0 : -1}
          onClick={() => onChange(t)}
          className={`border-b-2 px-3 py-2 text-sm font-medium capitalize focus-visible:-outline-offset-2 ${value === t
            ? 'border-indigo-600 text-indigo-700 dark:text-indigo-300' : 'border-transparent muted hover:text-slate-900 dark:hover:text-white'}`}>
          {t}
        </button>
      ))}
    </div>
  );
}
