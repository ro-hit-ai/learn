import { useId } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { formatDateTime } from '../lib/format.js';
import { PLACEMENT_SCORE } from '../lib/moduleProgress.js';

const label = 'Test out of this topic';

// Shown while a topic still has unfinished lessons: take its assessment now to skip ahead.
export default function TestOutRow({ a, lessonCount }) {
  const noteId = useId();
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-control border border-line p-3">
      <Icon name="flag" className="h-5 w-5 shrink-0" />
      <div className="min-w-0 flex-1 basis-60">
        <p className="font-medium">Already know this?</p>
        <p id={noteId} className="text-sm text-ink-soft">
          Score {PLACEMENT_SCORE}% or more on the {a.questionCount}-question assessment to mark all {lessonCount} lessons complete.
          {a.bestScore !== null ? ` Best so far: ${a.bestScore}%.` : ''}
        </p>
        {a.retakeAt && (
          <p className="text-sm font-medium text-amber-800 dark:text-amber-200">You can try again at {formatDateTime(a.retakeAt)}.</p>
        )}
      </div>
      {a.retakeAt ? (
        <button type="button" className="btn-secondary cursor-not-allowed opacity-60" aria-disabled="true" aria-describedby={noteId}>
          <Icon name="lock" /> {label}
        </button>
      ) : (
        <Link className="btn-secondary" to={`/assessments/${a.id}`} aria-describedby={noteId}>{label}</Link>
      )}
    </div>
  );
}
