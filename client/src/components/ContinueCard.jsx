import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { loadLastLesson, resumeLesson } from '../lib/moduleProgress.js';

export default function ContinueCard({ moduleSlug, topics }) {
  const next = resumeLesson(topics, loadLastLesson(moduleSlug));
  if (!next) return null;
  const { lesson, topic, started } = next;
  return (
    <section aria-labelledby="continue-heading" className="card flex flex-wrap items-center gap-4 border-indigo-300 p-5 dark:border-indigo-800">
      <div className="min-w-0 flex-1 basis-60">
        <h2 id="continue-heading" className="text-sm font-semibold text-ink-soft">
          {started ? 'Continue where you left off' : 'Start here'}
        </h2>
        <p className="text-lg font-semibold">{lesson.title}</p>
        <p className="text-sm text-ink-soft">
          {topic.title}{lesson.estMinutes ? ` · about ${lesson.estMinutes} min` : ''}
        </p>
      </div>
      <Link className="btn-primary" to={`/lessons/${lesson.slug}`}>
        {started ? 'Continue' : 'Start'}<span className="sr-only">: {lesson.title}</span> <Icon name="chevronRight" />
      </Link>
    </section>
  );
}
