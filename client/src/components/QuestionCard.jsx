import MarkdownView from './MarkdownView.jsx';

// Renders one assessment question and its answer input.
// value/onChange hold the answer: mcq -> index, multi -> [indexes], text types -> string.
export default function QuestionCard({ question, value, onChange, number, disabled = false }) {
  const name = `q-${question.id ?? question.key}`;
  return (
    <fieldset className="space-y-4" disabled={disabled}>
      <legend className="sr-only">Question {number}</legend>
      <div className="flex gap-2">
        {number && <span className="font-semibold text-indigo-600 dark:text-indigo-400">{number}.</span>}
        <MarkdownView className="flex-1">{question.prompt}</MarkdownView>
      </div>
      {question.code && <MarkdownView>{'```jsx\n' + question.code + '\n```'}</MarkdownView>}

      {question.type === 'mcq' && (
        <div className="space-y-2">
          {question.options.map((opt, i) => (
            <label key={i} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm ${
              value === i ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40' : 'border-slate-200 dark:border-slate-700'}`}>
              <input type="radio" name={name} checked={value === i} onChange={() => onChange(i)} />
              <span className="font-mono">{opt}</span>
            </label>
          ))}
        </div>
      )}

      {question.type === 'multi' && (
        <div className="space-y-2">
          <p className="text-xs muted">Select all that apply.</p>
          {question.options.map((opt, i) => {
            const selected = Array.isArray(value) && value.includes(i);
            return (
              <label key={i} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm ${
                selected ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40' : 'border-slate-200 dark:border-slate-700'}`}>
                <input type="checkbox" checked={selected}
                  onChange={() => onChange(selected ? value.filter((x) => x !== i) : [...(value ?? []), i].sort())} />
                <span className="font-mono">{opt}</span>
              </label>
            );
          })}
        </div>
      )}

      {question.type === 'predict-output' && (
        <label className="block">
          <span className="label">What is the output?</span>
          <textarea className="input font-mono" rows={3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
        </label>
      )}

      {question.type === 'short' && (
        <label className="block">
          <span className="label">Your answer</span>
          <input className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
        </label>
      )}
    </fieldset>
  );
}
