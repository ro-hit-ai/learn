import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import Splitter from './Splitter.jsx';

it('resizes and resets from the keyboard', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<Splitter label="Resize panes" value={50} step={2} range={{ fallback: 45, min: 28, max: 72 }} fromPointer={() => 0} onChange={onChange} />);
  const bar = screen.getByRole('separator', { name: 'Resize panes' });
  expect(bar).toHaveAttribute('aria-valuenow', '50');
  bar.focus();
  await user.keyboard('{ArrowLeft}{ArrowRight}{Home}{End}{Enter}');
  expect(onChange.mock.calls.map(([v]) => v)).toEqual([48, 52, 28, 72, 45]);
});
