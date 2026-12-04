import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export const THEMES = ['light', 'sepia', 'dark'];
const CLASS = { sepia: 'theme-sepia', dark: 'dark' };

const ThemeContext = createContext(null);

// index.html has already put the saved theme's class on <html>, so read it back from there.
function currentTheme() {
  const { classList } = document.documentElement;
  return THEMES.find((t) => CLASS[t] && classList.contains(CLASS[t])) ?? 'light';
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(currentTheme);

  useEffect(() => {
    const { classList } = document.documentElement;
    for (const [name, className] of Object.entries(CLASS)) classList.toggle(className, theme === name);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const value = useMemo(() => ({ theme, setTheme }), [theme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
