// Content tool, not part of the app: builds full lessons (js-worker practice) and assessments in
// /content from a plain-text source file, and runs every sample, solution and starter first.
// Usage (from the project root): node scripts/content-tools/build2.mjs . <src.txt...>
// Every JavaScript sample is RUN in Node; "// -> x" comments (or a "// output:" block) must match.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const [project, ...sources] = process.argv.slice(2);
const content = path.join(project, 'content');
const { runInHarness } = await import(pathToFileURL(path.join(project, 'client/src/lib/harness.js')).href);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'senior-'));
const problems = [];
const stats = { lessons: 0, assessments: 0, samples: 0, outputs: 0, testSets: 0 };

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
const tests = (s) => list(s).map((l) => { const i = l.indexOf(' :: '); return { name: l.slice(0, i), code: l.slice(i + 4) }; });

function expectedFrom(code) {
  const block = code.match(/^\/\/ output:\n((?:\/\/   .*\n?)+)/m);
  if (block) return block[1].trimEnd().split('\n').map((l) => l.slice(5));
  return [...code.matchAll(/\/\/ -> (.*)$/gm)].map((m) => m[1].trim());
}

let n = 0;
function node(files, main) {
  const dir = path.join(tmp, `s${++n}`);
  fs.mkdirSync(dir);
  for (const [name, code] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), code);
  const r = spawnSync(process.execPath, [main], { cwd: dir, encoding: 'utf8', timeout: 15000 });
  return { ok: r.status === 0, out: r.stdout.replace(/\r/g, '').split('\n').filter((l, i, a) => i < a.length - 1 || l), err: r.stderr };
}

const isModule = (code) => /^\s*(import|export)\s/m.test(code) || /^(const|let)?[^\n]*\bawait\b/m.test(code.replace(/^\s+.*$/gm, ''));
const fileFor = (code) => (isModule(code) ? 'x.mjs' : 'x.cjs');

function checkOutput(label, result, expected) {
  stats.samples += 1;
  if (!result.ok) return problems.push(`${label}: failed to run\n${result.err.split('\n').slice(0, 6).join('\n')}`);
  if (!expected.length) return;
  stats.outputs += expected.length;
  if (JSON.stringify(result.out) !== JSON.stringify(expected)) {
    problems.push(`${label}: output differs\n expected ${JSON.stringify(expected)}\n got      ${JSON.stringify(result.out)}`);
  }
}
const runSample = (label, code) => checkOutput(label, node({ [fileFor(code)]: code }, fileFor(code)), expectedFrom(code));

process.on('unhandledRejection', () => {});
async function checkHarness(label, ref, starter, ts) {
  // Timing-based tests are run three times so a flaky one shows up here, not in front of the learner.
  const timed = ts.some((t) => t.code.includes('sleep('));
  let good;
  for (let i = 0; i < (timed ? 3 : 1); i++) {
    good = await runInHarness(ref, ts);
    if (good.error || good.passed !== good.total) break;
  }
  if (good.error || good.passed !== good.total) problems.push(`${label}: reference fails ${JSON.stringify(good.results.filter((r) => !r.passed))} ${good.error ?? ''}`);
  const bad = await runInHarness(starter, ts, { testTimeout: 400, settle: 100 });
  if (bad.passed === bad.total) problems.push(`${label}: starter already passes`);
  stats.testSets += 1;
}

