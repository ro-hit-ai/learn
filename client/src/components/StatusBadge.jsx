const config = {
  not_started: ['Not started', 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'],
  in_progress: ['In progress', 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200'],
  complete: ['Complete', 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200'],
  locked: ['Locked', 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'],
  passed: ['Passed', 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200'],
  failed: ['Not passed yet', 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200'],
  available: ['Ready', 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200'],
};

export default function StatusBadge({ status }) {
  const [label, cls] = config[status] ?? config.not_started;
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{label}</span>;
}
