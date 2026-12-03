// Capstone, milestone 2: tests.  Run from your project folder: node acceptance/m2.check.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const MINIMUM = 10;
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
if (!pkg.scripts?.test) fail('package.json has no "test" script');

const run = spawnSync('npm', ['test'], { encoding: 'utf8', shell: true });
const out = `${run.stdout}\n${run.stderr}`.replace(/\u001b\[[0-9;]*m/g, '');
if (run.status !== 0) fail(`npm test failed:\n${out.slice(-1500)}`);

// Understands node:test ("# pass 12" / "ℹ pass 12"), Jest and Vitest summaries.
const counts = [...out.matchAll(/^(?:#|ℹ) pass (\d+)/gm), ...out.matchAll(/Tests:?\s+(\d+) passed/g)].map((m) => Number(m[1]));
const passed = counts.reduce((a, b) => a + b, 0);
if (passed < MINIMUM) fail(`only ${passed} passing tests found, need at least ${MINIMUM}`);
console.log(`OK: ${passed} tests pass`);

function fail(message) {
  console.error(`NOT YET: ${message}`);
  process.exit(1);
}
