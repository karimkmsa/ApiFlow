'use client';

import { create } from 'zustand';
import { ApiRequestItem, HttpMethod, KeyValueRow, Workspace } from '@/types';
import { authFetch } from '@/utils/apiClient';
import { useAuthStore } from './useAuthStore';

interface SavePayload {
  id?: string;
  workspaceId: string;
  name: string;
  method: HttpMethod;
  url: string;
  params: KeyValueRow[];
  headers: KeyValueRow[];
  body: string;
}

interface WorkspaceState {
  workspaces: Workspace[];
  savedRequests: ApiRequestItem[];
  activeWorkspaceId: string;
  activeRequestId: string | null;
  isLoading: boolean;
  error: string | null;
  selectWorkspace: (id: string) => void;
  selectRequest: (id: string | null) => void;
  fetchWorkspaces: () => Promise<void>;
  fetchRequests: (workspaceId: string) => Promise<void>;
  createWorkspace: (name: string, description: string) => Promise<Workspace | null>;
  deleteWorkspace: (id: string) => Promise<void>;
  saveOrUpdateRequest: (payload: SavePayload) => Promise<ApiRequestItem | null>;
  deleteRequest: (id: string) => Promise<void>;
  clearError: () => void;
}

function token(): string | null {
  return useAuthStore.getState().token;
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export const useWorkspaceStore = create<WorkspaceState>()((set, get) => ({
  workspaces: [],
  savedRequests: [],
  activeWorkspaceId: '',
  activeRequestId: null,
  isLoading: false,
  error: null,

  clearError: () => set({ error: null }),

  selectWorkspace: (id) => {
    const first = get().savedRequests.find((r) => r.workspaceId === id);
    set({ activeWorkspaceId: id, activeRequestId: first ? first.id : null });
    void get().fetchRequests(id);
  },

  selectRequest: (id) => set({ activeRequestId: id }),

  fetchWorkspaces: async () => {
    const authToken = token();
    if (!authToken) {
      set({
        workspaces: [],
        savedRequests: [],
        activeWorkspaceId: '',
        activeRequestId: null,
      });
      return;
    }

    set({ isLoading: true, error: null });
    try {
      const data = await authFetch<{ workspaces: Workspace[] }>(
        '/api/workspaces',
        authToken
      );
      set((state) => ({
        workspaces: data.workspaces,
        activeWorkspaceId:
          state.activeWorkspaceId || data.workspaces[0]?.id || '',
        isLoading: false,
      }));
    } catch (error) {
      set({
        isLoading: false,
        error: messageOf(error, 'Could not load workspaces.'),
      });
    }
  },

  fetchRequests: async (workspaceId) => {
    const authToken = token();
    if (!authToken || !workspaceId) return;

    set({ isLoading: true, error: null });
    try {
      const data = await authFetch<{ requests: ApiRequestItem[] }>(
        `/api/workspaces/${workspaceId}/requests`,
        authToken
      );
      set((state) => ({
        // Replace only this workspace's requests, keep the others cached.
        savedRequests: [
          ...data.requests,
          ...state.savedRequests.filter((r) => r.workspaceId !== workspaceId),
        ],
        workspaces: state.workspaces.map((w) =>
          w.id === workspaceId ? { ...w, requestCount: data.requests.length } : w
        ),
        isLoading: false,
      }));
    } catch (error) {
      set({
        isLoading: false,
        error: messageOf(error, 'Could not load requests.'),
      });
    }
  },

  createWorkspace: async (name, description) => {
    const authToken = token();
    if (!authToken) {
      set({ error: 'You must be logged in.' });
      return null;
    }

    try {
      const data = await authFetch<{ workspace: Workspace }>(
        '/api/workspaces',
        authToken,
        { method: 'POST', body: { name, description } }
      );
      set((state) => ({
        workspaces: [data.workspace, ...state.workspaces],
        activeWorkspaceId: data.workspace.id,
        activeRequestId: null,
      }));
      return data.workspace;
    } catch (error) {
      set({ error: messageOf(error, 'Could not create the workspace.') });
      return null;
    }
  },

  deleteWorkspace: async (id) => {
    const authToken = token();
    if (!authToken) {
      set({ error: 'You must be logged in.' });
      return;
    }

    try {
      await authFetch<{ deleted: boolean }>(`/api/workspaces/${id}`, authToken, {
        method: 'DELETE',
      });
      set((state) => {
        const remaining = state.workspaces.filter((w) => w.id !== id);
        return {
          workspaces: remaining,
          savedRequests: state.savedRequests.filter((r) => r.workspaceId !== id),
          activeWorkspaceId:
            state.activeWorkspaceId === id
              ? remaining[0]?.id ?? ''
              : state.activeWorkspaceId,
          activeRequestId:
            state.activeWorkspaceId === id ? null : state.activeRequestId,
        };
      });
    } catch (error) {
      set({ error: messageOf(error, 'Could not delete the workspace.') });
    }
  },

  saveOrUpdateRequest: async (payload) => {
    const authToken = token();
    if (!authToken) {
      set({ error: 'You must be logged in.' });
      return null;
    }

    const body = {
      name: payload.name.trim() || 'Untitled Request',
      method: payload.method,
      url: payload.url.trim(),
      params: payload.params,
      headers: payload.headers,
      body: payload.body,
    };

    try {
      const data = payload.id
        ? await authFetch<{ request: ApiRequestItem }>(
            `/api/requests/${payload.id}`,
            authToken,
            { method: 'PATCH', body }
          )
        : await authFetch<{ request: ApiRequestItem }>(
            `/api/workspaces/${payload.workspaceId}/requests`,
            authToken,
            { method: 'POST', body }
          );

      const saved = data.request;

      set((state) => {
        const exists = state.savedRequests.some((r) => r.id === saved.id);
        return {
          savedRequests: exists
            ? state.savedRequests.map((r) => (r.id === saved.id ? saved : r))
            : [saved, ...state.savedRequests],
          activeRequestId: saved.id,
          workspaces: exists
            ? state.workspaces
            : state.workspaces.map((w) =>
                w.id === saved.workspaceId
                  ? { ...w, requestCount: w.requestCount + 1 }
                  : w
              ),
        };
      });

      return saved;
    } catch (error) {
      set({ error: messageOf(error, 'Could not save the request.') });
      return null;
    }
  },

  deleteRequest: async (id) => {
    const authToken = token();
    if (!authToken) {
      set({ error: 'You must be logged in.' });
      return;
    }

    const target = get().savedRequests.find((r) => r.id === id);

    try {
      await authFetch<{ deleted: boolean }>(`/api/requests/${id}`, authToken, {
        method: 'DELETE',
      });
      set((state) => ({
        savedRequests: state.savedRequests.filter((r) => r.id !== id),
        activeRequestId:
          state.activeRequestId === id ? null : state.activeRequestId,
        workspaces: target
          ? state.workspaces.map((w) =>
              w.id === target.workspaceId
                ? { ...w, requestCount: Math.max(0, w.requestCount - 1) }
                : w
            )
          : state.workspaces,
      }));
    } catch (error) {
      set({ error: messageOf(error, 'Could not delete the request.') });
    }
  },
}));