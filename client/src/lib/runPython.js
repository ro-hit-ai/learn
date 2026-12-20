import { PYODIDE_URL } from './pyodide.js';

// Loading Python (about 6 MB the first time) may take a while on a slow connection.
export const LOAD_LIMIT_MS = 120000;
// Downloading numpy or pandas the first time they are imported.
export const PACKAGES_LIMIT_MS = 120000;
// The worker reports after the first run and after every test. If it stays silent this long,
// the code is stuck (an infinite loop, or a very slow loop) and the worker is killed.
export const SILENCE_LIMIT_MS = 5000;
// Upper bound for a whole run, however many tests there are (package downloads not included).
export const TOTAL_LIMIT_MS = 60000;

export const NEEDS_INTERNET =
  'Python could not load. It downloads from cdn.jsdelivr.net the first time, so this needs the internet. ' +
  'Check your connection and press Run again.';

const createWorker = () => new Worker(new URL('../workers/pyRunner.worker.js', import.meta.url), { type: 'module' });

// One Python worker shared by every run, started on the first run.
let shared = null;
// The run that is using the worker now, if any.
let active = null;

export function stopPython() {
  shared?.worker.terminate();
  shared = null;
  active = null;
}

function startWorker(makeWorker) {
  const worker = makeWorker();
  const ready = new Promise((resolve, reject) => {
    const limit = setTimeout(() => reject(new Error(NEEDS_INTERNET)), LOAD_LIMIT_MS);
    worker.onmessage = ({ data }) => {
      if (data.type === 'ready') {
        clearTimeout(limit);
        resolve({ pyodide: data.pyodide, python: data.python });
      }
      if (data.type === 'load-failed') {
        clearTimeout(limit);
        reject(new Error(NEEDS_INTERNET));
      }
    };
    worker.onerror = () => {
      clearTimeout(limit);
      reject(new Error(NEEDS_INTERNET));
    };
  });
  worker.postMessage({ type: 'init', indexURL: PYODIDE_URL });
  return { worker, ready };
}

const failAll = (tests, message) => tests.map((t) => ({ name: t.name, passed: false, message }));

// Runs Python code and its tests. Resolves with the same shape as runJs:
// { logs, error, results, passed, total } plus timedOut / loadFailed when something went wrong.
// onStatus is told: 'loading' (first time), 'packages' (with names), 'running', and the versions once ready.
// The worker does one run at a time: a run that starts during another one waits for it,
// otherwise they would receive each other's results.
export async function runPython(job, options) {
  while (active) await active;
  const run = runNow(job, options);
  const mine = run.catch(() => {});
  active = mine;
  try {
    return await run;
  } finally {
    if (active === mine) active = null;
  }
}

async function runNow({ code, tests = [] }, { makeWorker = createWorker, onStatus = () => {} } = {}) {
  if (!shared) {
    onStatus({ state: 'loading' });
    shared = startWorker(makeWorker);
  }
  const { worker, ready } = shared;
  let versions;
  try {
    versions = await ready;
  } catch (error) {
    stopPython(); // the next Run tries again from scratch
    onStatus({ state: 'failed' });
    return { logs: [], error: error.message, results: failAll(tests, 'Python did not load'), passed: 0, total: tests.length, loadFailed: true };
  }
  onStatus({ state: 'running', ...versions });

  return new Promise((resolve) => {
    const seen = { logs: [], error: null, results: [], packageError: null };
    let silence;
    let total;

    const finish = (output) => {
      clearTimeout(silence);
      clearTimeout(total);
      worker.onmessage = null;
      worker.onerror = null;
      onStatus({ state: 'idle', ...versions });
      resolve(output);
    };

    // Kill the stuck worker, keep whatever finished, and mark the rest as stopped.
    const stop = (reason) => {
      stopPython();
      const results = [...seen.results, ...failAll(tests.slice(seen.results.length), 'Stopped: the run was killed')];
      finish({ logs: seen.logs, error: reason, results, passed: results.filter((r) => r.passed).length, total: tests.length, timedOut: true });
    };

    const listen = (ms = SILENCE_LIMIT_MS) => {
      clearTimeout(silence);
      silence = setTimeout(
        () => stop(`Stopped after ${ms / 1000}s without progress, and Python was restarted. Do you have an infinite loop?`),
        ms,
      );
    };
    const startTotal = () => {
      clearTimeout(total);
      total = setTimeout(() => stop(`Stopped: the run took longer than ${TOTAL_LIMIT_MS / 1000}s, and Python was restarted.`), TOTAL_LIMIT_MS);
    };

    worker.onmessage = ({ data }) => {
      if (data.type === 'packages') {
        onStatus({ state: 'packages', names: data.names, ...versions });
        clearTimeout(total);
        return listen(PACKAGES_LIMIT_MS);
      }
      if (data.type === 'packages-failed') {
        seen.packageError = `Could not download a package. Packages such as numpy and pandas need the internet the first time. (${data.message})`;
        return undefined;
      }
      if (data.type === 'packages-done') {
        onStatus({ state: 'running', ...versions });
        startTotal();
        return listen();
      }
      if (data.type === 'done') {
        const output = data.output;
        if (seen.packageError) output.error = output.error ? `${seen.packageError}\n${output.error}` : seen.packageError;
        return finish(output);
      }
      if (data.type === 'run') {
        Object.assign(seen, { logs: data.logs, error: data.error });
        onStatus({ state: 'running', ...versions });
        startTotal();
      }
      if (data.type === 'test') seen.results.push(data.result);
      listen();
    };
    worker.onerror = (e) => stop(e.message || 'Python worker error');

    startTotal();
    listen();
    worker.postMessage({ type: 'run', code, tests });
  });
}
