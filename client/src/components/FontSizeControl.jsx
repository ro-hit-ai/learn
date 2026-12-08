// "A- 17.5 A+" buttons. value/onChange/range come from useStoredNumber.
export default function FontSizeControl({ label, value, range, onChange }) {
  const button = 'flex h-7 w-7 max-md:h-11 max-md:w-11 items-center justify-center rounded-md text-ink-soft hover:bg-slate-100 hover:text-ink disabled:opacity-40 dark:hover:bg-slate-800';
  return (
    <div role="group" aria-label={`${label} size`} className="inline-flex shrink-0 items-center gap-0.5 text-xs">
      <button type="button" className={button} aria-label={`Smaller ${label.toLowerCase()}`} disabled={value <= range.min} onClick={() => onChange(value - 1)}>A−</button>
      <span className="min-w-8 text-center tabular-nums muted" aria-live="polite">{value}</span>
      <button type="button" className={button} aria-label={`Larger ${label.toLowerCase()}`} disabled={value >= range.max} onClick={() => onChange(value + 1)}>A+</button>
    </div>
  );
}
