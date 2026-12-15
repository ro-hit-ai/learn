import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach } from 'vitest';
import Sidebar from './Sidebar.jsx';

const lesson = (slug, title, status = 'not_started') => ({ slug, title, status });
const modules = [{
  module: { slug: 'ai-python', title: 'AI · Python', track: 'ai' },
  percent: 0,
  topics: [{ slug: 'basics', title: 'Basics', lessons: [lesson('py-1', 'Variables', 'complete'), lesson('py-2', 'Loops'), lesson('py-3', 'Functions')] }],
}];

vi.mock('../context/AuthContext.jsx', () => ({ useAuth: () => ({ user: { name: 'learner' }, logout: () => {} }) }));
vi.mock('../context/CurriculumContext.jsx', () => ({ useCurriculum: () => ({ modules }) }));

const show = (props) => render(<MemoryRouter><Sidebar {...props} /></MemoryRouter>);

afterEach(() => localStorage.clear());

describe('the Continue button', () => {
  it('goes to the first unfinished lesson', () => {
    show();
    expect(screen.getByRole('link', { name: /Continue.*Loops/ })).toHaveAttribute('href', '/lessons/py-2');
  });

  it('goes back to the lesson opened last, from any module', () => {
    localStorage.setItem('mern-sprint:last-lesson', 'py-3');
    show();
    expect(screen.getByRole('link', { name: /Continue.*Functions/ })).toHaveAttribute('href', '/lessons/py-3');
  });
});

describe('the collapsed rail', () => {
  it('keeps every page link, with a tooltip, but hides the course tree', () => {
    show({ compact: true });
    const notes = screen.getByRole('link', { name: 'Notes' });
    expect(notes).toHaveAttribute('title', 'Notes');
    expect(screen.queryByText('Courses')).toBeNull();
    expect(screen.queryByRole('link', { name: /AI · Python/ })).toBeNull();
  });

  it('shows the course tree and no tooltips when wide', () => {
    show();
    expect(screen.getByText('Courses')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Notes' })).not.toHaveAttribute('title');
  });
});
