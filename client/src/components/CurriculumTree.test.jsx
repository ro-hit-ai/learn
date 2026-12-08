import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import CurriculumTree from './CurriculumTree.jsx';

const mod = (slug, title, lessons) => ({
  module: { slug, title },
  percent: 50,
  topics: [{ slug: 'basics', title: `${title} basics`, lessons, assessment: { id: `${slug}-a`, unlocked: false } }],
});
const modules = [
  mod('js', 'JavaScript', [{ slug: 'closures', title: 'Closures', status: 'complete' }]),
  mod('react', 'React', [{ slug: 'use-state', title: 'useState', status: 'not_started' }]),
];

const setup = (pathname = '/') =>
  render(
    <MemoryRouter initialEntries={[pathname]}>
      <CurriculumTree modules={modules} pathname={pathname} />
    </MemoryRouter>,
  );
const toggle = (name) => screen.getByRole('button', { name: `${name} topics` });

it('starts closed, then opens module and topic to reach a lesson', async () => {
  const user = userEvent.setup();
  setup();
  expect(toggle('JavaScript')).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('link', { name: /Closures/ })).not.toBeInTheDocument();

  await user.click(toggle('JavaScript'));
  await user.click(screen.getByRole('button', { name: /JavaScript basics/ }));
  expect(screen.getByRole('link', { name: /Closures.*Complete/ })).toHaveAttribute('href', '/lessons/closures');
  expect(screen.getAllByText(/finish all lessons to unlock/)[0]).toHaveAttribute('aria-disabled', 'true');
});

it('opens the module and topic of the current lesson page', () => {
  setup('/lessons/use-state');
  expect(toggle('React')).toHaveAttribute('aria-expanded', 'true');
  expect(toggle('JavaScript')).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByRole('link', { name: /useState/ })).toHaveAttribute('aria-current', 'page');
});

it('works from the keyboard', async () => {
  const user = userEvent.setup();
  setup();
  toggle('JavaScript').focus();
  await user.keyboard('{Enter}');
  expect(toggle('JavaScript')).toHaveAttribute('aria-expanded', 'true');
  await user.keyboard('{ArrowDown}');
  expect(toggle('React')).toHaveFocus();
  await user.keyboard('{Home}');
  expect(toggle('JavaScript')).toHaveFocus();
});

it('labels only the lessons that can be reviewed later', () => {
  const marked = [mod('react', 'React', [
    { slug: 'use-state', title: 'useState', status: 'not_started' },
    { slug: 'redux', title: 'Redux', status: 'not_started', canReviewLater: true },
  ])];
  render(
    <MemoryRouter initialEntries={['/lessons/use-state']}>
      <CurriculumTree modules={marked} pathname="/lessons/use-state" />
    </MemoryRouter>,
  );
  expect(screen.getByRole('link', { name: /Redux.*Can review later/ })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /useState/ })).not.toHaveTextContent('Can review later');
});

it('shows your own mark instead of the course label', () => {
  const marked = [mod('react', 'React', [{ slug: 'redux', title: 'Redux', status: 'not_started', canReviewLater: true, reviewLater: true }])];
  render(
    <MemoryRouter initialEntries={['/lessons/redux']}>
      <CurriculumTree modules={marked} pathname="/lessons/redux" />
    </MemoryRouter>,
  );
  expect(screen.getByRole('link', { name: /Redux.*Review later/ })).not.toHaveTextContent('Can review later');
});
