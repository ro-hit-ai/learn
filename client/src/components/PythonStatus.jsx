import { DOWNLOAD_MB, PYODIDE_VERSION, PYTHON_VERSION } from '../lib/pyodide.js';
import { NEEDS_INTERNET } from '../lib/runPython.js';

// One line above a Python exercise: which Python runs, what it downloads, and what it's doing now.
// status: { state: 'idle' | 'loading' | 'packages' | 'running' | 'failed', names?, python? }
export default function PythonStatus({ status }) {
  const state = status?.state ?? 'idle';
  if (state === 'failed') {
    return (
      <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100">
        <strong>Needs internet.</strong> {NEEDS_INTERNET}
      </p>
    );
  }
  const now = {
    loading: `Loading Python (about ${DOWNLOAD_MB.core} MB the first time)...`,
    packages: `Downloading ${status?.names?.join(', ')} (numpy and pandas together are about ${DOWNLOAD_MB.numpyPandas} MB, once)...`,
    running: 'Running...',
  }[state];
  return (
    <p className="flex flex-wrap items-center gap-x-2 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-900 dark:bg-sky-950/40 dark:text-sky-100">
      <span>
        <strong>Python {status?.python ?? PYTHON_VERSION}</strong> in your browser (Pyodide {PYODIDE_VERSION}).
        First run downloads about {DOWNLOAD_MB.core} MB; numpy and pandas add about {DOWNLOAD_MB.numpyPandas} MB.
        Needs the internet the first time.
      </span>
      {now && <span role="status" className="font-semibold">{now}</span>}
    </p>
  );
}
