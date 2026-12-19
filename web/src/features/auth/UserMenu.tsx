import { Button } from '../../shared/ui/Button';
import { useAuth } from './useAuth';

export function UserMenu() {
  const { user, login, logout } = useAuth();
  if (!user) {
    return (
      <Button
        variant="ghost"
        onClick={() => {
          login('Читатель');
        }}
      >
        Войти
      </Button>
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
