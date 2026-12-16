'use client';

import { useAuthStore } from '@/store/useAuthStore';
import { useRecentStore } from '@/store/useRecentStore';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';

/** Sign out, and leave nothing of that account's work behind in the browser. */
export function useLogout() {
  return async function logout() {
    const user = useAuthStore.getState().user;
    if (user?.id) useRecentStore.getState().clearScope(user.id);

    useWorkspaceStore.getState().reset();
    useAuthStore.getState().logout();
    await useWorkspaceStore.getState().hydrate();
  };
}
