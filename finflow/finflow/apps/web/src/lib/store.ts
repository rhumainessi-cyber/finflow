import { create } from 'zustand';

interface User {
  id: string;
  email: string;
  nom: string;
}

interface AuthStore {
  user: User | null;
  token: string | null;
  setAuth: (token: string, user: User) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
}

const stored = localStorage.getItem('finflow_user');
const storedToken = localStorage.getItem('finflow_token');

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: stored ? JSON.parse(stored) : null,
  token: storedToken,
  setAuth: (token, user) => {
    localStorage.setItem('finflow_token', token);
    localStorage.setItem('finflow_user', JSON.stringify(user));
    set({ token, user });
  },
  logout: () => {
    localStorage.removeItem('finflow_token');
    localStorage.removeItem('finflow_user');
    set({ token: null, user: null });
  },
  isAuthenticated: () => !!get().token,
}));
