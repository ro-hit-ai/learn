import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from './ThemeContext.jsx';
import ThemeSwitch from '../components/ThemeSwitch.jsx';

afterEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
});

it('switches between light, sepia and dark and remembers the choice', async () => {
  const user = userEvent.setup();
  render(<ThemeProvider><ThemeSwitch /></ThemeProvider>);
  const button = (name) => screen.getByRole('button', { name });
  expect(button('Light theme')).toHaveAttribute('aria-pressed', 'true');

  await user.click(button('Sepia theme'));
  expect(document.documentElement.className).toBe('theme-sepia');
  expect(localStorage.getItem('theme')).toBe('sepia');

  await user.click(button('Dark theme'));
  expect(document.documentElement.className).toBe('dark');
  expect(button('Dark theme')).toHaveAttribute('aria-pressed', 'true');
});
