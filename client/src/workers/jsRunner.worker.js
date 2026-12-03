import { runInHarness } from '../lib/harness.js';

// Runs untrusted exercise code off the main thread, so an infinite loop
// cannot freeze the page (runJs.js kills the worker after a timeout).
self.onmessage = (event) => {
  const { code, tests } = event.data;
  self.postMessage(runInHarness(code, tests));
};
