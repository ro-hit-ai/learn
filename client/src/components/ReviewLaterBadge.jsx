// For lessons the course marks as less important. A label only: progress and unlocking are unchanged.
export default function ReviewLaterBadge({ className = '' }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full border border-slate-300 px-2 py-0.5 text-xs font-medium muted dark:border-slate-600 ${className}`}>
      Can review later
    </span>
  );
}
