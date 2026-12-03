import { runJs, SILENCE_LIMIT_MS, TOTAL_LIMIT_MS } from './runJs.js';

// A stand-in worker: the test plays the messages. (A real infinite loop is checked in the browser.)
function fakeWorker() {
  const worker = { terminated: false, postMessage() {}, terminate() { this.terminated = true; } };
  return worker;
}
const tests = [{ name: 'a' }, { name: 'b' }, { name: 'c' }];

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('returns the worker output and shuts the worker down', async () => {
  const worker = fakeWorker();
  const run = runJs({ code: '', tests }, { makeWorker: () => worker });
  worker.onmessage({ data: { type: 'done', output: { passed: 3, total: 3 } } });
  await expect(run).resolves.toEqual({ passed: 3, total: 3 });
  expect(worker.terminated).toBe(true);
});

it('kills a silent worker (infinite loop) and keeps the finished results', async () => {
  const worker = fakeWorker();
  const run = runJs({ code: '', tests }, { makeWorker: () => worker });
  worker.onmessage({ data: { type: 'run', logs: [{ level: 'log', text: 'hi' }], error: null } });
  worker.onmessage({ data: { type: 'test', result: { name: 'a', passed: true } } });
  await vi.advanceTimersByTimeAsync(SILENCE_LIMIT_MS + 1);
  const out = await run;
  expect(worker.terminated).toBe(true);
  expect(out.error).toMatch(/infinite loop/);
  expect(out.logs[0].text).toBe('hi');
  expect(out.results.map((r) => r.passed)).toEqual([true, false, false]);
  expect(out).toMatchObject({ passed: 1, total: 3, timedOut: true });
});

it('does not kill a slow run that keeps reporting, until the total limit', async () => {
  const worker = fakeWorker();
  const run = runJs({ code: '', tests }, { makeWorker: () => worker });
  for (let t = 0; t < TOTAL_LIMIT_MS; t += 2000) {
    expect(worker.terminated).toBe(false);
    worker.onmessage({ data: { type: 'test', result: { name: 'x', passed: true } } });
    await vi.advanceTimersByTimeAsync(2000);
  }
  expect((await run).error).toMatch(/longer than/);
});
