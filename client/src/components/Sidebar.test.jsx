import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import Sidebar from './Sidebar.jsx';
import { scrollToTrack } from '../lib/track.js';

const mod = (slug, title, track) => ({ module: { slug, title, track }, percent: 0, topics: [] });

vi.mock('../context/AuthContext.jsx', () => ({ useAuth: () => ({ user: { name: 'Learner' }, logout: () => {} }) }));
vi.mock('../context/CurriculumContext.jsx', () => ({
  useCurriculum: () => ({ modules: [mod('js', 'JavaScript'), mod('sr', 'Senior React', 'senior')] }),
}));

it('lists core and senior modules together, and can scroll to either', () => {
  render(
    <MemoryRouter>
      <Sidebar />
    </MemoryRouter>,
  );
  expect(screen.getByRole('link', { name: /JavaScript/ })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Senior React/ })).toBeInTheDocument();

  const heading = screen.getByRole('heading', { name: 'Senior Track' });
  heading.scrollIntoView = vi.fn();
  scrollToTrack('senior');
  expect(heading.scrollIntoView).toHaveBeenCalled();
});
