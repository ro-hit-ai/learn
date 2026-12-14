import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TrackProvider, useTrack } from './TrackContext.jsx';

const mod = (slug, track, lessons) => ({ module: { slug, track }, topics: [{ slug: 't', lessons: lessons.map((s) => ({ slug: s })) }] });
const modules = [
  mod('tools', 'core', ['terminal-basics', 'css-grid']),
  mod('ai-python', 'ai', ['py-functions']),
];
vi.mock('./CurriculumContext.jsx', () => ({ useCurriculum: () => ({ modules }) }));
// The AI plan borrows terminal-basics from the Web course; css-grid is Web only.
const plan = vi.fn();
vi.mock('../api/client.js', () => ({ endpoints: { plan: (...a) => plan(...a) } }));

function ShowTrack() {
  return <p data-testid="track">{useTrack().track}</p>;
}
const open = (path) => render(
  <MemoryRouter initialEntries={[path]}><TrackProvider><ShowTrack /></TrackProvider></MemoryRouter>,
);

beforeEach(() => {
  localStorage.clear();
  plan.mockReset().mockImplementation(async (track) => ({
    days: track === 'ai' ? [{ lessons: [{ slug: 'terminal-basics' }, { slug: 'py-functions' }] }] : [],
  }));
});
afterEach(() => vi.unstubAllEnvs());

describe('tracks off (the default)', () => {
  it('stays on AI on any lesson, even a Web-only one, and never loads a plan', async () => {
    open('/lessons/css-grid');
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.getByTestId('track')).toHaveTextContent('ai');
    expect(plan).not.toHaveBeenCalled();
  });
});

describe('tracks on', () => {
  beforeEach(() => vi.stubEnv('VITE_TRACKS_ENABLED', 'true'));

  it("keeps the AI track on a lesson the AI plan borrows", async () => {
    open('/lessons/terminal-basics');
    await waitFor(() => expect(plan).toHaveBeenCalledWith('ai'));
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.getByTestId('track')).toHaveTextContent('ai');
  });

  it('switches to Web on a Web lesson the AI plan does not use', async () => {
    open('/lessons/css-grid');
    await waitFor(() => expect(screen.getByTestId('track')).toHaveTextContent('core'));
  });
});
