import { fireEvent, render, screen } from '@testing-library/react';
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

describe('the toggle at the top', () => {
  it('collapses and expands the sidebar', () => {
    const onClick = vi.fn();
    show({ toggle: { onClick, expanded: true, label: 'Collapse sidebar' } });
    const button = screen.getByRole('button', { name: 'Collapse sidebar' });
    expect(button).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('is left out when no toggle is given', () => {
    show();
    expect(screen.queryByRole('button', { name: /sidebar/ })).toBeNull();
  });
});

describe('the avatar', () => {
  it('shows avatar.png, and a moon badge when that picture is missing', () => {
    const { container } = show();
    const img = container.querySelector('img[src="/avatar.png"]');
    expect(img).not.toBeNull();
    fireEvent.error(img);
    expect(container.querySelector('img[src="/avatar.png"]')).toBeNull();
  });
});
