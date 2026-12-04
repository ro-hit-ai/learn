import { useId, useRef } from 'react';
import Icon from './Icon.jsx';

// Accessible accordion (WAI-ARIA "Accordion" pattern).
//
// - Each header is a real <button> inside a heading, with aria-expanded and aria-controls.
// - Each panel has role="region" and aria-labelledby pointing back at its button.
// - Enter and Space toggle (native button behaviour). ArrowUp/ArrowDown move between headers
//   (wrapping), Home/End jump to the first/last header.
// - Closed panels are `inert`, so their links can't be tabbed to or read out.
// - The open/close animation is skipped for people who prefer reduced motion.
//
// Controlled: the parent owns which items are open (`openIds`, a Set) and gets `onToggle(id)`.
//
// items: [{ id, title, meta?, content }]
export default function Accordion({ items, openIds, onToggle, headingLevel = 3 }) {
  const baseId = useId();
  const buttons = useRef([]);
  const Heading = `h${headingLevel}`;

  function onKeyDown(event, index) {
    const last = items.length - 1;
    const target = {
      ArrowDown: index === last ? 0 : index + 1,
      ArrowUp: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    buttons.current[target]?.focus();
  }

  return (
    <div className="space-y-3">
      {items.map((item, index) => {
        const open = openIds.has(item.id);
        const buttonId = `${baseId}-button-${index}`;
        const panelId = `${baseId}-panel-${index}`;
        return (
          <div key={item.id} className="card">
            <Heading className="m-0">
              <button
                ref={(el) => { buttons.current[index] = el; }}
                id={buttonId}
                data-item={item.id}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => onToggle(item.id)}
                onKeyDown={(e) => onKeyDown(e, index)}
                className="flex w-full items-center gap-3 rounded-xl p-4 text-left hover:bg-slate-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:hover:bg-slate-800/60 dark:focus-visible:outline-indigo-400"
              >
                <Icon
                  name="chevronDown"
                  className={`h-5 w-5 shrink-0 text-slate-600 transition-transform duration-200 motion-reduce:transition-none dark:text-slate-300 ${open ? 'rotate-180' : ''}`}
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-slate-900 dark:text-white">{item.title}</span>
                  {item.meta && <span className="block text-sm text-slate-600 dark:text-slate-300">{item.meta}</span>}
                </span>
              </button>
            </Heading>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              data-state={open ? 'open' : 'closed'}
              // React 18 doesn't know `inert` yet; an empty-string attribute turns it on.
              inert={open ? undefined : ''}
              className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="border-t border-slate-200 p-3 dark:border-slate-800">{item.content}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
