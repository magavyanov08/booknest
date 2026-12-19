import { useEffect, useMemo, type ReactNode } from 'react';
import { setAccessToken } from '../../shared/api/client';
import { useLocalStorage } from '../../shared/hooks/useLocalStorage';
import { AuthContext, type User } from './AuthContext';

const isUser = (value: unknown): value is User | null =>
  value === null ||
  (typeof value === 'object' && 'name' in value && typeof value.name === 'string' && value.name.trim().length > 0);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useLocalStorage<User | null>('booknest:user', null, isUser);

  useEffect(() => {
    setAccessToken(user ? `stub-${encodeURIComponent(user.name)}` : null);
  }, [user]);

  const value = useMemo(
    () => ({
      user,
      login: (name: string) => {
        setUser({ name: name.trim() });
      },
      logout: () => {
        setUser(null);
      },
    }),
    [user, setUser],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
