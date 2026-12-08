// "Can review later": the course marks the lesson as less important.
// "Review later" (mine): you marked it to come back to. Both are labels only.
export default function ReviewLaterBadge({ mine = false, className = '' }) {
  const look = mine
    ? 'border-indigo-600 text-indigo-700 dark:border-indigo-300 dark:text-indigo-300'
    : 'border-slate-300 muted dark:border-slate-600';
  return (
    <span className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${look} ${className}`}>
      {mine ? 'Review later' : 'Can review later'}
    </span>
  );
}
