import type { Theme } from '../types';

interface ThemeToggleProps {
  theme: Theme;
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  return (
    <button type="button" className="theme-toggle" aria-pressed={theme === 'dark'} onClick={onToggle}>
      Тёмная тема
    </button>
  );
}
