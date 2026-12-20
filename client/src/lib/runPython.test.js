import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LOAD_LIMIT_MS, NEEDS_INTERNET, PACKAGES_LIMIT_MS, runPython, SILENCE_LIMIT_MS, stopPython, TOTAL_LIMIT_MS } from './runPython.js';
import { PYODIDE_URL, PYODIDE_VERSION } from './pyodide.js';

// A stand-in worker: the test plays its messages. Real Python is checked in the browser,
// and the Python harness itself is checked with CPython.
function fakeWorker() {
  return {
    sent: [],
    terminated: false,
    postMessage(message) { this.sent.push(message); },
    terminate() { this.terminated = true; },
  };
}
const say = (worker, data) => worker.onmessage({ data });
const ready = (worker) => say(worker, { type: 'ready', pyodide: PYODIDE_VERSION, python: '3.14.2' });
const tests = [{ name: 'a', code: 'assert True' }, { name: 'b', code: 'assert True' }, { name: 'c', code: 'assert True' }];

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  stopPython();
  vi.useRealTimers();
});

it('loads the pinned Pyodide from the CDN once and reuses the worker for later runs', async () => {
  const worker = fakeWorker();
  const makeWorker = vi.fn(() => worker);
  const statuses = [];
  const first = runPython({ code: 'print(1)', tests }, { makeWorker, onStatus: (s) => statuses.push(s.state) });
  expect(worker.sent[0]).toEqual({ type: 'init', indexURL: PYODIDE_URL });
  expect(PYODIDE_URL).toBe(`https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`);
  ready(worker);
  await vi.advanceTimersByTimeAsync(0);
  say(worker, { type: 'done', output: { logs: [], error: null, results: [], passed: 3, total: 3 } });
  await expect(first).resolves.toMatchObject({ passed: 3, total: 3 });
  expect(statuses).toEqual(['loading', 'running', 'idle']);

  const second = runPython({ code: 'print(2)', tests: [] }, { makeWorker });
  await vi.advanceTimersByTimeAsync(0);
  say(worker, { type: 'done', output: { logs: [], error: null, results: [], passed: 0, total: 0 } });
  await second;
  expect(makeWorker).toHaveBeenCalledTimes(1);
  expect(worker.terminated).toBe(false);
  expect(worker.sent.filter((m) => m.type === 'run').map((m) => m.code)).toEqual(['print(1)', 'print(2)']);
});

it('says it needs the internet when Python cannot load, and tries again next time', async () => {
  const worker = fakeWorker();
  const run = runPython({ code: '', tests }, { makeWorker: () => worker });
  say(worker, { type: 'load-failed', message: 'Failed to fetch' });
  const out = await run;
  expect(out).toMatchObject({ error: NEEDS_INTERNET, loadFailed: true, passed: 0, total: 3 });
  expect(worker.terminated).toBe(true);

  const again = fakeWorker();
  runPython({ code: '', tests }, { makeWorker: () => again });
  expect(again.sent[0].type).toBe('init');
});

it('gives up loading after the load limit', async () => {
  const worker = fakeWorker();
  const run = runPython({ code: '', tests: [] }, { makeWorker: () => worker });
  await vi.advanceTimersByTimeAsync(LOAD_LIMIT_MS + 1);
  await expect(run).resolves.toMatchObject({ error: NEEDS_INTERNET, loadFailed: true });
});

it('kills a stuck worker (infinite loop), keeps the finished results and starts a fresh worker next time', async () => {
  const worker = fakeWorker();
  const makeWorker = vi.fn(() => worker);
  const run = runPython({ code: 'while True: pass', tests }, { makeWorker });
  ready(worker);
  await vi.advanceTimersByTimeAsync(0);
  say(worker, { type: 'run', logs: [{ level: 'log', text: 'hi' }], error: null });
  say(worker, { type: 'test', result: { name: 'a', passed: true } });
  await vi.advanceTimersByTimeAsync(SILENCE_LIMIT_MS + 1);
  const out = await run;
  expect(worker.terminated).toBe(true);
  expect(out.error).toMatch(/infinite loop/);
  expect(out.error).toMatch(/restarted/);
  expect(out.logs[0].text).toBe('hi');
  expect(out.results.map((r) => r.passed)).toEqual([true, false, false]);
  expect(out).toMatchObject({ passed: 1, total: 3, timedOut: true });

  const fresh = fakeWorker();
  makeWorker.mockReturnValue(fresh);
  runPython({ code: '', tests: [] }, { makeWorker });
  expect(makeWorker).toHaveBeenCalledTimes(2);
  expect(fresh.sent[0].type).toBe('init');
});

