// A tiny test harness for JS exercises. It runs inside a Web Worker (see runJs.js),
// but the logic is plain functions so we can unit test it.
//
// Exercise code and tests may be asynchronous: tests can use `await`, `sleep(ms)`,
// timers and promises. Each test gets a time limit, so a promise that never settles
// fails that test instead of hanging. (A synchronous infinite loop can only be
// stopped from outside: runJs.js kills the worker.)

export const TEST_TIMEOUT_MS = 1500; // one test, or the first run of your code
export const SETTLE_MS = 1000; // how long we wait for your timers to print after the first run

// Captured once, so exercise code that replaces the globals cannot break the runner.
const realSetTimeout = globalThis.setTimeout.bind(globalThis);
const realClearTimeout = globalThis.clearTimeout.bind(globalThis);
const realSetInterval = globalThis.setInterval.bind(globalThis);
const realClearInterval = globalThis.clearInterval.bind(globalThis);

export function format(value) {
  if (typeof value === 'string') return value;
  if (typeof value === 'function') return `[Function ${value.name || 'anonymous'}]`;
  if (value === undefined) return 'undefined';
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

const show = (v) => (typeof v === 'string' ? JSON.stringify(v) : format(v));

function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => deepEqual(a[k], b[k]));
}

export function expect(actual) {
  const fail = (msg) => {
    throw new Error(msg);
  };
  return {
    toBe: (exp) => Object.is(actual, exp) || fail(`Expected ${show(exp)} but got ${show(actual)}`),
    toEqual: (exp) => deepEqual(actual, exp) || fail(`Expected ${show(exp)} but got ${show(actual)}`),
    toBeTruthy: () => Boolean(actual) || fail(`Expected a truthy value but got ${show(actual)}`),
    toBeFalsy: () => !actual || fail(`Expected a falsy value but got ${show(actual)}`),
    toContain: (item) => actual?.includes?.(item) || fail(`Expected ${show(actual)} to contain ${show(item)}`),
    toThrow: () => {
      try {
        actual();
      } catch {
        return true;
      }
      return fail('Expected the function to throw');
    },
    // Use with await: await expect(promise).toReject('part of the message')
    toReject: async (part) => {
      try {
        await actual;
      } catch (e) {
        const message = String(e?.message ?? e);
        return part === undefined || message.includes(part) || fail(`Expected rejection containing ${show(part)} but got ${show(message)}`);
      }
      return fail('Expected the promise to reject, but it fulfilled');
    },
  };
}

function makeConsole(logs) {
  const write = (level) => (...args) => logs.push({ level, text: args.map(format).join(' ') });
  return { log: write('log'), info: write('info'), warn: write('warn'), error: write('error') };
}

const silent = { log() {}, info() {}, warn() {}, error() {} };

// Timers for one run: we can tell when they have all finished, and cancel leftovers
// so nothing from one test fires during the next.
function makeTimers() {
  const timeouts = new Set();
  const intervals = new Set();
  return {
    setTimeout(fn, ms, ...args) {
      const id = realSetTimeout(() => {
        timeouts.delete(id);
        if (typeof fn === 'function') fn(...args);
      }, ms);
      timeouts.add(id);
      return id;
    },
    clearTimeout(id) {
      timeouts.delete(id);
      realClearTimeout(id);
    },
    setInterval(fn, ms, ...args) {
      const id = realSetInterval(fn, ms, ...args);
      intervals.add(id);
      return id;
    },
    clearInterval(id) {
      intervals.delete(id);
      realClearInterval(id);
    },
    pending: () => timeouts.size + intervals.size,
    dispose() {
      timeouts.forEach(realClearTimeout);
      intervals.forEach(realClearInterval);
      timeouts.clear();
      intervals.clear();
    },
  };
}

const sleep = (ms) => new Promise((resolve) => realSetTimeout(resolve, ms));

// Runs `body` as the inside of an async function. The wrapper arrow keeps the injected names
// in an outer scope, so exercise code may declare its own variables with the same names.
function execute(body, console, timers) {
  const names = ['console', 'expect', 'sleep', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'];
  const run = new Function(...names, `return (async () => {\n${body}\n})();`);
  return run(console, expect, sleep, timers.setTimeout, timers.clearTimeout, timers.setInterval, timers.clearInterval);
}

function withTimeout(start, ms, message) {
  let id;
  const limit = new Promise((_, reject) => {
    id = realSetTimeout(() => reject(new Error(message)), ms);
  });
  let work;
  try {
    work = Promise.resolve(start());
  } catch (e) {
    work = Promise.reject(e); // for example a syntax error
  }
  return Promise.race([work, limit]).finally(() => realClearTimeout(id));
}

// Runs the code once (to collect console output), then each test in a fresh scope.
// options.onProgress is called after the first run and after every test, so the page
// can keep finished results even if a later test has to be killed.
export async function runInHarness(code, tests = [], options = {}) {
  const { testTimeout = TEST_TIMEOUT_MS, settle = SETTLE_MS, onProgress = () => {} } = options;
  const logs = [];
  let error = null;

  const timers = makeTimers();
  try {
    await withTimeout(() => execute(code, makeConsole(logs), timers), testTimeout,
      `Your code did not finish within ${testTimeout}ms. Is a promise never settling?`);
    // Give delayed output (setTimeout, promises) a chance to appear.
    const stopAt = Date.now() + settle;
    do await sleep(0);
    while (timers.pending() > 0 && Date.now() < stopAt);
  } catch (e) {
    error = `${e?.name ?? 'Error'}: ${e?.message ?? e}`;
  } finally {
    timers.dispose();
  }
  const firstRunLogs = [...logs];
  onProgress({ type: 'run', logs: firstRunLogs, error });

  const results = [];
  for (const t of tests) {
    const testTimers = makeTimers();
    let result;
    try {
      // The test runs in its own block so its variables can't clash with yours.
      await withTimeout(() => execute(`${code}\n;\n{\n${t.code}\n}`, silent, testTimers), testTimeout,
        `Timed out after ${testTimeout}ms. Does a promise never resolve?`);
      result = { name: t.name, passed: true };
    } catch (e) {
      result = { name: t.name, passed: false, message: e?.message ?? String(e) };
    } finally {
      testTimers.dispose();
    }
    results.push(result);
    onProgress({ type: 'test', result });
  }

  return {
    logs: firstRunLogs,
    error,
    results,
    passed: results.filter((r) => r.passed).length,
    total: results.length,
  };
}
