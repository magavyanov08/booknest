import type { Theme } from '../types';
import { Badge } from './Badge';
import { ThemeToggle } from './ThemeToggle';

interface SiteHeaderProps {
  wishlistCount: number;
  theme: Theme;
  onToggleTheme: () => void;
}

export function SiteHeader({ wishlistCount, theme, onToggleTheme }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <p className="site-header__logo">
        <a href="./">BookNest</a> — книжный клуб университета
      </p>
      <nav className="site-nav" aria-label="Основная навигация">
        <ul className="site-nav__list">
          <li>
            <a href="./" aria-current="page">
              Каталог
            </a>
          </li>
          <li>
            <a href="#my-list">
              Мой список <Badge value={wishlistCount} label={`В списке: ${wishlistCount}`} />
            </a>
          </li>
        </ul>
      </nav>
      <ThemeToggle theme={theme} onToggle={onToggleTheme} />
    </header>
  );
}
