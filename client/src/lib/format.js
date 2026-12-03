export function formatAnswer(question, value) {
  if (value === null || value === undefined || value === '') return '(no answer)';
  if (question.type === 'mcq') return question.options?.[Number(value)] ?? String(value);
  if (question.type === 'multi') return [].concat(value).map((i) => question.options?.[i] ?? i).join(', ');
  if (Array.isArray(value)) return value.join(' / ');
  return String(value);
}

export function formatDateTime(d) {
  return new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatDate(d) {
  return new Date(d).toLocaleDateString(undefined, { dateStyle: 'medium' });
}
