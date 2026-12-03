import { runInHarness } from '../lib/harness.js';

// Runs untrusted exercise code off the main thread, so an infinite loop
// cannot freeze the page (runJs.js kills the worker when it goes silent).

// A rejected promise nobody handles in your code must not crash the run.
self.onunhandledrejection = (event) => event.preventDefault();

self.onmessage = async (event) => {
  const { code, tests } = event.data;
  const output = await runInHarness(code, tests, { onProgress: (step) => self.postMessage(step) });
  self.postMessage({ type: 'done', output });
};
