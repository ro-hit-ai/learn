import { expect as harnessExpect, runInHarness } from './harness.js';

describe('runInHarness (synchronous exercises, as before)', () => {
  const code = 'function add(a, b) { return a + b; }\nconsole.log("sum", add(1, 2));';

  it('captures console output', async () => {
    const out = await runInHarness(code);
    expect(out.logs).toEqual([{ level: 'log', text: 'sum 3' }]);
    expect(out.error).toBeNull();
  });

  it('reports passing and failing tests', async () => {
    const out = await runInHarness(code, [
      { name: 'adds', code: 'expect(add(2, 2)).toBe(4);' },
      { name: 'wrong', code: 'expect(add(2, 2)).toBe(5);' },
    ]);
    expect(out.passed).toBe(1);
    expect(out.total).toBe(2);
    expect(out.results[1].message).toBe('Expected 5 but got 4');
  });

  it('lets tests reuse variable names from the exercise code', async () => {
    const out = await runInHarness('const c = 1;', [{ name: 'shadow', code: 'const c = 2; expect(c).toBe(2);' }]);
    expect(out.passed).toBe(1);
  });

  it('lets exercise code declare names the runner also provides', async () => {
    const out = await runInHarness('const sleep = 1; const setTimeout = 2;', [{ name: 'own names', code: 'expect(sleep + setTimeout).toBe(3);' }]);
    expect(out.passed).toBe(1);
  });

  it('reports syntax and runtime errors', async () => {
    expect((await runInHarness('nope()')).error).toMatch(/ReferenceError/);
    const bad = await runInHarness('function (', [{ name: 'x', code: '' }]);
    expect(bad.error).toMatch(/SyntaxError/);
    expect(bad.passed).toBe(0);
  });
});

