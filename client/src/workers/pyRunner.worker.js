import HARNESS from '../lib/pyHarness.py?raw';

// Runs Python exercises with Pyodide, off the main thread. The worker stays alive between runs,
// because loading Python takes a few seconds. If code gets stuck, runPython.js kills this worker
// and the next run starts a fresh one (from the browser cache, so it's quicker the second time).

let pyodide = null;
let harness = null;

async function init(indexURL) {
  try {
    const { loadPyodide } = await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`);
    pyodide = await loadPyodide({ indexURL, stdout: () => {}, stderr: () => {} });
    pyodide.runPython(HARNESS);
    const get = (name) => pyodide.globals.get(name);
    harness = { runCode: get('run_code'), runTest: get('run_test'), missingImports: get('missing_imports') };
    const python = pyodide.runPython("import sys; sys.version.split()[0]");
    self.postMessage({ type: 'ready', pyodide: pyodide.version, python });
  } catch (error) {
    self.postMessage({ type: 'load-failed', message: String(error?.message ?? error) });
  }
}

async function run({ code, tests }) {
  // Download packages such as numpy or pandas the first time an exercise imports them.
  const all = [code, ...tests.map((t) => t.code)].join('\n');
  const missing = JSON.parse(harness.missingImports(all));
  if (missing.length) {
    self.postMessage({ type: 'packages', names: missing });
    try {
      await pyodide.loadPackagesFromImports(missing.map((n) => `import ${n}`).join('\n'));
    } catch (error) {
      self.postMessage({ type: 'packages-failed', message: String(error?.message ?? error) });
    }
    // From here on, the normal "no progress" limit applies again.
    self.postMessage({ type: 'packages-done' });
  }

  const first = JSON.parse(harness.runCode(code));
  self.postMessage({ type: 'run', logs: first.logs, error: first.error });

  const results = [];
  for (const t of tests) {
    const result = JSON.parse(harness.runTest(code, t.code, t.name));
    results.push(result);
    self.postMessage({ type: 'test', result });
  }
  self.postMessage({
    type: 'done',
    output: { logs: first.logs, error: first.error, results, passed: results.filter((r) => r.passed).length, total: results.length },
  });
}

self.onmessage = ({ data }) => {
  if (data.type === 'init') init(data.indexURL);
  if (data.type === 'run') run(data);
};
