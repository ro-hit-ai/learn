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
