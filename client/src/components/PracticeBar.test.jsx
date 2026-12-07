import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PracticeBar, { firstLine } from './PracticeBar.jsx';

beforeEach(() => localStorage.clear());

it('shows the first line of the task folded, and remembers unfolding it', async () => {
  const user = userEvent.setup();
  const { unmount } = render(<PracticeBar prompt={'\nWrite `makeCounter(start)`.\n\nMore detail here.'}><span>size</span></PracticeBar>);
  const toggle = screen.getByRole('button', { name: /Task/ });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(toggle).toHaveTextContent('Write makeCounter(start).');
  expect(screen.getByText('size')).toBeInTheDocument();
  await user.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText('More detail here.')).toBeVisible();
  unmount();
  render(<PracticeBar prompt="x" />);
  expect(screen.getByRole('button', { name: /Task/ })).toHaveAttribute('aria-expanded', 'true');
});

it('strips markdown from the folded line', () => {
  expect(firstLine('## **Build** a `List`')).toBe('Build a List');
});
