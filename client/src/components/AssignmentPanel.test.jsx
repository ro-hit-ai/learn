import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import AssignmentPanel from './AssignmentPanel.jsx';

const runJs = vi.fn();
const runPython = vi.fn();
vi.mock('../lib/runJs.js', () => ({ runJs: (...a) => runJs(...a) }));
vi.mock('../lib/runPython.js', () => ({ runPython: (...a) => runPython(...a) }));
vi.mock('../context/ToastContext.jsx', () => ({ useToast: () => () => {} }));
vi.mock('../api/client.js', () => ({ endpoints: {} }));
// Monaco doesn't run in jsdom: show which file the editor was given instead.
vi.mock('./CodeEditor.jsx', () => ({ default: ({ activePath }) => <div data-testid="editor">{activePath}</div> }));

const assignment = {
  type: 'code',
  question: 'Write add(a, b).',
  starterCode: 'def add(a, b):\n    pass\n',
  tests: [{ name: 'adds', code: 'assert add(1, 2) == 3' }],
  hints: ['a', 'b', 'c'],
};
const output = { logs: [], error: null, results: [{ name: 'adds', passed: true }], passed: 1, total: 1 };

function renderPanel(language) {
  render(
    <AssignmentPanel slug="x" language={language} assignment={assignment} progress={{}} hintsShown={0}
      onShowHint={() => {}} onSubmitted={() => {}} />,
  );
}

describe('AssignmentPanel language', () => {
  beforeEach(() => {
    runJs.mockReset().mockResolvedValue(output);
    runPython.mockReset().mockResolvedValue(output);
  });

  it('runs Python assignment tests with the Python runner', async () => {
    renderPanel('python');
    expect(screen.getByTestId('editor')).toHaveTextContent('assignment.py');
    fireEvent.click(screen.getByRole('button', { name: /run tests/i }));
    expect(await screen.findByText(/1\/1 tests passed/)).toBeInTheDocument();
    expect(runPython).toHaveBeenCalledWith({ code: assignment.starterCode, tests: assignment.tests });
    expect(runJs).not.toHaveBeenCalled();
  });

  it('keeps JavaScript as the default', async () => {
    renderPanel(undefined);
    expect(screen.getByTestId('editor')).toHaveTextContent('assignment.js');
    fireEvent.click(screen.getByRole('button', { name: /run tests/i }));
    await screen.findByText(/1\/1 tests passed/);
    expect(runJs).toHaveBeenCalledTimes(1);
    expect(runPython).not.toHaveBeenCalled();
  });
});
