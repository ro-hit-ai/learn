import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useToast } from '../context/ToastContext.jsx';
import { ErrorState, Loading } from '../components/PageState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { states } from '../components/DayStrip.jsx';
import { useWideScreen } from '../hooks/useMediaQuery.js';
import { useTrack } from '../context/TrackContext.jsx';
import { trackTitle } from '../lib/track.js';

const cellStyle = {
  done: 'border-emerald-400 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40',
  today: 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/30 dark:bg-indigo-950/50',
  behind: 'border-dashed border-amber-600 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30',
  upcoming: 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900',
};
const statusText = { done: 'Done', today: 'Today', behind: 'Behind', upcoming: 'Upcoming' };
// The Web plan keeps its four weeks (the last one 9 days long). Longer plans have 6 study days a week.
export function weeksOf(length) {
  if (length === 30) return [[1, 7], [8, 14], [15, 21], [22, 30]];
  return Array.from({ length: Math.ceil(length / 6) }, (_, w) => [w * 6 + 1, Math.min(w * 6 + 6, length)]);
}

export default function Roadmap() {
  const toast = useToast();
  const { track } = useTrack();
  const { data, loading, error, reload, setData } = useApi(() => endpoints.plan(track), [track]);
  const [selected, setSelected] = useState(null);
  const details = useRef(null);
  const wide = useWideScreen();
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data || data.track !== track) return <Loading />;
  if (data.days.length === 0) {
    return (
      <div className="mx-auto max-w-6xl space-y-2">
        <h1 className="text-2xl font-bold">{trackTitle(track)} roadmap</h1>
        <p className="muted">This track has no day plan. Work through its modules in any order, from the sidebar.</p>
      </div>
    );
  }
  const weeks = weeksOf(data.days.length);

  const day = data.days.find((d) => d.day === (selected ?? data.today));

  async function toggle(i) {
    const checked = day.checked.includes(i) ? day.checked.filter((x) => x !== i) : [...day.checked, i];
    try {
      await endpoints.checkDay(day.day, checked, track);
      reload(); // the server decides the new status
      setData((d) => ({ ...d, days: d.days.map((x) => (x.day === day.day ? { ...x, checked } : x)) }));
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  // On wide screens the details sit beside the grid. On narrower ones they sit above it,
  // so after choosing a day we bring them into view.
  function choose(n) {
    setSelected(n);
    if (!wide) requestAnimationFrame(() => details.current?.scrollIntoView?.({ block: 'start' }));
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{trackTitle(track)}: {data.days.length}-day roadmap</h1>
        <p className="muted">A day is done when you tick everything on its checklist.</p>
      </div>

      <ul aria-label="Key" className="flex flex-wrap gap-4 text-xs muted">
        {Object.entries(statusText).map(([key, label]) => (
          <li key={key}><span aria-hidden="true" className="font-semibold">{states[key].mark || '○'}</span> {label}</li>
        ))}
      </ul>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
      <div className="order-2 space-y-4 lg:order-1">
        {weeks.map(([from, to], w) => (
          <div key={w}>
            <h2 className="mb-2 text-sm font-semibold muted">Week {w + 1}</h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
              {data.days.filter((d) => d.day >= from && d.day <= to).map((d) => (
                <button key={d.day} type="button" aria-pressed={day.day === d.day} onClick={() => choose(d.day)}
                  className={`rounded-lg border p-2 text-left transition hover:shadow ${cellStyle[d.status]} ${day.day === d.day ? 'outline-2 outline-offset-2 outline-indigo-500' : ''}`}>
                  <span className="flex items-center justify-between text-xs font-semibold">
                    Day {d.day}
                    <span aria-hidden="true">{states[d.status].mark || '○'}</span>
                    <span className="sr-only">, {statusText[d.status]}</span>
                  </span>
                  <span className="mt-1 line-clamp-2 block text-xs [overflow-wrap:anywhere] muted">{d.title}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {day && (
        <section ref={details} aria-label={`Day ${day.day} details`}
          className="card order-1 scroll-mt-[calc(var(--spacing-header)+1rem)] space-y-4 p-5 lg:sticky lg:top-[calc(var(--spacing-header)+1rem)] lg:order-2 lg:max-h-[calc(100vh-var(--spacing-header)-2rem)] lg:overflow-y-auto">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">Day {day.day}: {day.title}</h2>
            <span className="text-xs muted">({statusText[day.status]})</span>
          </div>
          <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-1 lg:gap-4">
            <div>
              <h3 className="mb-2 text-sm font-semibold muted">Goals</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm">{day.goals.map((g) => <li key={g}>{g}</li>)}</ul>
              <h3 className="mb-2 mt-4 text-sm font-semibold muted">Practice</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm">{day.practiceTasks.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold muted">Lessons</h3>
              {day.lessons.length === 0 && <p className="text-sm muted">None in the app for this day.</p>}
              <ul className="space-y-2">
                {day.lessons.map((l) => (
                  <li key={l.slug} className="flex items-center justify-between gap-2 text-sm">
                    {l.available
                      ? <Link className="tap text-indigo-600 hover:underline dark:text-indigo-400" to={`/lessons/${l.slug}`}>{l.title}</Link>
                      : <span className="muted">{l.title} (not written yet)</span>}
                    {l.available && <StatusBadge status={l.status} />}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold muted">Checklist</h3>
              <ul className="space-y-2">
                {day.checklist.map((item, i) => (
                  <li key={item}>
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <input type="checkbox" checked={day.checked.includes(i)} onChange={() => toggle(i)} />
                      <span className={day.checked.includes(i) ? 'line-through muted' : ''}>{item}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}
      </div>
    </div>
  );
}
