import { createContext } from 'react';

export type Role = 'member' | 'librarian';

export interface User {
  id: number;
  email: string;
  role: Role;
  full_name: string;
  ticket_number: number;
}

export interface RegisterInput {
  email: string;
  password: string;
  full_name: string;
}

export interface AuthValue {
  user: User | null;
  status: 'checking' | 'ready';
  login: (email: string, password: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => void;
}

export const AuthContext = createContext<AuthValue | null>(null);
