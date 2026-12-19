import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
const review = vi.fn(() => Promise.resolve({ due: [] }));
vi.mock('../api/client.js', () => ({ endpoints: { review: () => review() } }));
vi.mock('../context/CurriculumContext.jsx', () => ({ useCurriculum: () => ({ modules }) }));

const show = (props) => render(<MemoryRouter><Sidebar {...props} /></MemoryRouter>);

afterEach(() => { localStorage.clear(); sessionStorage.clear(); review.mockImplementation(() => Promise.resolve({ due: [] })); });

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
  it('shows a moon badge while there is no picture', () => {
    const { container } = show();
    expect(container.querySelector('img[src="/avatar.jpg"]')).toBeNull();
    expect(container.querySelector('nav span[aria-hidden="true"] svg')).not.toBeNull();
  });
});

describe('the review badge', () => {
  it('shows how many cards are due', async () => {
    review.mockImplementation(() => Promise.resolve({ due: [{}, {}, {}] }));
    show();
    await waitFor(() => expect(screen.getByText('3')).toBeInTheDocument());
    expect(screen.getByRole('link', { name: /Review queue/ })).toHaveTextContent('Review queue3 due');
  });

  it('becomes a dot with a tooltip in the rail', async () => {
    review.mockImplementation(() => Promise.resolve({ due: [{}] }));
    show({ compact: true });
    await waitFor(() => expect(screen.getByRole('link', { name: /Review queue/ })).toHaveAttribute('title', 'Review queue (1 due)'));
  });

  it('is absent when nothing is due', async () => {
    show();
    await waitFor(() => expect(review).toHaveBeenCalled());
    expect(screen.queryByText(/due/)).toBeNull();
  });
});

describe('the progress ring', () => {
  it('says how much of the course is done', () => {
    show();
    expect(screen.getByRole('link', { name: /33% of the course done/ })).toBeInTheDocument();
  });
});

describe('recent lessons', () => {
  it('lists the lessons opened last, newest first', () => {
    localStorage.setItem('mern-sprint:recent-lessons', JSON.stringify(['py-3', 'py-1', 'gone']));
    show();
    const links = screen.getAllByRole('link').filter((a) => a.closest('section[aria-labelledby="recent-heading"]'));
    expect(links.map((a) => a.textContent)).toEqual(['Functions', 'Variables']);
  });

  it('is hidden when you have not opened any lesson', () => {
    show();
    expect(screen.queryByText('Recent')).toBeNull();
  });
});

describe('the course filter', () => {
  it('keeps only matching lessons and opens their dropdowns', () => {
    show();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Filter courses' }), { target: { value: 'loop' } });
    expect(screen.getByRole('link', { name: /^Loops/ })).toBeVisible();
    expect(screen.queryByRole('link', { name: /^Functions/ })).toBeNull();
  });

  it('says so when nothing matches, and Escape clears it', () => {
    show();
    const box = screen.getByRole('searchbox', { name: 'Filter courses' });
    fireEvent.change(box, { target: { value: 'zzz' } });
    expect(screen.getByText('Nothing matches "zzz".')).toBeInTheDocument();
    fireEvent.keyDown(box, { key: 'Escape' });
    expect(box).toHaveValue('');
  });
});
