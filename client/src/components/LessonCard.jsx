import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';

const modeLabel = { sandpack: 'React playground', 'js-worker': 'JS exercise', 'py-worker': 'Python exercise', 'local-lab': 'Local lab' };

// Status uses an icon shape AND a text label, never colour alone.
export const lessonStatus = {
  complete: { icon: 'checkCircle', label: 'Complete', className: 'text-emerald-700 dark:text-emerald-300' },
  in_progress: { icon: 'circleDot', label: 'In progress', className: 'text-amber-800 dark:text-amber-200' },
  not_started: { icon: 'circle', label: 'Not started', className: 'text-slate-600 dark:text-slate-300' },
};

export default function LessonCard({ lesson }) {
  const status = lessonStatus[lesson.status] ?? lessonStatus.not_started;
  return (
    <Link
      to={`/lessons/${lesson.slug}`}
      className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:hover:bg-slate-800 dark:focus-visible:outline-indigo-400"
    >
      <Icon name={status.icon} className={`h-5 w-5 shrink-0 ${status.className}`} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-medium text-slate-900 dark:text-white">{lesson.title}</span>
          <span className={`text-xs font-semibold ${status.className}`}>{status.label}{lesson.testedOut ? ' (tested out)' : ''}</span>
        </span>
        <span className="block text-xs text-slate-600 dark:text-slate-300">
          {[lesson.estMinutes && `${lesson.estMinutes} min`, modeLabel[lesson.mode]].filter(Boolean).join(' · ')}
        </span>
      </span>
    </Link>
  );
}
