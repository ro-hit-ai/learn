// Content tool, not part of the app: builds the DSA problem pages in content/modules/senior-dsa
// from a plain-text source file, and checks every solution and starter before you seed.
// Usage (from the project root): node scripts/content-tools/build_dsa.mjs . <src.txt...>
// Blocks: %%problem topic | slug | order | Title | E|M|H
//   %%statement  %%ex (call :: expected, one per line)  %%norm (optional function applied to both sides)
//   %%helpers (optional, put before starter and solution)  %%file (starter)  %%ref (solution)
//   %%tests (name :: code)  %%hints (3)  %%idea  %%complexity  %%mistakes (2+ lines)
// Every solution is RUN against every example and test; every starter must fail.
// Optional extras, in any source file, fill the Examples and Resources tabs:
//   %%walk slug   first line "call :: expected" (run against the solution), then a hand trace
//   %%links key key [key]   2-3 keys from dsa-links.json, directly after that %%walk
// A page with no extras in this run keeps the examples and resources it already has.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [project, ...sources] = process.argv.slice(2);
const content = path.join(project, 'content');
const { runInHarness } = await import(pathToFileURL(path.join(project, 'client/src/lib/harness.js')).href);
const problems = [];
const library = JSON.parse(fs.readFileSync(new URL('./dsa-links.json', import.meta.url), 'utf8'));
const extras = new Map();
const levels = { E: ['Easy', 20, 'core'], M: ['Medium', 35, 'core'], H: ['Hard', 50, 'stretch'] };
let count = 0;
let walked = 0;
let testCount = 0;
let slowest = ['', 0];

function parseBlocks(text) {
  const blocks = [];
  let cur = null;
  for (const line of text.replace(/\r/g, '').split('\n')) {
    const m = line.match(/^%%(\w+)\s*(.*)$/);
    if (m) { cur = { name: m[1], arg: m[2].trim(), lines: [] }; blocks.push(cur); }
    else if (cur) cur.lines.push(line);
  }
  return blocks.map((b) => ({ name: b.name, arg: b.arg, body: b.lines.join('\n').replace(/^\n+|\s+$/g, '') }));
}
const list = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean);
const split = (l) => { const i = l.lastIndexOf(' :: '); return [l.slice(0, i), l.slice(i + 4)]; };