async function writeLesson(id, blocks) {
  const [mod, topic, slug] = id.split('/');
  const get = (k) => blocks.find((b) => b.name === k);
  const body = (k) => get(k)?.body ?? '';
  const meta = JSON.parse(`{${body('meta')}}`);

  const interview = [];
  let q = null;
  for (const line of list(body('interview'))) {
    if (line.startsWith('Q:')) { q = { q: line.slice(2).trim(), a: '' }; interview.push(q); }
    else if (line.startsWith('A:')) q.a = line.slice(2).trim();
    else q.a += ' ' + line;
  }
  const rules = list(body('rules'));
  const gotchas = list(body('gotchas'));
  const oneliners = list(body('oneliners'));
  const predict = body('predict');
  const answer = body('answer');

  const md = [
    `# ${meta.title}`,
    '## 5-minute revision card',
    '**Key rules**', rules.map((r) => `- ${r}`).join('\n'),
    '**3 gotchas**', gotchas.map((r) => `- ${r}`).join('\n'),
    '**3 interview one-liners**', oneliners.map((r) => { const [a, b] = r.split(' :: '); return `- *${a}* ${b}`; }).join('\n'),
    '---',
    body('intro'),
    '## Mental model', body('model'),
    body('theory'),
    '## Common mistakes', list(body('mistakes')).map((m) => `- ${m}`).join('\n'),
    '## Interview questions', interview.map((x, i) => `**${i + 1}. ${x.q}**\n${x.a}`).join('\n\n'),
    ...(predict ? [
      '## Predict the output',
      'Write your answer down **before** scrolling to the end.',
      '```js\n' + predict + '\n```',
      '&nbsp;\n\n&nbsp;\n\n&nbsp;',
      '## Predict the output: answer',
      '```text\n' + answer + '\n```',
      body('why'),
    ] : []),
  ].join('\n\n') + '\n';

  const practice = { mode: get('practice').arg, prompt: body('practice') };
  if (practice.mode !== 'js-worker') throw new Error(`${slug}: this builder supports js-worker practice only`);
  practice.starterFiles = { 'index.js': body('file') + '\n' };
  practice.tests = tests(body('tests'));
  await checkHarness(`${slug} practice`, body('ref'), body('file'), practice.tests);

  if (get('assign')?.arg !== 'written') throw new Error(`${slug}: this builder supports written assignments only`);
  const assignment = { type: 'written', question: body('assign'), rubric: body('rubric'), hints: list(body('hints')), solutionMd: body('solution') };

  const ex = get('example');
  const [exTitle] = ex.arg.split(' | ');
  [...md.matchAll(/```(?:js|javascript)\n([\s\S]*?)```/g)].map((m) => m[1])
    .filter((c) => !predict || c.trimEnd() !== predict.trimEnd())
    .forEach((c, i) => runSample(`${slug} sample ${i + 1}`, c));
  runSample(`${slug} example`, ex.body);
  if (predict) {
    const f = isModule(predict) ? 'p.mjs' : 'p.cjs';
    checkOutput(`${slug} predict`, node({ [f]: predict }, f), answer.split('\n'));
    if (!answer || !body('why')) problems.push(`${slug}: predict needs an answer and a reason`);
  }

  for (const k of ['rules', 'intro', 'model', 'theory', 'mistakes', 'rubric', 'solution', 'explain']) if (!body(k)) problems.push(`${slug}: empty %%${k}`);
  if (!body('theory').includes('```text')) problems.push(`${slug}: needs an ASCII diagram`);
  if (gotchas.length !== 3 || oneliners.length !== 3) problems.push(`${slug}: card needs 3 gotchas and 3 one-liners`);
  if (interview.length < 5 || interview.some((x) => !x.a.trim())) problems.push(`${slug}: needs 5+ answered interview questions`);
  if (assignment.hints.length !== 3) problems.push(`${slug}: needs 3 hints`);
  if (meta.links.length < 2) problems.push(`${slug}: needs 2+ links`);
  if (meta.min < 90 || meta.min > 120) problems.push(`${slug}: minutes outside 90-120`);

  const json = {
    slug, order: meta.order, title: meta.title, estMinutes: meta.min, objectives: meta.objectives,
    examples: [{ title: exTitle, language: 'javascript', code: ex.body, explanation: body('explain') }],
    practice, assignment, tags: meta.tags,
    resources: meta.links.map(([title, url]) => ({ title, url })),
  };
  const dir = path.join(content, 'modules', mod, topic);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${slug}.json`), JSON.stringify(json, null, 2) + '\n');
  fs.writeFileSync(path.join(dir, `${slug}.md`), md);
  stats.lessons += 1;
}

// Assessments. head: slug | title | scope | ref | minutes | passMark
function writeAssessment(head, body) {
  const [slug, title, scope, ref, mins, pass] = head.split(' | ');
  let questions;
  try { questions = JSON.parse(body); } catch (e) { problems.push(`${slug}: bad JSON ${e.message}`); return; }
  if (new Set(questions.map((x) => x.type)).size !== 4) problems.push(`${slug}: needs all 4 question types`);
  if (questions.some((x) => !x.tag || !x.explanation)) problems.push(`${slug}: every question needs a tag and explanation`);
  questions.forEach((q, i) => {
    if (q.type === 'predict-output') checkOutput(`${slug} q${i + 1}`, node({ 'q.cjs': q.code }, 'q.cjs'), String(q.answer).split('\n'));
  });
  const clean = questions.map((q, i) => ({ id: `q${i + 1}`, ...q }));
  fs.writeFileSync(path.join(content, 'assessments', `${slug}.json`), JSON.stringify({ slug, title, scope, ref, passMark: Number(pass), timeLimitMin: Number(mins), questions: clean }, null, 2) + '\n');
  stats.assessments += 1;
}

for (const src of sources) {
  let id = null;
  let group = [];
  const flush = async () => { if (id) await writeLesson(id, group); id = null; group = []; };
  for (const b of parseBlocks(fs.readFileSync(src, 'utf8'))) {
    if (b.name === 'lesson') { await flush(); id = b.arg; }
    else if (b.name === 'assessment') { await flush(); writeAssessment(b.arg, b.body); }
    else group.push(b);
  }
  await flush();
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`built ${stats.lessons} lessons, ${stats.assessments} assessments; ran ${stats.samples} code samples (${stats.outputs} output lines checked), ${stats.testSets} test sets`);
if (problems.length) console.log('PROBLEMS:\n' + problems.join('\n'));
process.exit(problems.length ? 1 : 0);
