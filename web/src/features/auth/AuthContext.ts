import { createContext } from 'react';

export interface User {
  name: string;
}

export interface AuthValue {
  user: User | null;
  login: (name: string) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthValue | null>(null);
