import { Link } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { ErrorState, Loading } from '../components/PageState.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatDateTime } from '../lib/format.js';

// Searching notes is your Week 3 feature: add a search endpoint on the server and a search box here.
export default function NotesPage() {
  const { data, loading, error, reload } = useApi(() => endpoints.notes(), []);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Notes</h1>
        <p className="muted">Your explain-back notes from every lesson, newest first.</p>
      </div>
      {data.notes.length === 0 ? (
        <EmptyState title="No notes yet">Open a lesson and use the Notes tab to write what you learned.</EmptyState>
      ) : (
        <div className="space-y-3">
          {data.notes.map((n) => (
            <article key={n.lesson.slug} className="card p-5">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <Link className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400" to={`/lessons/${n.lesson.slug}`}>{n.lesson.title}</Link>
                <span className="text-xs muted">{n.module?.title} · {formatDateTime(n.updatedAt)}</span>
              </div>
              <p className="whitespace-pre-wrap text-sm">{n.notes}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
