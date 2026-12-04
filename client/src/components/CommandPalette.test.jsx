import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import CommandPalette from './CommandPalette.jsx';
import { PAGES } from '../lib/search.js';

const setup = () => {
  const onChoose = vi.fn();
  const onClose = vi.fn();
  render(<CommandPalette items={PAGES} onChoose={onChoose} onClose={onClose} />);
  return { onChoose, onClose, user: userEvent.setup(), box: screen.getByRole('combobox') };
};
const selected = () => screen.getByRole('option', { selected: true }).textContent;

it('chooses a result with the arrow keys and Enter', async () => {
  const { user, box, onChoose } = setup();
  expect(box).toHaveFocus();
  expect(selected()).toMatch(/^Dashboard/);
  await user.keyboard('{ArrowUp}');
  expect(selected()).toMatch(/^Scratchpad/); // wraps
  await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
  expect(onChoose).toHaveBeenCalledWith(expect.objectContaining({ to: '/roadmap' }));
});

it('filters as you type, keeps focus on Tab and closes on Escape', async () => {
  const { user, box, onClose } = setup();
  await user.keyboard('review');
  expect(screen.getAllByRole('option')).toHaveLength(1);
  await user.tab();
  expect(box).toHaveFocus();
  await user.keyboard('zzz');
  expect(screen.getByRole('status')).toHaveTextContent('Nothing matches.');
  await user.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalled();
});
