import { UserMenu } from '../features/auth/UserMenu';
import { ThemeToggle } from '../features/theme/ThemeToggle';
import { useWishlist } from '../features/wishlist/store';
import { Badge } from '../shared/ui/Badge';

export function SiteHeader() {
  const { items } = useWishlist();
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
              Мой список <Badge value={items.length} label={`В списке: ${items.length}`} />
            </a>
          </li>
        </ul>
      </nav>
      <UserMenu />
      <ThemeToggle />
    </header>
  );
}
