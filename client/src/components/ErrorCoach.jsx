import { useId } from 'react';
import { explainError } from '../lib/errorCoach.js';
import Icon from './Icon.jsx';

// Under the Scratchpad output: what the error means and where to look. Never the fix.
export default function ErrorCoach({ message, onClose }) {
  const headingId = useId();
  const help = explainError(message);
  if (!help) return null;
  return (
    <section aria-labelledby={headingId} className="card mt-3 flex shrink-0 gap-3 border-amber-400 p-3 text-sm dark:border-amber-700">
      <Icon name="bulb" className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
      <div className="min-w-0 flex-1 space-y-1">
        <h2 id={headingId} className="font-semibold">Error coach: {help.title}</h2>
        <p>{help.meaning}</p>
        <p><span className="font-semibold">Hint:</span> {help.hint}</p>
      </div>
      <button type="button" className="btn-ghost self-start px-1.5" onClick={onClose} aria-label="Close error coach">
        <Icon name="x" />
      </button>
    </section>
  );
}
