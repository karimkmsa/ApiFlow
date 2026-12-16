'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { UserProfile } from '@/types';
import { authFetch, errorMessage } from '@/utils/apiClient';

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
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => {
      // Login and register differ only in the endpoint and the failure wording.
      async function startSession(
        path: string,
        credentials: Record<string, string>,
        failureMessage: string
      ): Promise<boolean> {
        set({ isSubmitting: true, error: null });
        try {
          const data = await authFetch<AuthResponse>(path, null, {
            method: 'POST',
            body: credentials,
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
            error: errorMessage(error, failureMessage),
          });
          return false;
        }
      }

      return {
        user: null,
        token: null,
        isAuthenticated: false,
        isSubmitting: false,
        error: null,

        clearError: () => set({ error: null }),

        login: (email, password) =>
          startSession('/api/auth/login', { email, password }, 'Login failed.'),

        register: (name, email, password) =>
          startSession(
            '/api/auth/register',
            { name, email, password },
            'Registration failed.'
          ),

        logout: () =>
          set({ user: null, token: null, isAuthenticated: false, error: null }),
      };
    },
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
