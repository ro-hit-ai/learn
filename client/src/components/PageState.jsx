import { Link } from 'react-router-dom';

export function Loading({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center gap-3 p-12 muted" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600" />
      {label}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  const notFound = error?.status === 404;
  return (
    <div className="card mx-auto my-12 max-w-md p-6 text-center" role="alert">
      <h2 className="text-lg font-semibold">{notFound ? 'Not found' : 'Something went wrong'}</h2>
      <p className="mt-2 text-sm muted">{error?.message ?? 'Unknown error'}</p>
      <div className="mt-4 flex justify-center gap-2">
        {onRetry && !notFound && <button className="btn-primary" onClick={onRetry}>Try again</button>}
        <Link className="btn-secondary" to="/">Go to dashboard</Link>
      </div>
    </div>
  );
}
