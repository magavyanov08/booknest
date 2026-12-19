import { Link, useLocation } from 'react-router-dom';
import { Button } from '../../shared/ui/Button';
import { useAuth } from './useAuth';

export function UserMenu() {
  const { user, logout } = useAuth();
  const location = useLocation();
  if (!user) {
    return (
      <Link className="button button--ghost" to="/login" state={{ from: `${location.pathname}${location.search}` }}>
        Войти
      </Link>
    );
  }
  return (
    <p className="user-menu">
      <span className="user-menu__name">{user.name}</span>
      <Button variant="ghost" onClick={logout}>
        Выйти
      </Button>
    </p>
  );
}
