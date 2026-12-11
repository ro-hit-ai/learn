import { useState } from 'react';
import { Link } from 'react-router-dom';

// Each state differs by symbol and border style, not just colour.
export const states = {
  done: { mark: '✓', label: 'Done', className: 'border-emerald-700 bg-emerald-700 text-white dark:border-emerald-300 dark:bg-emerald-300 dark:text-slate-950' },
  today: { mark: '●', label: 'Today', className: 'border-2 border-indigo-600 bg-indigo-50 text-indigo-800 dark:border-indigo-300 dark:bg-indigo-950 dark:text-indigo-100' },
  behind: { mark: '!', label: 'Not ticked off', className: 'border-dashed border-amber-700 bg-amber-50 text-amber-900 dark:border-amber-300 dark:bg-amber-950 dark:text-amber-100' },
  upcoming: { mark: '', label: 'Upcoming', className: 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300' },
};

export default function DayStrip({ days, today }) {
  const [active, setActive] = useState(null);
  const shown = days.find((d) => d.day === (active ?? today));
  return (
    <div>
      <ol className="grid grid-cols-6 gap-1 sm:grid-cols-10 xl:grid-cols-15" aria-label={`${days.length}-day plan`}>
        {days.map((d) => {
          const s = states[d.status] ?? states.upcoming;
          return (
            <li key={d.day}>
              <Link
                to="/roadmap"
                aria-label={`Day ${d.day}: ${d.title}, ${s.label}`}
                onMouseEnter={() => setActive(d.day)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(d.day)}
                onBlur={() => setActive(null)}
                className={`flex h-11 flex-col items-center justify-center rounded-md border text-xs font-semibold leading-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${s.className}`}
              >
                <span>{d.day}</span>
                <span aria-hidden="true" className="h-4 text-xs">{s.mark}</span>
              </Link>
            </li>
          );
        })}
      </ol>
      {shown && (
        <p className="mt-2 text-sm">
          <strong>Day {shown.day}: {shown.title}</strong>
          <span className="text-slate-600 dark:text-slate-300">
            {' '}· {(states[shown.status] ?? states.upcoming).label}
            {shown.lessons.length > 0 && ` · ${shown.lessons.filter((l) => l.status === 'complete').length} of ${shown.lessons.length} lessons complete`}
          </span>
        </p>
      )}
      <ul className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300">
        {Object.entries(states).map(([key, s]) => (
          <li key={key} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`flex h-5 w-5 items-center justify-center rounded border text-xs font-semibold ${s.className}`}>{s.mark}</span>
            {s.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
