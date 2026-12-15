import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AppHeader from './AppHeader.jsx';

vi.mock('./SessionTimer.jsx', () => ({ default: () => null }));
vi.mock('./StreakBadge.jsx', () => ({ default: () => null }));
vi.mock('./ThemeSwitch.jsx', () => ({ default: () => null }));

const show = (props) => render(
  <MemoryRouter><AppHeader track="core" onTrackChange={() => {}} {...props} /></MemoryRouter>,
);

describe('the track switch', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('is hidden while tracks are off (the default)', () => {
    show();
    expect(screen.queryByRole('group', { name: 'Track' })).toBeNull();
    expect(screen.queryByText('Senior Web')).toBeNull();
  });

  it('comes back with VITE_TRACKS_ENABLED=true', () => {
    vi.stubEnv('VITE_TRACKS_ENABLED', 'true');
    show();
    expect(screen.getByText('Senior Web')).toBeInTheDocument();
  });
});
