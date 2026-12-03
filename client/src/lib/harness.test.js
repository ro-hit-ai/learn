import { expect as harnessExpect, runInHarness } from './harness.js';

describe('runInHarness', () => {
  const code = 'function add(a, b) { return a + b; }\nconsole.log("sum", add(1, 2));';

  it('captures console output', () => {
    const out = runInHarness(code);
    expect(out.logs).toEqual([{ level: 'log', text: 'sum 3' }]);
    expect(out.error).toBeNull();
  });

  it('reports passing and failing tests', () => {
    const out = runInHarness(code, [
      { name: 'adds', code: 'expect(add(2, 2)).toBe(4);' },
      { name: 'wrong', code: 'expect(add(2, 2)).toBe(5);' },
    ]);
    expect(out.passed).toBe(1);
    expect(out.total).toBe(2);
    expect(out.results[1].message).toBe('Expected 5 but got 4');
  });

  it('lets tests reuse variable names from the exercise code', () => {
    const out = runInHarness('const c = 1;', [{ name: 'shadow', code: 'const c = 2; expect(c).toBe(2);' }]);
    expect(out.passed).toBe(1);
  });

  it('reports syntax and runtime errors', () => {
    expect(runInHarness('nope()').error).toMatch(/ReferenceError/);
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
});
