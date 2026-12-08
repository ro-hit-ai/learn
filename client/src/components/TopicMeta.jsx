import Icon from './Icon.jsx';
import { lessonStatus } from './LessonCard.jsx';

const empty = { icon: 'circle', label: 'No lessons yet', className: 'text-slate-600 dark:text-slate-300' };

// The line under a topic title: status as icon plus words, the lesson count and a progress bar.
// Only <span>s, because it sits inside the accordion's <button>.
export default function TopicMeta({ progress }) {
  const { status, done, total, percent } = progress;
  const look = lessonStatus[status] ?? empty;
  return (
    <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className={`flex items-center gap-1 font-medium ${look.className}`}>
        <Icon name={look.icon} className="h-4 w-4" /> {look.label}
      </span>
      {total > 0 && (
        <>
          <span className="tabular-nums">{done} of {total} {total === 1 ? 'lesson' : 'lessons'} · {percent}%</span>
          {percent > 0 && (
            <span aria-hidden="true" className="block h-2 w-48 max-w-full overflow-hidden rounded-full bg-slate-300 dark:bg-slate-700">
              <span className="block h-full bg-indigo-600 dark:bg-indigo-400" style={{ width: `${percent}%` }} />
            </span>
          )}
        </>
      )}
    </span>
  );
}
