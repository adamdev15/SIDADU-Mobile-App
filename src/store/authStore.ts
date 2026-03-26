import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

type User = {
  id: number;
  name: string;
  email: string;
  role?: string | null;
  status?: string | number | null;
};

type AuthState = {
  token: string | null;
  user: User | null;
  hydrated: boolean;

  hydrate: () => Promise<void>;
  setSession: (token: string, user: User) => Promise<void>;
  clearSession: () => Promise<void>;
  setUser: (user: User) => void;
};

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  hydrated: false,

  hydrate: async () => {
    const [token, userJson] = await Promise.all([
      AsyncStorage.getItem(TOKEN_KEY),
      AsyncStorage.getItem(USER_KEY),
    ]);

    set({
      token: token || null,
      user: userJson ? (JSON.parse(userJson) as User) : null,
      hydrated: true,
    });
  },

  setSession: async (token, user) => {
    await Promise.all([
      AsyncStorage.setItem(TOKEN_KEY, token),
      AsyncStorage.setItem(USER_KEY, JSON.stringify(user)),
    ]);
    set({ token, user });
  },

  clearSession: async () => {
    await Promise.all([AsyncStorage.removeItem(TOKEN_KEY), AsyncStorage.removeItem(USER_KEY)]);
    set({ token: null, user: null });
  },

  setUser: (user) => {
    set({ user });
    void AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  },
}));

