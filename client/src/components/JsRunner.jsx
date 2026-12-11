import { useState } from 'react';
import TestResults from './TestResults.jsx';

const levelColor = { error: 'text-red-500', warn: 'text-amber-500', info: 'text-sky-500', log: '' };

// Output panel for JS and Python exercises: console output and test results from the worker.
export default function JsRunner({ output, running, consoleOnly = false, runningText = 'Running...' }) {
  const [tab, setTab] = useState('console');
  if (!output && !running) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-900">
        <span className="font-medium">Console</span>
        <span className="muted">Press Run (Ctrl+Enter) to see output here.</span>
      </div>
    );
  }
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
      <div className="flex items-center gap-1 border-b border-slate-200 bg-slate-100 px-2 py-1 dark:border-slate-800 dark:bg-slate-900" role="tablist">
        {(consoleOnly ? ['console'] : ['console', 'tests']).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`min-h-6 rounded px-2 py-0.5 text-xs max-md:min-h-11 font-medium capitalize ${tab === t ? 'bg-white shadow-sm dark:bg-slate-800' : 'muted'}`}>
            {t === 'tests' && output ? `Tests ${output.passed}/${output.total}` : t}
          </button>
        ))}
        {running && <span className="ml-auto text-xs muted">{runningText}</span>}
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-3 font-mono text-sm">
        {!output ? (
          <p className="muted font-sans">{runningText}</p>
        ) : tab === 'console' ? (
          <>
            {output.logs.length === 0 && !output.error && <p className="muted">(no console output)</p>}
            {output.logs.map((l, i) => (
              <pre key={i} className={`whitespace-pre-wrap ${levelColor[l.level]}`}>{l.text}</pre>
            ))}
            {output.error && <pre className="whitespace-pre-wrap text-red-500">{output.error}</pre>}
          </>
        ) : (
          <div className="font-sans"><TestResults {...output} /></div>
        )}
      </div>
    </div>
  );
}
