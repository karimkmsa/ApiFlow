'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { UserProfile } from '@/types';

interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  loginMock: (email: string) => void;
  registerMock: (name: string, email: string) => void;
  logoutMock: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      loginMock: (email: string) => {
        const cleanEmail = email.trim() || 'you@company.dev';
        set({
          user: {
            id: 'mock-user-1',
            name: cleanEmail.split('@')[0] || 'Developer',
            email: cleanEmail,
          },
          isAuthenticated: true,
        });
      },
      registerMock: (name: string, email: string) => {
        set({
          user: {
            id: 'mock-user-1',
            name: name.trim() || 'Developer',
            email: email.trim() || 'you@company.dev',
          },
          isAuthenticated: true,
        });
      },
      logoutMock: () => set({ user: null, isAuthenticated: false }),
    }),
    { name: 'apiflow-auth' }
  )
);