it('allows time to download numpy or pandas, then the normal limit applies again', async () => {
  const worker = fakeWorker();
  const statuses = [];
  const run = runPython({ code: 'import numpy', tests: [] }, { makeWorker: () => worker, onStatus: (s) => statuses.push(s) });
  ready(worker);
  await vi.advanceTimersByTimeAsync(0);
  say(worker, { type: 'packages', names: ['numpy'] });
  await vi.advanceTimersByTimeAsync(PACKAGES_LIMIT_MS - 1000);
  expect(worker.terminated).toBe(false);
  expect(statuses.some((s) => s.state === 'packages' && s.names[0] === 'numpy')).toBe(true);
  say(worker, { type: 'packages-done' });
  await vi.advanceTimersByTimeAsync(SILENCE_LIMIT_MS + 1);
  await expect(run).resolves.toMatchObject({ timedOut: true });
});

it('reports a failed package download next to the run output', async () => {
  const worker = fakeWorker();
  const run = runPython({ code: 'import pandas', tests: [] }, { makeWorker: () => worker });
  ready(worker);
  await vi.advanceTimersByTimeAsync(0);
  say(worker, { type: 'packages', names: ['pandas'] });
  say(worker, { type: 'packages-failed', message: 'offline' });
  say(worker, { type: 'packages-done' });
  say(worker, { type: 'done', output: { logs: [], error: "ModuleNotFoundError: No module named 'pandas'", results: [], passed: 0, total: 0 } });
  const out = await run;
  expect(out.error).toMatch(/need the internet/);
  expect(out.error).toMatch(/ModuleNotFoundError/);
});

it('stops a run that keeps reporting but goes on too long', async () => {
  const worker = fakeWorker();
  const run = runPython({ code: '', tests }, { makeWorker: () => worker });
  ready(worker);
  await vi.advanceTimersByTimeAsync(0);
  for (let t = 0; t < TOTAL_LIMIT_MS; t += 2000) {
    say(worker, { type: 'test', result: { name: 'x', passed: true } });
    await vi.advanceTimersByTimeAsync(2000);
  }
  await expect(run).resolves.toMatchObject({ timedOut: true });
  expect(worker.terminated).toBe(true);
});

it('makes a run wait for the one before it, so each gets its own results', async () => {
  const worker = fakeWorker();
  const makeWorker = () => worker;
  const runs = () => worker.sent.filter((m) => m.type === 'run').map((m) => m.code);
  const done = (passed) => say(worker, { type: 'done', output: { logs: [], error: null, results: [], passed, total: 3 } });
  const first = runPython({ code: 'one', tests }, { makeWorker });
  const second = runPython({ code: 'two', tests }, { makeWorker });
  const third = runPython({ code: 'three', tests }, { makeWorker });
  ready(worker);
  await vi.advanceTimersByTimeAsync(0);
  expect(runs()).toEqual(['one']);
  done(1);
  await expect(first).resolves.toMatchObject({ passed: 1 });
  await vi.advanceTimersByTimeAsync(0);
  expect(runs()).toEqual(['one', 'two']);
  done(2);
  await expect(second).resolves.toMatchObject({ passed: 2 });
  await vi.advanceTimersByTimeAsync(0);
  done(3);
  await expect(third).resolves.toMatchObject({ passed: 3 });
});

it('starts the waiting run with a fresh worker when the one before it was killed', async () => {
  const stuck = fakeWorker();
  const fresh = fakeWorker();
  const makeWorker = vi.fn().mockReturnValueOnce(stuck).mockReturnValueOnce(fresh);
  const first = runPython({ code: 'while True: pass', tests }, { makeWorker });
  const second = runPython({ code: 'ok', tests }, { makeWorker });
  ready(stuck);
  await vi.advanceTimersByTimeAsync(SILENCE_LIMIT_MS + 1);
  await expect(first).resolves.toMatchObject({ timedOut: true });
  await vi.advanceTimersByTimeAsync(0);
  ready(fresh);
  await vi.advanceTimersByTimeAsync(0);
  say(fresh, { type: 'done', output: { logs: [], error: null, results: [], passed: 3, total: 3 } });
  await expect(second).resolves.toMatchObject({ passed: 3 });
});
