import { NavLink } from 'react-router-dom';
import { UserMenu } from '../features/auth/UserMenu';
import { useAuth } from '../features/auth/useAuth';
import { ThemeToggle } from '../features/theme/ThemeToggle';
import { useWishlist } from '../features/wishlist/store';
import { Badge } from '../shared/ui/Badge';

export function SiteHeader() {
  const { items } = useWishlist();
  const { user } = useAuth();
  return (
    <header className="site-header">
      <p className="site-header__logo">
        <NavLink to="/books">BookNest</NavLink> — книжный клуб университета
      </p>
      <nav className="site-nav" aria-label="Основная навигация">
        <ul className="site-nav__list">
          <li>
            <NavLink to="/books" end>
              Каталог
            </NavLink>
          </li>
          <li>
            <NavLink to="/new-arrivals">Новинки</NavLink>
          </li>
          {user?.role === 'librarian' ? (
            <li>
              <NavLink to="/books/new">Добавить книгу</NavLink>
            </li>
          ) : null}
          {user ? (
            <li>
              <NavLink to="/loans">{user.role === 'librarian' ? 'Выдачи' : 'Мои выдачи'}</NavLink>
            </li>
          ) : null}
          <li>
            <NavLink to="/wishlist">
              Мои книги <Badge value={items.length} label={`В списке: ${items.length}`} />
            </NavLink>
          </li>
        </ul>
      </nav>
      <UserMenu />
      <ThemeToggle />
    </header>
  );
}
