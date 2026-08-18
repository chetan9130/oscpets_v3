import { create } from 'zustand';
import { storage } from '../utils/storage';
import { User } from '../types';

interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (token: string, user: User) => Promise<void>;
  clearAuth: () => Promise<void>;
  loadStoredAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  isAuthenticated: false,
  isLoading: true,

  setAuth: async (token, user) => {
    try {
      await storage.setItem('auth_token', token);
      await storage.setItem('auth_user', JSON.stringify(user));
      set({ token, user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      console.error('Error saving auth to storage:', error);
      set({ token, user, isAuthenticated: true, isLoading: false });
    }
  },

  clearAuth: async () => {
    try {
      await storage.deleteItem('auth_token');
      await storage.deleteItem('auth_user');
      set({ token: null, user: null, isAuthenticated: false, isLoading: false });
    } catch (error) {
      console.error('Error clearing auth from storage:', error);
      set({ token: null, user: null, isAuthenticated: false, isLoading: false });
    }
  },

  loadStoredAuth: async () => {
    set({ isLoading: true });
    try {
      const token = await storage.getItem('auth_token');
      const userStr = await storage.getItem('auth_user');
      if (token && userStr) {
        const user = JSON.parse(userStr) as User;
        set({ token, user, isAuthenticated: true, isLoading: false });
      } else {
        set({ token: null, user: null, isAuthenticated: false, isLoading: false });
      }
    } catch (error) {
      console.error('Error loading auth from storage:', error);
      set({ token: null, user: null, isAuthenticated: false, isLoading: false });
    }
  },
}));
