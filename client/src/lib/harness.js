// A tiny test harness for JS exercises. It runs inside a Web Worker (see runJs.js),
// but the logic is plain functions so we can unit test it.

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
  };
}

function makeConsole(logs) {
  const write = (level) => (...args) => logs.push({ level, text: args.map(format).join(' ') });
  return { log: write('log'), info: write('info'), warn: write('warn'), error: write('error') };
}

const silent = { log() {}, info() {}, warn() {}, error() {} };

// Runs the code once (to collect console output), then each test in a fresh scope.
export function runInHarness(code, tests = []) {
  const logs = [];
  let error = null;
  try {
    new Function('console', code)(makeConsole(logs));
  } catch (e) {
    error = `${e.name}: ${e.message}`;
  }

  const results = tests.map((t) => {
    try {
      // The test runs in its own block so its variables can't clash with yours.
      new Function('console', 'expect', `${code}\n;\n{\n${t.code}\n}`)(silent, expect);
      return { name: t.name, passed: true };
    } catch (e) {
      return { name: t.name, passed: false, message: e.message };
    }
  });

  return {
    logs,
    error,
    results,
    passed: results.filter((r) => r.passed).length,
    total: results.length,
  };
}
