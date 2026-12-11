import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import PythonStatus from './PythonStatus.jsx';
import { PYODIDE_VERSION } from '../lib/pyodide.js';

it('shows the pinned version and the download sizes before the first run', () => {
  render(<PythonStatus status={null} />);
  const text = document.body.textContent;
  expect(text).toContain(`Pyodide ${PYODIDE_VERSION}`);
  expect(text).toMatch(/about 6 MB/);
  expect(text).toMatch(/numpy and pandas add about 7.3 MB/);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('says what it is downloading', () => {
  render(<PythonStatus status={{ state: 'packages', names: ['numpy'] }} />);
  expect(screen.getByRole('status').textContent).toMatch(/Downloading numpy/);
});

it('shows a clear "needs internet" message when Python cannot load', () => {
  render(<PythonStatus status={{ state: 'failed' }} />);
  expect(screen.getByRole('alert').textContent).toMatch(/Needs internet/);
  expect(screen.getByRole('alert').textContent).toMatch(/cdn\.jsdelivr\.net/);
});
