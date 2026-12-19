import { useEffect, useMemo, type ReactNode } from 'react';
import { useStoredState } from '../../shared/hooks/useStoredState';
import { ThemeContext, type Theme } from './ThemeContext';

const systemTheme = (): Theme => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

const sanitizeTheme = (value: unknown): Theme => (value === 'light' || value === 'dark' ? value : systemTheme());

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useStoredState<Theme>('booknest-theme', sanitizeTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      toggle: () => {
        setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
      },
    }),
    [theme, setTheme],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}
