import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LocalLab from './LocalLab.jsx';

vi.mock('../context/ToastContext.jsx', () => ({ useToast: () => () => {} }));

const practice = {
  prompt: 'Try these.',
  steps: [
    { text: 'List hidden files', command: 'ls -la', powershell: 'ls -Force', cmd: 'dir /a' },
    { text: 'Run it', command: 'node app.js' },
  ],
};

const renderLab = (p = practice) => render(<LocalLab practice={p} stepsDone={[]} onToggle={() => {}} />);

beforeEach(() => localStorage.clear());

describe('<LocalLab> shell choice', () => {
  it('shows bash first and switches, keeping commands that are the same everywhere', async () => {
    renderLab();
    expect(screen.getByText('ls -la')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'PowerShell' }));
    expect(screen.getByText('ls -Force')).toBeInTheDocument();
    expect(screen.queryByText('ls -la')).not.toBeInTheDocument();
    expect(screen.getByText('node app.js')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'CMD' }));
    expect(screen.getByText('dir /a')).toBeInTheDocument();
  });

  it('remembers the choice', async () => {
    const first = renderLab();
    await userEvent.click(screen.getByRole('button', { name: 'CMD' }));
    first.unmount();
    renderLab();
    expect(screen.getByText('dir /a')).toBeInTheDocument();
  });

  it('copies the command that is shown', async () => {
    const user = userEvent.setup();
    renderLab();
    await user.click(screen.getByRole('button', { name: 'PowerShell' }));
    await user.click(screen.getAllByRole('button', { name: 'Copy command' })[0]);
    expect(await navigator.clipboard.readText()).toBe('ls -Force');
  });

  it('has no switch when no step differs between shells', () => {
    renderLab({ prompt: 'p', steps: [{ text: 'Run', command: 'node app.js' }] });
    expect(screen.queryByRole('button', { name: 'PowerShell' })).not.toBeInTheDocument();
  });
});

describe('<LocalLab> Python steps', () => {
  const python = {
    prompt: 'Set up Python.',
    steps: [
      { text: 'Make a virtual environment', py: 'venv-create' },
      { text: 'Activate it', py: 'venv-activate' },
      { text: 'Install httpx', py: 'install', args: 'httpx' },
      { text: 'Set your key for this terminal only', py: 'env', args: 'OPENAI_API_KEY=your-key' },
    ],
  };

  it('shows each Python command for the chosen shell and package tool, and remembers the tool', async () => {
    const first = renderLab(python);
    expect(screen.getByText('python3 -m venv .venv 2>/dev/null || python -m venv .venv')).toBeInTheDocument();
    expect(screen.getByText('python -m pip install httpx')).toBeInTheDocument();
    expect(screen.getByText('export OPENAI_API_KEY=your-key')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'PowerShell' }));
    expect(screen.getByText('py -m venv .venv')).toBeInTheDocument();
    expect(screen.getByText('.venv\\Scripts\\Activate.ps1')).toBeInTheDocument();
    expect(screen.getByText('$env:OPENAI_API_KEY = "your-key"')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'uv' }));
    expect(screen.getByText('uv venv')).toBeInTheDocument();
    expect(screen.getByText('uv add httpx')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'CMD' }));
    expect(screen.getByText('.venv\\Scripts\\activate.bat')).toBeInTheDocument();
    expect(screen.getByText('set OPENAI_API_KEY=your-key')).toBeInTheDocument();

    first.unmount();
    renderLab(python);
    expect(screen.getByText('uv add httpx')).toBeInTheDocument();
  });

  it('shows no pip/uv switch for lessons without Python steps', () => {
    renderLab();
    expect(screen.queryByRole('group', { name: 'Python package tool' })).not.toBeInTheDocument();
  });
});
