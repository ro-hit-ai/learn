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

describe('the sidebar button in the header', () => {
  it('offers to hide a showing sidebar', () => {
    const onToggleSidebar = vi.fn();
    show({ sidebarShown: true, onToggleSidebar });
    const button = screen.getByRole('button', { name: 'Hide sidebar' });
    expect(button.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(button);
    expect(onToggleSidebar).toHaveBeenCalledOnce();
  });

  it('offers to show a hidden sidebar', () => {
    show({ sidebarShown: false });
    expect(screen.getByRole('button', { name: 'Show sidebar' }).getAttribute('aria-expanded')).toBe('false');
  });
});

describe('the track switch', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('is hidden while tracks are off (the default)', () => {
    show({ sidebarShown: true });
    expect(screen.queryByRole('group', { name: 'Track' })).toBeNull();
    expect(screen.queryByText('Senior Web')).toBeNull();
  });

  it('comes back with VITE_TRACKS_ENABLED=true', () => {
    vi.stubEnv('VITE_TRACKS_ENABLED', 'true');
    show({ sidebarShown: true });
    expect(screen.getByText('Senior Web')).toBeInTheDocument();
  });
});
