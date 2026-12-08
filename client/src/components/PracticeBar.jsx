import { useId } from 'react';
import MarkdownView from './MarkdownView.jsx';
import Icon from './Icon.jsx';
import { TASK_OPEN, useStoredNumber } from '../lib/storedNumber.js';

// One compact row above the editor: the practice task (folded to its first line) and,
// on the right, the code size buttons. Whether the task is unfolded is remembered.
export const firstLine = (markdown) =>
  markdown.split('\n').map((l) => l.replace(/[`*_#>]/g, '').trim()).find(Boolean) ?? '';

export default function PracticeBar({ prompt, children }) {
  const panel = useId();
  const [openValue, setOpenValue] = useStoredNumber(TASK_OPEN.key, TASK_OPEN);
  const open = openValue === 1;
  return (
    <div className="card shrink-0 text-sm">
      <div className="flex items-center gap-2 px-1.5 py-1">
        <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpenValue(open ? 0 : 1)}
          className="flex min-h-9 max-md:min-h-11 min-w-0 flex-1 items-center gap-2 rounded-control px-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800">
          <Icon name="chevronDown" className={`h-4 w-4 shrink-0 transition-transform motion-reduce:transition-none ${open ? '' : '-rotate-90'}`} />
          <span className="shrink-0 font-semibold">Task</span>
          {!open && <span className="truncate muted">{firstLine(prompt)}</span>}
        </button>
        {children}
      </div>
      <div id={panel} hidden={!open} className="max-h-48 overflow-y-auto border-t border-line px-4 py-2">
        <MarkdownView compact>{prompt}</MarkdownView>
      </div>
    </div>
  );
}
