import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, vi } from 'vitest';
import Sidebar from './Sidebar.jsx';
import { scrollToTrack } from '../lib/track.js';

const mod = (slug, title, track) => ({ module: { slug, title, track }, percent: 0, topics: [] });

vi.mock('../api/client.js', () => ({ endpoints: { review: () => Promise.resolve({ due: [] }) } }));
vi.mock('../context/AuthContext.jsx', () => ({ useAuth: () => ({ user: { name: 'Learner' }, logout: () => {} }) }));
vi.mock('../context/CurriculumContext.jsx', () => ({
  useCurriculum: () => ({
    modules: [mod('js', 'JavaScript'), mod('sr', 'Senior React', 'senior'), mod('ai-python', 'AI · Python', 'ai')],
  }),
}));

afterEach(() => vi.unstubAllEnvs());

it('shows only the AI Engineer course while tracks are off (the default)', () => {
  render(
    <MemoryRouter>
      <Sidebar />
    </MemoryRouter>,
  );
  expect(screen.getByRole('link', { name: /AI · Python/ })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /JavaScript/ })).toBeNull();
  expect(screen.queryByRole('link', { name: /Senior React/ })).toBeNull();
});

it('with tracks on, lists every track under its own heading, AI first, and can scroll to any of them', () => {
  vi.stubEnv('VITE_TRACKS_ENABLED', 'true');
  render(
    <MemoryRouter>
      <Sidebar />
    </MemoryRouter>,
  );
  expect(screen.getByRole('link', { name: /JavaScript/ })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Senior React/ })).toBeInTheDocument();

  const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
  expect(headings).toEqual(['AI Engineer', 'Web (MERN)', 'Senior Web']);

  const heading = screen.getByRole('heading', { name: 'Senior Web' });
  heading.scrollIntoView = vi.fn();
  scrollToTrack('senior');
  expect(heading.scrollIntoView).toHaveBeenCalled();
});
