'use client';

import { create } from 'zustand';
import { errorMessage } from '@/utils/apiClient';
import { migrateGuestWork } from './guestMigration';
import { recentFromRequest, useRecentStore } from './useRecentStore';
import { createAccountActions } from './workspaceAccount';
import { createGuestActions } from './workspaceGuest';
import { token, type WorkspaceState } from './workspaceState';
import { activeSelection, requestFromRecent } from './workspaceUpdates';

// What an empty store looks like; "reset" goes back to exactly this.
const EMPTY: Omit<WorkspaceState, keyof Actions> = {
  workspaces: [],
  savedRequests: [],
  activeWorkspaceId: '',
  activeRequestId: null,
  builderRequest: null,
  builderKey: 0,
  newRequestSignal: 0,
  isGuest: true,
  isLoading: false,
  error: null,
};

type Actions = Pick<
  WorkspaceState,
  | 'hydrate'
  | 'fetchWorkspaces'
  | 'fetchRequests'
  | 'selectWorkspace'
  | 'selectRequest'
  | 'startNewRequest'
  | 'openRecent'
  | 'createWorkspace'
  | 'deleteWorkspace'
  | 'saveOrUpdateRequest'
  | 'deleteRequest'
  | 'reset'
  | 'loadGuest'
  | 'clearError'
>;

// Hydration is one job at a time: the home page and the sidebar both ask for it.
let hydrating: Promise<void> | null = null;

/**
 * The one workspace store. Every action reads the token and then hands the work
 * to the guest path (workspaceGuest) or the account path (workspaceAccount),
 * so each flow has a single place where it lives.
 */
export const useWorkspaceStore = create<WorkspaceState>()((set, get) => {
  const account = createAccountActions(set, get);
  const guest = createGuestActions(set, get);

  return {
    ...EMPTY,

    clearError: () => set({ error: null }),

    reset: () => set({ ...EMPTY, isGuest: !token() }),

    /** One entry point: guest storage or the account, decided by the token. */
    hydrate: async () => {
      if (hydrating) return hydrating;

      hydrating = (async () => {
        const authToken = token();
        if (!authToken) {
          guest.load();
          return;
        }

        try {
          await migrateGuestWork(authToken);
        } catch (error) {
          // The migration signs out on an expired token; the screen then shows
          // the guest's work again instead of an account error.
          if (!token()) {
            guest.load();
            return;
          }
          set({
            error: errorMessage(
              error,
              'Could not move your guest work into the account.'
            ),
          });
        }

        await get().fetchWorkspaces();
      })();

      try {
        await hydrating;
      } finally {
        hydrating = null;
      }
    },

    fetchWorkspaces: async () => {
      const authToken = token();
      if (!authToken) {
        guest.load();
        return;
      }
      await account.fetchWorkspaces(authToken);
    },

    fetchRequests: async (workspaceId, options) => {
      const authToken = token();
      if (!authToken) {
        guest.load(options?.keepBuilder ?? false);
        return;
      }
      await account.fetchRequests(authToken, workspaceId, options);
    },

    selectWorkspace: (id) => {
      set((state) => ({
        ...activeSelection(get().savedRequests, id),
        builderKey: state.builderKey + 1,
      }));
      void get().fetchRequests(id, { keepBuilder: true });
    },

    selectRequest: (id) => {
      const request = get().savedRequests.find((item) => item.id === id) ?? null;

      set((state) => ({
        activeRequestId: request?.id ?? null,
        builderRequest: request,
        builderKey: state.builderKey + 1,
      }));

      if (request) useRecentStore.getState().record(recentFromRequest(request));
    },

    startNewRequest: () =>
      set((state) => ({
        activeRequestId: null,
        builderRequest: null,
        builderKey: state.builderKey + 1,
        newRequestSignal: state.newRequestSignal + 1,
      })),

    /** Clicking a recent row loads it into the builder, saved or not. */
    openRecent: async (entry) => {
      const live = get().savedRequests.find((item) => item.id === entry.id) ?? null;
      const target = live ?? requestFromRecent(entry, get().activeWorkspaceId);

      set((state) => ({
        activeWorkspaceId: entry.workspaceId || state.activeWorkspaceId,
        activeRequestId: live?.id ?? null,
        builderRequest: target,
        builderKey: state.builderKey + 1,
      }));

      useRecentStore.getState().record(entry);

      const workspaceStillThere = get().workspaces.some(
        (workspace) => workspace.id === entry.workspaceId
      );
      if (entry.workspaceId && workspaceStillThere) {
        await get().fetchRequests(entry.workspaceId, { keepBuilder: true });
      }
    },

    createWorkspace: async (name, description, activate = true) => {
      const authToken = token();
      // Workspaces belong to accounts; a guest only gets the implicit bucket
      // that saving creates, so there is nothing here to manage.
      if (!authToken) return guest.refuseCreateWorkspace();
      return account.createWorkspace(authToken, name, description, activate);
    },

    deleteWorkspace: async (id) => {
      const authToken = token();
      if (!authToken) {
        guest.refuseDeleteWorkspace();
        return;
      }
      await account.deleteWorkspace(authToken, id);
    },

    saveOrUpdateRequest: async (payload) => {
      const authToken = token();
      if (!authToken) return guest.saveRequest(payload);
      return account.saveOrUpdateRequest(authToken, payload);
    },

    deleteRequest: async (id) => {
      const authToken = token();
      if (!authToken) {
        guest.deleteRequest(id);
        return;
      }
      await account.deleteRequest(authToken, id);
    },

    loadGuest: guest.load,
  };
});
