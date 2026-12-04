import { useSyncExternalStore } from 'react';

// True while the screen matches the CSS media query. False where matchMedia is missing (tests).
export function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia?.(query);
      list?.addEventListener('change', onChange);
      return () => list?.removeEventListener('change', onChange);
    },
    () => window.matchMedia?.(query).matches ?? false,
  );
}

export const useWideScreen = () => useMediaQuery('(min-width: 1024px)');
