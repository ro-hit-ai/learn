import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AssistantDock from './AssistantDock.jsx';
import ErrorCoach from './ErrorCoach.jsx';
import { endpoints } from '../api/client.js';
import { react, takePending, wins, completion, newlyFinished } from '../lib/assistant.js';
import { explainError } from '../lib/errorCoach.js';

// three.js does not run in jsdom: replace the 3D part with a marker.
vi.mock('./Avatar3D.jsx', () => ({
  default: ({ clip }) => <div data-testid="avatar">{clip?.name ?? 'Idle'}</div>,
}));
vi.mock('../context/CurriculumContext.jsx', () => ({ useCurriculum: () => ({ modules: [] }) }));

function mockMedia(matching = []) {
  window.matchMedia = (query) => ({ matches: matching.includes(query), addEventListener() {}, removeEventListener() {} });
}

const renderDock = (onSearch = () => {}) => render(<MemoryRouter><AssistantDock onSearch={onSearch} /></MemoryRouter>);

beforeEach(() => {
  localStorage.clear();
  takePending();
  mockMedia();
});
afterEach(() => {
  delete window.matchMedia;
  vi.restoreAllMocks();
});

describe('<AssistantDock>', () => {
  it('does not load the robot on a phone or with reduced motion, but still announces reactions', () => {
    for (const q of ['(max-width: 767px)', '(prefers-reduced-motion: reduce)']) {
      mockMedia([q]);
      const { unmount } = renderDock();
      act(() => react('test'));
      expect(screen.getByRole('status')).toHaveTextContent('You passed the test.');
      expect(screen.queryByTestId('avatar')).not.toBeInTheDocument();
      unmount();
    }
  });

  it('plays the matching clip, and remembers when the robot is switched off', async () => {
    renderDock();
    await screen.findByTestId('avatar');
    act(() => react('error'));
    expect(screen.getByTestId('avatar')).toHaveTextContent('No');

    await userEvent.click(screen.getByRole('button', { name: 'Assistant' }));
    await userEvent.click(screen.getByRole('switch', { name: '3D robot' }));
    expect(screen.queryByTestId('avatar')).not.toBeInTheDocument();
    expect(localStorage.getItem('mern-sprint:study-buddy')).toBe('off');
  });

  it('shows a reaction sent just before it appeared (login)', async () => {
    react('login');
    renderDock();
    expect(screen.getByRole('status')).toHaveTextContent('Welcome back');
    expect(await screen.findByTestId('avatar')).toHaveTextContent('Wave');
  });

  it('answers "what is due today" in text', async () => {
    vi.spyOn(endpoints, 'plan').mockResolvedValue({ today: 3, days: [] });
    vi.spyOn(endpoints, 'review').mockResolvedValue({ due: [{}], upcoming: [] });
    renderDock();
    await userEvent.click(screen.getByRole('button', { name: 'Assistant' }));
    await userEvent.click(screen.getByRole('button', { name: /due today/i }));
    expect(screen.getByRole('status')).toHaveTextContent('Day 3: no lessons left for today; 1 review due.');
  });

  it('closes with Escape and opens the search', async () => {
    const onSearch = vi.fn();
    renderDock(onSearch);
    const toggle = screen.getByRole('button', { name: 'Assistant' });
    await userEvent.click(toggle);
    await userEvent.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    await userEvent.click(screen.getByRole('button', { name: 'Search lessons' }));
    expect(onSearch).toHaveBeenCalled();
  });
});

describe('reaction rules', () => {
  it('a bigger reaction is not replaced by a smaller one straight away', () => {
    expect(wins('lesson', { name: 'test', at: 1000 }, 2000)).toBe(false);
    expect(wins('lesson', { name: 'test', at: 1000 }, 9000)).toBe(true);
    expect(wins('module', { name: 'test', at: 1000 }, 2000)).toBe(true);
  });

  it('spots a newly finished lesson or module', () => {
    const mod = (a, b) => [{ module: { slug: 'm' }, topics: [{ lessons: [{ slug: 'a', status: a }, { slug: 'b', status: b }] }] }];
    const start = completion(mod('in_progress', 'not_started'));
    expect(newlyFinished(start, completion(mod('complete', 'not_started')))).toBe('lesson');
    expect(newlyFinished(start, completion(mod('complete', 'complete')))).toBe('module');
    expect(newlyFinished(start, start)).toBeNull();
  });
});

describe('error coach', () => {
  it.each([
    ['ReferenceError: total is not defined', 'Unknown name'],
    ["TypeError: Cannot read properties of undefined (reading 'name')", 'Reading from nothing'],
    ['TypeError: items.pluck is not a function', 'Called something that is not a function'],
    ["ReferenceError: Cannot access 'x' before initialization", 'Used before it was declared'],
    ['SyntaxError: Unexpected token )', 'JavaScript could not read the code'],
    ['Stopped after 3s without progress. Do you have an infinite loop?', 'Your code did not finish'],
    ['Error: something odd', 'Your code threw an error'],
  ])('explains %s', (message, title) => {
    expect(explainError(message).title).toBe(title);
  });

  it('shows meaning and hint, and nothing without an error', () => {
    const { rerender, container } = render(<ErrorCoach message="ReferenceError: total is not defined" onClose={() => {}} />);
    expect(screen.getByRole('region', { name: 'Error coach: Unknown name' })).toHaveTextContent('Hint:');
    rerender(<ErrorCoach message={null} onClose={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});
