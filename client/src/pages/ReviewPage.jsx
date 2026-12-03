import { useState } from 'react';
import { Link } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useToast } from '../context/ToastContext.jsx';
import { ErrorState, Loading } from '../components/PageState.jsx';
import EmptyState from '../components/EmptyState.jsx';
import QuestionCard from '../components/QuestionCard.jsx';
import MarkdownView from '../components/MarkdownView.jsx';
import { formatAnswer, formatDate } from '../lib/format.js';

function ReviewItem({ item, onDone }) {
  const toast = useToast();
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const res = await endpoints.answerReview(item.id, answers);
      setResult(res);
      toast(res.passed ? `"${item.tag}" mastered!` : `"${item.tag}" will come back in 2 days.`, res.passed ? 'success' : 'info');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  const resultFor = (id) => result?.results.find((r) => r.id === id);
  return (
    <section className="card space-y-5 p-5">
      <div>
        <h2 className="text-lg font-semibold">Topic: {item.tag}</h2>
        {item.lessons.length > 0 && (
          <p className="text-sm muted">Related: {item.lessons.map((l, i) => (
            <span key={l.slug}>{i > 0 && ', '}<Link className="text-indigo-600 hover:underline dark:text-indigo-400" to={`/lessons/${l.slug}`}>{l.title}</Link></span>
          ))}</p>
        )}
      </div>
      {item.questions.length === 0 && <p className="text-sm muted">No questions found for this tag.</p>}
      {item.questions.map((q, i) => {
        const r = resultFor(q.id);
        return (
          <div key={q.id} className="space-y-2">
            <QuestionCard question={q} number={i + 1} value={answers[q.id]} disabled={Boolean(result)}
              onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} />
            {r && (
              <div className={`rounded-lg p-3 text-sm ${r.correct ? 'bg-emerald-50 dark:bg-emerald-950/30' : 'bg-red-50 dark:bg-red-950/30'}`}>
                <p className="font-semibold">{r.correct ? 'Correct' : `Answer: ${formatAnswer(q, r.answer)}`}</p>
                {r.explanation && <MarkdownView className="text-sm">{r.explanation}</MarkdownView>}
              </div>
            )}
          </div>
        );
      })}
      {result ? (
        <button className="btn-secondary" onClick={onDone}>Done</button>
      ) : (
        <button className="btn-primary" disabled={busy || item.questions.length === 0} onClick={submit}>
          {busy ? 'Checking...' : 'Check answers'}
        </button>
      )}
    </section>
  );
}

export default function ReviewPage() {
  const { data, loading, error, reload } = useApi(() => endpoints.review(), []);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Review queue</h1>
        <p className="muted">Topics you missed in an assessment come back here 2 days later. Get them all right to clear them.</p>
      </div>
      {data.due.length === 0 ? (
        <EmptyState title="Nothing due right now">
          {data.upcoming.length > 0 ? 'Upcoming reviews are listed below.' : 'Take an assessment; anything you miss will show up here.'}
        </EmptyState>
      ) : (
        data.due.map((item) => <ReviewItem key={item.id} item={item} onDone={reload} />)
      )}
      {data.upcoming.length > 0 && (
        <section>
          <h2 className="mb-2 font-semibold">Coming up</h2>
          <ul className="card divide-y divide-slate-200 dark:divide-slate-800">
            {data.upcoming.map((u) => (
              <li key={u.tag} className="flex justify-between p-3 text-sm">
                <span>{u.tag}</span><span className="muted">{formatDate(u.dueAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
