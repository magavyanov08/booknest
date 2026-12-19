import { useMemo, type ReactNode } from 'react';
import { useStoredState } from '../../shared/hooks/useStoredState';
import { AuthContext, type User } from './AuthContext';

const sanitizeUser = (value: unknown): User | null =>
  typeof value === 'object' && value !== null && 'name' in value && typeof value.name === 'string' && value.name.trim()
    ? { name: value.name.trim() }
    : null;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useStoredState<User | null>('booknest:user', sanitizeUser);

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
