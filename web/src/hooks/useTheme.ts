import { useEffect } from 'react';
import type { Theme } from '../types';
import { useStoredState } from './useStoredState';

const systemTheme = (): Theme => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

const sanitizeTheme = (value: unknown): Theme => (value === 'light' || value === 'dark' ? value : systemTheme());

export function useTheme() {
  const [theme, setTheme] = useStoredState<Theme>('booknest-theme', sanitizeTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggle = () => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  };

  return { theme, toggle };
}