describe('runInHarness (asynchronous exercises)', () => {
  const debounce = `
function debounce(fn, wait, { leading = false, trailing = true } = {}) {
  let timer = null;
  let pending = null;
  return function (...args) {
    const first = timer === null;
    if (first && leading) fn.apply(this, args);
    else pending = { self: this, args };
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      if (trailing && pending) fn.apply(pending.self, pending.args);
      pending = null;
    }, wait);
  };
}`;
  const debounceTests = [
    { name: 'trailing: one call with the last arguments', code: 'const calls = []; const d = debounce((x) => calls.push(x), 30); d(1); d(2); d(3); expect(calls).toEqual([]); await sleep(80); expect(calls).toEqual([3]);' },
    { name: 'leading: fires immediately, once', code: 'const calls = []; const d = debounce((x) => calls.push(x), 30, { leading: true, trailing: false }); d(1); d(2); expect(calls).toEqual([1]); await sleep(80); d(3); expect(calls).toEqual([1, 3]);' },
    { name: 'leading and trailing', code: 'const calls = []; const d = debounce((x) => calls.push(x), 30, { leading: true }); d(1); d(2); d(3); expect(calls).toEqual([1]); await sleep(80); expect(calls).toEqual([1, 3]);' },
  ];

  it('tests debounce, leading and trailing, with real timers', async () => {
    const good = await runInHarness(debounce, debounceTests);
    expect(good.results.filter((r) => !r.passed)).toEqual([]);
    expect(good.passed).toBe(3);
  });

  it('fails a debounce that does not wait', async () => {
    const out = await runInHarness('const debounce = (fn) => (...a) => fn(...a);', debounceTests);
    expect(out.passed).toBe(0);
  });

  const all = `
function promiseAll(items) {
  return new Promise((resolve, reject) => {
    const list = [...items];
    const out = new Array(list.length);
    let left = list.length;
    if (left === 0) resolve(out);
    list.forEach((p, i) => Promise.resolve(p).then((v) => { out[i] = v; if (--left === 0) resolve(out); }, reject));
  });
}`;
  const allTests = [
    { name: 'keeps input order', code: 'const slow = new Promise((r) => setTimeout(r, 30, "slow")); expect(await promiseAll([slow, "fast"])).toEqual(["slow", "fast"]);' },
    { name: 'resolves for an empty list', code: 'expect(await promiseAll([])).toEqual([]);' },
    // The no-op catch matters: the broken version below never looks at this promise, and
    // Vitest fails the whole run if a rejection is left unhandled.
    { name: 'rejects on the first failure', code: 'const failing = Promise.reject(new Error("boom")); failing.catch(() => {}); await expect(promiseAll([new Promise(() => {}), failing])).toReject("boom");' },
  ];

  it('tests Promise.all', async () => {
    const good = await runInHarness(all, allTests);
    expect(good.passed).toBe(3);
    // A broken version passes only the trivial empty-list case.
    const bad = await runInHarness('const promiseAll = async (items) => items;', allTests, { testTimeout: 200 });
    expect(bad.results.map((r) => r.passed)).toEqual([false, true, false]);
  });

  const retry = `
async function retry(fn, { retries = 3, delay = 10 } = {}) {
  for (let attempt = 0; ; attempt++) {
    try { return await fn(attempt); }
    catch (e) {
      if (attempt >= retries) throw e;
      await new Promise((r) => setTimeout(r, delay * 2 ** attempt));
    }
  }
}`;
  const retryTests = [
    { name: 'succeeds after failures', code: 'let n = 0; expect(await retry(async () => { if (++n < 3) throw new Error("no"); return n; })).toBe(3);' },
    { name: 'backs off: 20ms then 40ms', code: 'const at = []; await expect(retry(async () => { at.push(Date.now()); throw new Error("x"); }, { retries: 2, delay: 20 })).toReject("x"); expect(at.length).toBe(3); expect(at[1] - at[0] >= 18).toBe(true); expect(at[2] - at[1] >= 38).toBe(true);' },
  ];

  it('tests retry with backoff', async () => {
    const good = await runInHarness(retry, retryTests);
    expect(good.results.filter((r) => !r.passed)).toEqual([]);
    const noBackoff = await runInHarness('const retry = async (fn) => fn();', retryTests);
    expect(noBackoff.passed).toBe(0);
  });

  it('fails a promise that never resolves, with a timeout message, and carries on', async () => {
    const started = Date.now();
    const out = await runInHarness('const never = () => new Promise(() => {});', [
      { name: 'hangs', code: 'await never();' },
      { name: 'still runs', code: 'expect(1).toBe(1);' },
    ], { testTimeout: 100 });
    expect(out.results[0]).toMatchObject({ passed: false });
    expect(out.results[0].message).toMatch(/Timed out after 100ms.*never resolve/);
    expect(out.results[1].passed).toBe(true);
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it('also times out when the code itself waits for ever', async () => {
    const out = await runInHarness('await new Promise(() => {});', [], { testTimeout: 100 });
    expect(out.error).toMatch(/did not finish within 100ms/);
  });

  it('shows output printed later by timers and promises', async () => {
    const out = await runInHarness('console.log("a"); setTimeout(() => console.log("c"), 20); Promise.resolve().then(() => console.log("b"));');
    expect(out.logs.map((l) => l.text)).toEqual(['a', 'b', 'c']);
  });

  it('cancels leftover timers so one test cannot affect the next', async () => {
    const out = await runInHarness('globalThis.__ticks = 0;', [
      { name: 'leaves an interval running', code: 'setInterval(() => { globalThis.__ticks++; }, 5);' },
      { name: 'it was cancelled', code: 'await sleep(40); expect(globalThis.__ticks).toBe(0);' },
    ]);
    expect(out.passed).toBe(2);
    delete globalThis.__ticks;
  });

  it('reports progress after the run and after every test', async () => {
    const steps = [];
    await runInHarness('1', [{ name: 'a', code: '' }, { name: 'b', code: '' }], { onProgress: (s) => steps.push(s.type) });
    expect(steps).toEqual(['run', 'test', 'test']);
  });
});

describe('harness expect', () => {
  it('toEqual compares deeply', () => {
    expect(() => harnessExpect({ a: [1, 2] }).toEqual({ a: [1, 2] })).not.toThrow();
    expect(() => harnessExpect({ a: [1] }).toEqual({ a: [1, 2] })).toThrow();
  });
  it('toThrow checks a function throws', () => {
    expect(() => harnessExpect(() => { throw new Error('x'); }).toThrow()).not.toThrow();
    expect(() => harnessExpect(() => 1).toThrow()).toThrow();
  });
  it('toReject fails when the promise fulfils', async () => {
    await expect(harnessExpect(Promise.resolve(1)).toReject()).rejects.toThrow(/fulfilled/);
  });
});
