import Icon from './Icon.jsx';

const styles = {
  success: 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100',
  error: 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100',
  info: 'border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100',
};

export default function Toast({ message, type, onClose }) {
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`flex items-start gap-2 rounded-lg border p-3 text-sm shadow-lg ${styles[type]}`}>
      <p className="flex-1">{message}</p>
      <button onClick={onClose} className="opacity-60 hover:opacity-100" aria-label="Dismiss">
        <Icon name="x" />
      </button>
    </div>
  );
}
