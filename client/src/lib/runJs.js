const TIMEOUT_MS = 3000;

// Starts a fresh worker for every run and kills it if it takes too long.
export function runJs({ code, tests = [] }) {
  return new Promise((resolve) => {
    const worker = new Worker(new URL('../workers/jsRunner.worker.js', import.meta.url), { type: 'module' });
    const timer = setTimeout(() => {
      worker.terminate();
      resolve({
        logs: [],
        error: `Stopped after ${TIMEOUT_MS / 1000}s. Do you have an infinite loop?`,
        results: tests.map((t) => ({ name: t.name, passed: false, message: 'Timed out' })),
        passed: 0,
        total: tests.length,
        timedOut: true,
      });
    }, TIMEOUT_MS);
    worker.onmessage = (e) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(e.data);
    };
    worker.onerror = (e) => {
      clearTimeout(timer);
      worker.terminate();
      resolve({ logs: [], error: e.message || 'Worker error', results: [], passed: 0, total: tests.length });
    };
    worker.postMessage({ code, tests });
  });
}
