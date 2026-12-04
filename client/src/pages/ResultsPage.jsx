import { Link, useLocation, useParams } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { ErrorState, Loading } from '../components/PageState.jsx';
import MarkdownView from '../components/MarkdownView.jsx';
import ProgressRing from '../components/ProgressRing.jsx';
import Icon from '../components/Icon.jsx';
import { PLACEMENT_SCORE } from '../lib/moduleProgress.js';
import { formatAnswer, formatDateTime } from '../lib/format.js';

export default function ResultsPage() {
  const { id, attemptId } = useParams();
  const fromSubmit = useLocation().state;
  // Right after submitting we already have the result; on refresh we fetch it.
  const { data, loading, error, reload } = useApi(
    () => (fromSubmit?.attempt?.id === attemptId ? Promise.resolve(fromSubmit) : endpoints.attempt(id, attemptId)),
    [id, attemptId],
  );
  if (loading && !data) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { attempt, assessment, results, weakLessons } = data;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="card flex flex-wrap items-center gap-6 p-6">
        <ProgressRing percent={attempt.score} size={96} stroke={8} label="Score" />
        <div className="flex-1">
          <p className="text-sm muted">{assessment.title}</p>
          <h1 className={`text-2xl font-bold ${attempt.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
            {attempt.passed ? 'Passed!' : 'Not passed yet'}
          </h1>
          <p className="text-sm muted">
            {results.filter((r) => r.correct).length}/{results.length} correct · pass mark {assessment.passMark}% · {formatDateTime(attempt.takenAt)}
          </p>
          {assessment.scope === 'topic' && attempt.score >= PLACEMENT_SCORE && (
            <p className="mt-1 text-sm">Every lesson in this topic is now marked complete.</p>
          )}
          {!attempt.passed && (
            <p className="mt-1 text-sm">You can retake it in 1 hour. Re-read the lessons below first.</p>
          )}
        </div>
      </div>

      {attempt.weakTags.length > 0 && (
        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">Weak spots</h2>
          <div className="flex flex-wrap gap-2">
            {attempt.weakTags.map((t) => (
              <span key={t} className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800 dark:bg-red-900/40 dark:text-red-200">{t}</span>
            ))}
          </div>
          <p className="text-sm muted">These tags are added to your review queue and will be quizzed again in 2 days.</p>
          {weakLessons.length > 0 && (
            <div>
              <h3 className="mb-1 text-sm font-semibold">Re-read these lessons</h3>
              <ul className="space-y-1">
                {weakLessons.map((l) => (
                  <li key={l.slug}><Link className="text-indigo-600 hover:underline dark:text-indigo-400" to={`/lessons/${l.slug}`}>{l.title}</Link> <span className="text-xs muted">({l.tags.join(', ')})</span></li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Question by question</h2>
        {results.map((r, i) => (
          <div key={r.key} className={`card border-l-4 p-5 ${r.correct ? 'border-l-emerald-500' : 'border-l-red-500'}`}>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <span className={`flex h-5 w-5 items-center justify-center rounded-full text-white ${r.correct ? 'bg-emerald-500' : 'bg-red-500'}`}>
                <Icon name={r.correct ? 'check' : 'x'} className="h-3 w-3" />
              </span>
              Question {i + 1}
            </div>
            <MarkdownView>{r.prompt}</MarkdownView>
            {r.code && <MarkdownView className="mt-2">{'```jsx\n' + r.code + '\n```'}</MarkdownView>}
            <dl className="mt-3 grid gap-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-3">
              <dt className="muted">Your answer</dt><dd className="font-mono">{formatAnswer(r, r.yourAnswer)}</dd>
              {!r.correct && (<><dt className="muted">{r.type === 'short' ? 'Answer must include' : 'Correct answer'}</dt><dd className="font-mono">{formatAnswer(r, r.answer)}</dd></>)}
            </dl>
            {r.explanation && <MarkdownView compact className="mt-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">{r.explanation}</MarkdownView>}
          </div>
        ))}
      </section>

      <div className="flex gap-2">
        <Link className="btn-secondary" to="/">Dashboard</Link>
        <Link className="btn-secondary" to="/review">Review queue</Link>
      </div>
    </div>
  );
}
