// The worker reports after the first run and after every test. If it stays silent this
// long, it is stuck in synchronous code (an infinite loop) and gets killed.
export const SILENCE_LIMIT_MS = 3000;
// Upper bound for a whole run, however many tests there are.
export const TOTAL_LIMIT_MS = 30000;

const createWorker = () => new Worker(new URL('../workers/jsRunner.worker.js', import.meta.url), { type: 'module' });

// Starts a fresh worker for every run.
export function runJs({ code, tests = [] }, { makeWorker = createWorker } = {}) {
  return new Promise((resolve) => {
    const worker = makeWorker();
    const seen = { logs: [], error: null, results: [] };
    let silence;

    const finish = (output) => {
      clearTimeout(silence);
      clearTimeout(total);
      worker.terminate();
      resolve(output);
    };

    // Keep whatever finished; mark the rest as stopped.
    const stop = (reason) => {
      const results = [
        ...seen.results,
        ...tests.slice(seen.results.length).map((t) => ({ name: t.name, passed: false, message: 'Stopped: the run was killed' })),
      ];
      finish({
        logs: seen.logs,
        error: reason,
        results,
        passed: results.filter((r) => r.passed).length,
        total: tests.length,
        timedOut: true,
      });
    };

    const listen = () => {
      clearTimeout(silence);
      silence = setTimeout(
        () => stop(`Stopped after ${SILENCE_LIMIT_MS / 1000}s without progress. Do you have an infinite loop?`),
        SILENCE_LIMIT_MS,
      );
    };
    const total = setTimeout(() => stop(`Stopped: the run took longer than ${TOTAL_LIMIT_MS / 1000}s.`), TOTAL_LIMIT_MS);

    worker.onmessage = ({ data }) => {
      if (data.type === 'done') return finish(data.output);
      if (data.type === 'run') Object.assign(seen, { logs: data.logs, error: data.error });
      if (data.type === 'test') seen.results.push(data.result);
      listen();
    };
    worker.onerror = (e) => stop(e.message || 'Worker error');

    listen();
    worker.postMessage({ code, tests });
  });
}
