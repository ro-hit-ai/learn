import { useState } from 'react';
import { useToast } from '../context/ToastContext.jsx';
import { commandFor, loadPyTool, loadShell, PY_TOOLS, SHELLS, storePyTool, storeShell } from '../lib/shell.js';
import SegmentedControl from './SegmentedControl.jsx';
import MarkdownView from './MarkdownView.jsx';
import Icon from './Icon.jsx';

// Node, Python and database lessons run on your own machine. Tick each step when it works.
export default function LocalLab({ practice, stepsDone, onToggle }) {
  const toast = useToast();
  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast('Copied to clipboard', 'success');
    } catch {
      toast('Could not copy. Select the text and copy it by hand.', 'error');
    }
  };
  const doneCount = stepsDone.length;
  const total = practice.steps.length;
  const [shell, setShell] = useState(loadShell);
  const chooseShell = (next) => {
    storeShell(next);
    setShell(next);
  };
  const [pyTool, setPyTool] = useState(loadPyTool);
  const choosePyTool = (next) => {
    storePyTool(next);
    setPyTool(next);
  };
  const hasPython = practice.steps.some((s) => s.py);
  const hasVariants = hasPython || practice.steps.some((s) => s.powershell || s.cmd);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-auto">
      <div className="rounded-lg bg-sky-50 p-3 text-sm text-sky-900 dark:bg-sky-950/40 dark:text-sky-100">
        <strong>Local Lab.</strong> Do this in VS Code and your terminal, not in the browser.
        When you're done, paste your output in the <em>Assignment</em> tab.
      </div>
      <MarkdownView>{practice.prompt}</MarkdownView>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">{doneCount}/{total} steps done</p>
        <div className="flex flex-wrap items-center gap-2">
          {hasPython && <SegmentedControl label="Python package tool" options={PY_TOOLS} value={pyTool} onChange={choosePyTool} />}
          {hasVariants && <SegmentedControl label="Shell" options={SHELLS} value={shell} onChange={chooseShell} />}
        </div>
      </div>
      <ol className="space-y-2">
        {practice.steps.map((step, i) => {
          const done = stepsDone.includes(i);
          const command = commandFor(step, shell, pyTool);
          return (
            <li key={i} className={`rounded-lg border p-3 ${done ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30' : 'border-slate-200 dark:border-slate-800'}`}>
              <label className="flex cursor-pointer items-start gap-3 text-sm">
                <input type="checkbox" className="mt-1" checked={done} onChange={() => onToggle(i)} />
                <span className="flex-1"><span className="muted mr-1">{i + 1}.</span>{step.text}</span>
              </label>
              {command && (
                <div className="mt-2 flex items-center gap-2 rounded-md bg-slate-900 px-3 py-2 font-mono text-xs text-slate-100">
                  <code className="flex-1 overflow-x-auto whitespace-pre">{command}</code>
                  <button className="tap shrink-0 justify-center opacity-70 hover:opacity-100 max-md:min-w-11" onClick={() => copy(command)} aria-label="Copy command">
                    <Icon name="copy" />
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