async function writeProblem(head, blocks) {
  const [topic, slug, order, title, level] = head.split(' | ');
  const body = (k) => blocks.find((b) => b.name === k)?.body ?? '';
  const [levelName, minutes, band] = levels[level];
  for (const k of ['statement', 'file', 'ref', 'tests', 'idea', 'complexity']) if (!body(k)) problems.push(`${slug}: empty %%${k}`);
  const hints = list(body('hints'));
  const mistakes = list(body('mistakes'));
  if (hints.length !== 3) problems.push(`${slug}: needs 3 hints`);
  if (mistakes.length < 2) problems.push(`${slug}: needs 2+ common mistakes`);

  const norm = body('norm');
  const examples = list(body('ex')).map(split);
  const tests = [
    ...examples.map(([call, expected], i) => ({
      name: `example ${i + 1}`,
      code: norm
        ? `const norm = ${norm}; expect(norm(${call})).toEqual(norm(${expected}));`
        : `expect(${call}).toEqual(${expected});`,
    })),
    ...list(body('tests')).map((l) => { const i = l.indexOf(' :: '); return { name: l.slice(0, i), code: l.slice(i + 4) }; }),
  ];
  if (tests.length < 3) problems.push(`${slug}: needs 3+ tests`);

  const helpers = body('helpers') ? body('helpers') + '\n\n' : '';
  const starter = helpers + body('file') + '\n';
  const solution = body('ref');
  const started = Date.now();
  const good = await runInHarness(helpers + solution, tests, { testTimeout: 900, settle: 50 });
  const took = Date.now() - started;
  if (took > slowest[1]) slowest = [slug, took];
  if (good.error || good.passed !== good.total) problems.push(`${slug}: solution fails ${JSON.stringify(good.results.filter((r) => !r.passed))} ${good.error ?? ''}`);
  const bad = await runInHarness(starter, tests, { testTimeout: 300, settle: 50 });
  if (bad.error) problems.push(`${slug}: starter does not run: ${bad.error}`);
  if (bad.passed === bad.total) problems.push(`${slug}: starter already passes`);
  testCount += tests.length;

  const file = path.join(content, 'modules', 'senior-dsa', topic, `${slug}.json`);
  const previous = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  let tabExamples = previous.examples ?? [];
  let resources = previous.resources ?? [];
  const extra = extras.get(slug);
  if (extra) {
    const [check, ...trace] = extra.walk.split('\n');
    const [call, expected] = split(check);
    const code = norm ? `const norm = ${norm}; expect(norm(${call})).toEqual(norm(${expected}));` : `expect(${call}).toEqual(${expected});`;
    const run = await runInHarness(helpers + solution, [{ name: 'walk', code }], { testTimeout: 900, settle: 50 });
    if (run.passed !== 1) problems.push(`${slug}: walk result is wrong: ${run.results[0]?.message ?? run.error}`);
    // Design problems are checked with a wrapper function; show only the result for those.
    const shownCall = call.startsWith('(() =>') ? [] : [`Input:  ${call}`];
    if (trace.length < 2) problems.push(`${slug}: walk needs a trace`);
    tabExamples = [{
      title: 'Worked example',
      language: 'text',
      code: [...shownCall, `Result: ${expected}`, '', ...trace].join('\n'),
      explanation: 'One input followed by hand. It gives away the main idea, so try the problem first if you want to solve it cold.',
    }];
    if (extra.links.length < 2 || extra.links.length > 3) problems.push(`${slug}: needs 2-3 links`);
    resources = extra.links.map((key) => {
      if (!library[key]) problems.push(`${slug}: unknown link ${key}`);
      return { title: library[key]?.[0], url: library[key]?.[1] };
    });
    if (new Set(resources.map((r) => r.url)).size !== resources.length) problems.push(slug + ': the same link twice');
    walked += 1;
  }

  const shown = examples.length
    ? ['## Examples', '```js\n' + examples.map(([c, e]) => `${c}\n// → ${e}`).join('\n') + '\n```']
    : [];
  const md = [
    `# ${title}`,
    `**Difficulty:** ${levelName}${band === 'stretch' ? ' · STRETCH' : ''} · about ${minutes} minutes`,
    body('statement'),
    ...shown,
    '## How to work on it',
    'Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.',
    '## Common mistakes',
    mistakes.map((m) => `- ${m}`).join('\n'),
  ].join('\n\n') + '\n';

  const json = {
    slug, order: Number(order), title, estMinutes: minutes,
    objectives: ['Solve it with passing tests', 'State time and space complexity'],
    examples: tabExamples,
    practice: {
      mode: 'js-worker',
      prompt: 'Implement the solution described on the Theory tab, then run the tests.',
      starterFiles: { 'index.js': starter },
      tests,
    },
    assignment: {
      type: 'written',
      question: 'Explain your approach in your own words and give its time and space complexity.',
      rubric: 'Names the key idea, why it is correct, and both complexities.',
      hints,
      solutionMd: `### Idea\n\n${body('idea')}\n\n### Solution\n\n\`\`\`js\n${solution}\n\`\`\`\n\n### Complexity\n\n${body('complexity')}`,
    },
    tags: ['senior', band, 'dsa', 'problem', levelName.toLowerCase(), topic],
    resources,
  };
  const dir = path.join(content, 'modules', 'senior-dsa', topic);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${slug}.json`), JSON.stringify(json, null, 2) + '\n');
  fs.writeFileSync(path.join(dir, `${slug}.md`), md);
  count += 1;
}

// Collect the extras first, so they can live in a different file from their problem.
for (const src of sources) {
  let slug = null;
  for (const b of parseBlocks(fs.readFileSync(src, 'utf8'))) {
    if (b.name === 'walk') {
      slug = b.arg;
      if (extras.has(slug)) problems.push(`${slug}: two walks`);
      extras.set(slug, { walk: b.body, links: [] });
    } else if (b.name === 'links' && slug) extras.get(slug).links = b.arg.split(/\s+/);
  }
}

// Slugs must be unique across all content.
const seen = new Map();
for (const src of sources) {
  let head = null;
  let group = [];
  const flush = async () => {
    if (!head) return;
    const slug = head.split(' | ')[1];
    if (seen.has(slug)) problems.push(`${slug}: slug used twice`);
    seen.set(slug, head);
    await writeProblem(head, group);
    head = null;
    group = [];
  };
  for (const b of parseBlocks(fs.readFileSync(src, 'utf8'))) {
    if (b.name === 'problem') { await flush(); head = b.arg; }
    else if (b.name !== 'walk' && b.name !== 'links') group.push(b);
  }
  await flush();
}
const all = new Map();
for (const file of fs.readdirSync(path.join(content, 'modules'), { recursive: true })) {
  if (!file.endsWith('.json') || file.endsWith('module.json')) continue;
  const slug = path.basename(file, '.json');
  if (all.has(slug)) problems.push(`${slug}: also exists at ${all.get(slug)}`);
  all.set(slug, file);
}
for (const slug of extras.keys()) if (!seen.has(slug)) problems.push(`${slug}: walk without a problem`);
console.log(`${walked} problems have a worked example and links`);
console.log(`built ${count} problems, ${testCount} tests; slowest solution run: ${slowest[0]} ${slowest[1]}ms`);
if (problems.length) console.log('PROBLEMS:\n' + problems.join('\n'));
process.exit(problems.length ? 1 : 0);
