import { useState } from 'react';
import { endpoints } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { runJs } from '../lib/runJs.js';
import { runPython } from '../lib/runPython.js';
import CodeEditor from './CodeEditor.jsx';
import MarkdownView from './MarkdownView.jsx';
import TestResults from './TestResults.jsx';
import Icon from './Icon.jsx';

// language: 'python' for lessons whose practice is Python; their assignment tests are plain asserts.
export default function AssignmentPanel({ slug, language = 'javascript', assignment, progress, lastSubmission, hintsShown, onShowHint, onSubmitted }) {
  const toast = useToast();
  const [code, setCode] = useState(lastSubmission?.code ?? assignment.starterCode ?? '');
  const [answerText, setAnswerText] = useState(
    assignment.type === 'written' ? lastSubmission?.answerText ?? '' : '',
  );
  const [choice, setChoice] = useState(
    assignment.type === 'mcq' && lastSubmission?.answerText ? Number(lastSubmission.answerText) : null,
  );
  const [testOutput, setTestOutput] = useState(lastSubmission?.testResults ?? null);
  const [busy, setBusy] = useState(false);
  const submitted = progress.assignmentSubmitted;
  const hasTests = assignment.type === 'code' && assignment.tests?.length > 0;
  const file = language === 'python' ? 'assignment.py' : 'assignment.js';

  async function runTests() {
    const run = language === 'python' ? runPython : runJs;
    const out = await run({ code, tests: assignment.tests });
    setTestOutput(out);
    return out;
  }

  async function submit() {
    setBusy(true);
    try {
      let body;
      if (assignment.type === 'code') {
        const out = hasTests ? await runTests() : null;
        body = { code, ...(out && { testResults: { passed: out.passed, total: out.total, results: out.results } }) };
      } else if (assignment.type === 'mcq') {
        body = { answerText: choice === null ? '' : String(choice) };
      } else {
        body = { answerText };
      }
      const res = await endpoints.submitAssignment(slug, body);
      onSubmitted(res);
      toast(res.submission.passed === false ? 'Submitted. Check the solution below.' : 'Assignment submitted!', 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  const hints = assignment.hints ?? [];
  const mcqResult = submitted && assignment.type === 'mcq' && lastSubmission
    ? Number(lastSubmission.answerText) === Number(assignment.answer) : null;

  return (
    <div className="space-y-5">
      <MarkdownView>{assignment.question}</MarkdownView>

      {assignment.type === 'code' && (
        <div className="space-y-3">
          <div className="h-64">
            <CodeEditor files={{ [file]: code }} activePath={file}
              onChange={(_, v) => setCode(v)} onRun={hasTests ? runTests : undefined} />
          </div>
          {hasTests && (
            <button className="btn-secondary" onClick={runTests} disabled={busy}><Icon name="play" /> Run tests</button>
          )}
          {testOutput && <div className="card p-3"><TestResults {...testOutput} /></div>}
        </div>
      )}

      {assignment.type === 'mcq' && (
        <div className="space-y-2" role="radiogroup">
          {assignment.options.map((opt, i) => {
            const isAnswer = submitted && Number(assignment.answer) === i;
            return (
              <label key={i} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm ${
                isAnswer ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                  : choice === i ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40' : 'border-slate-200 dark:border-slate-700'}`}>
                <input type="radio" name="assignment" checked={choice === i} onChange={() => setChoice(i)} />
                <span className="font-mono">{opt}</span>
                {isAnswer && <span className="ml-auto text-xs font-semibold text-emerald-700 dark:text-emerald-300">Correct answer</span>}
              </label>
            );
          })}
          {mcqResult !== null && (
            <p className={`text-sm font-medium ${mcqResult ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'}`}>
              {mcqResult ? 'You got it right.' : 'Not quite. Read the solution below.'}
            </p>
          )}
        </div>
      )}

      {assignment.type === 'written' && (
        <label className="block">
          <span className="label">Your answer</span>
          <textarea className="input font-mono" rows={10} value={answerText} onChange={(e) => setAnswerText(e.target.value)}
            placeholder="Paste your output and write your explanation here..." />
        </label>
      )}

      {assignment.rubric && (
        <div className="rounded-lg bg-slate-100 p-3 text-sm dark:bg-slate-800">
          <strong>What a good answer has:</strong> {assignment.rubric}
        </div>
      )}

      {hints.length > 0 && (
        <div className="space-y-2">
          {hints.slice(0, hintsShown).map((h, i) => (
            <div key={i} className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm dark:border-amber-900 dark:bg-amber-950/30">
              <Icon name="bulb" className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span><strong>Hint {i + 1}:</strong> {h}</span>
            </div>
          ))}
          {hintsShown < hints.length && (
            <button className="btn-ghost" onClick={onShowHint}>
              <Icon name="bulb" /> Show a hint ({hints.length - hintsShown} left)
            </button>
          )}
        </div>
      )}

      <div className="flex items-center gap-3">
        <button className="btn-primary" onClick={submit} disabled={busy}>
          {busy ? 'Submitting...' : submitted ? 'Submit again' : 'Submit assignment'}
        </button>
        {submitted && <span className="text-sm text-emerald-700 dark:text-emerald-300"><Icon name="check" className="inline h-4 w-4" /> Submitted</span>}
      </div>

      {submitted && assignment.solutionMd && (
        <div className="rounded-lg border border-emerald-300 p-4 dark:border-emerald-900">
          <h3 className="mb-2 font-semibold">Model solution</h3>
          <MarkdownView>{assignment.solutionMd}</MarkdownView>
        </div>
      )}
    </div>
  );
}
