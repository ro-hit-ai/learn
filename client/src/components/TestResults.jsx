import Icon from './Icon.jsx';

export default function TestResults({ results = [], passed, total }) {
  if (!total) return <p className="text-sm muted">This exercise has no automatic tests.</p>;
  const allPassed = passed === total;
  return (
    <div>
      <p className={`mb-2 text-sm font-semibold ${allPassed ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'}`}>
        {passed}/{total} tests passed{allPassed ? '. Nice work!' : ''}
      </p>
      <ul className="space-y-1">
        {results.map((r) => (
          <li key={r.name} className="flex items-start gap-2 text-sm">
            <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-white ${r.passed ? 'bg-emerald-500' : 'bg-red-500'}`}>
              <Icon name={r.passed ? 'check' : 'x'} className="h-3 w-3" />
            </span>
            <span>
              {r.name}
              {!r.passed && r.message && <span className="block font-mono text-xs text-red-600 dark:text-red-400">{r.message}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
