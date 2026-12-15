'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { UserProfile } from '@/types';
import { authFetch } from '@/utils/apiClient';

interface AuthResponse {
  user: UserProfile;
  token: string;
}

interface AuthState {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isSubmitting: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isSubmitting: false,
      error: null,

      clearError: () => set({ error: null }),

      login: async (email, password) => {
        set({ isSubmitting: true, error: null });
        try {
          const data = await authFetch<AuthResponse>('/api/auth/login', null, {
            method: 'POST',
            body: { email, password },
          });
          set({
            user: data.user,
            token: data.token,
            isAuthenticated: true,
            isSubmitting: false,
          });
          return true;
        } catch (error) {
          set({
            isSubmitting: false,
            error: error instanceof Error ? error.message : 'Login failed.',
          });
          return false;
        }
      },

      register: async (name, email, password) => {
        set({ isSubmitting: true, error: null });
        try {
          const data = await authFetch<AuthResponse>('/api/auth/register', null, {
            method: 'POST',
            body: { name, email, password },
          });
          set({
            user: data.user,
            token: data.token,
            isAuthenticated: true,
            isSubmitting: false,
          });
          return true;
        } catch (error) {
          set({
            isSubmitting: false,
            error:
              error instanceof Error ? error.message : 'Registration failed.',
          });
          return false;
        }
      },

      logout: () =>
        set({ user: null, token: null, isAuthenticated: false, error: null }),

      // Called once on app start: proves the saved token is still valid.
      refreshUser: async () => {
        const token = get().token;
        if (!token) return;
        try {
          const data = await authFetch<{ user: UserProfile }>(
            '/api/auth/me',
            token
          );
          set({ user: data.user, isAuthenticated: true });
        } catch {
          set({ user: null, token: null, isAuthenticated: false });
        }
      },
    }),
    {
      name: 'apiflow-auth',
      version: 2,
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
      // version 2 throws away the old mock user saved under version 1.
      migrate: () => ({ user: null, token: null, isAuthenticated: false }),
    }
  )
);