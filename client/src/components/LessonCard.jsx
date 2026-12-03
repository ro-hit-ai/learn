import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge.jsx';
import Icon from './Icon.jsx';

const modeLabel = { sandpack: 'React playground', 'js-worker': 'JS exercise', 'local-lab': 'Local lab' };

export default function LessonCard({ lesson }) {
  return (
    <Link to={`/lessons/${lesson.slug}`}
      className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800">
      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
        lesson.status === 'complete' ? 'bg-emerald-500 text-white' : 'border-2 border-slate-300 dark:border-slate-600'}`}>
        {lesson.status === 'complete' && <Icon name="check" className="h-3.5 w-3.5" />}
      </span>
      <span className="flex-1">
        <span className="block font-medium">{lesson.title}</span>
        <span className="text-xs muted">
          {lesson.estMinutes ? `${lesson.estMinutes} min` : ''}{lesson.mode ? ` · ${modeLabel[lesson.mode]}` : ''}
        </span>
      </span>
      <StatusBadge status={lesson.status} />
    </Link>
  );
}
