import { useState, useEffect, useCallback, useMemo } from 'react';
import { ThemeContext } from './contexts';
import { readStorage, writeStorage, STORAGE_KEYS } from '../utils/storage';

export function ThemeProvider({ children }) {
  const [dark, setDark] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.THEME, 'light');
    return saved === 'dark';
  });

  useEffect(() => {
    writeStorage(STORAGE_KEYS.THEME, dark ? 'dark' : 'light');
    if (dark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [dark]);

  const toggleTheme = useCallback(() => {
    setDark((prev) => !prev);
  }, []);

  const setThemeMode = useCallback((mode) => {
    setDark(mode === 'dark');
  }, []);

  const value = useMemo(
    () => ({
      dark,
      theme: dark ? 'dark' : 'light',
      toggleTheme,
      setThemeMode,
    }),
    [dark, toggleTheme, setThemeMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
