import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { vi } from 'vitest';
import { CurriculumProvider, STALE_MS, useCurriculum } from './CurriculumContext.jsx';
import { endpoints } from '../api/client.js';

vi.mock('../api/client.js', () => ({
  endpoints: {
    modules: vi.fn(async () => ({ modules: [{ slug: 'js' }] })),
    module: vi.fn(async () => ({ module: { slug: 'js', title: 'JavaScript' }, topics: [] })),
  },
}));

function Probe() {
  const navigate = useNavigate();
  const { modules, refresh } = useCurriculum();
  return (
    <>
      <p>{modules ? `${modules.length} loaded` : 'loading'}</p>
      <button onClick={() => navigate('/roadmap')}>go roadmap</button>
      <button onClick={() => navigate('/notes')}>go notes</button>
      <button onClick={refresh}>refresh</button>
    </>
  );
}

const setup = () =>
  render(
    <MemoryRouter>
      <CurriculumProvider><Probe /></CurriculumProvider>
    </MemoryRouter>,
  );

afterEach(() => vi.useRealTimers());

it('loads once, keeps the list across page changes, and reloads on request', async () => {
  const user = userEvent.setup();
  setup();
  expect(await screen.findByText('1 loaded')).toBeInTheDocument();
  await user.click(screen.getByText('go roadmap'));
  await user.click(screen.getByText('go notes'));
  expect(endpoints.modules).toHaveBeenCalledTimes(1);
  await user.click(screen.getByText('refresh'));
  expect(endpoints.modules).toHaveBeenCalledTimes(2);
});

it('reloads on a page change once the list is old', async () => {
  endpoints.modules.mockClear();
  const start = Date.now();
  const now = vi.spyOn(Date, 'now').mockReturnValue(start);
  setup();
  expect(await screen.findByText('1 loaded')).toBeInTheDocument();
  now.mockReturnValue(start + STALE_MS + 1);
  await act(async () => screen.getByText('go roadmap').click());
  expect(endpoints.modules).toHaveBeenCalledTimes(2);
  now.mockRestore();
});
