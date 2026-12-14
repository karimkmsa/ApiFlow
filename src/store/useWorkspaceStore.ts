'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { INITIAL_SAVED_REQUESTS, INITIAL_WORKSPACES } from '@/data/mockData';
import { ApiRequestItem, HttpMethod, KeyValueRow, Workspace } from '@/types';

interface WorkspaceState {
  workspaces: Workspace[];
  savedRequests: ApiRequestItem[];
  activeWorkspaceId: string;
  activeRequestId: string | null;
  selectWorkspace: (id: string) => void;
  selectRequest: (id: string | null) => void;
  createWorkspace: (name: string, description: string) => void;
  deleteWorkspace: (id: string) => void;
  saveOrUpdateRequest: (payload: {
    id?: string;
    workspaceId: string;
    name: string;
    method: HttpMethod;
    url: string;
    params: KeyValueRow[];
    headers: KeyValueRow[];
    body: string;
  }) => ApiRequestItem;
  deleteRequest: (id: string) => void;
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      workspaces: INITIAL_WORKSPACES,
      savedRequests: INITIAL_SAVED_REQUESTS,
      activeWorkspaceId: 'ws-payments',
      activeRequestId: 'req-1',

      selectWorkspace: (id) => {
        const first = get().savedRequests.find((r) => r.workspaceId === id);
        set({
          activeWorkspaceId: id,
          activeRequestId: first ? first.id : null,
        });
      },

      selectRequest: (id) => set({ activeRequestId: id }),

      createWorkspace: (name, description) => {
        const ws: Workspace = {
          id: `ws-${Date.now()}`,
          name: name.trim(),
          description: description.trim() || 'Custom API workspace.',
          requestCount: 0,
          updatedAt: 'Updated just now',
        };
        set((state) => ({
          workspaces: [ws, ...state.workspaces],
          activeWorkspaceId: ws.id,
        }));
      },

      deleteWorkspace: (id) => {
        set((state) => {
          const remaining = state.workspaces.filter((w) => w.id !== id);
          return {
            workspaces: remaining,
            savedRequests: state.savedRequests.filter(
              (r) => r.workspaceId !== id
            ),
            activeWorkspaceId:
              state.activeWorkspaceId === id
                ? remaining[0]?.id ?? ''
                : state.activeWorkspaceId,
          };
        });
      },

      saveOrUpdateRequest: (payload) => {
        const existing = payload.id
          ? get().savedRequests.find((r) => r.id === payload.id)
          : undefined;

        if (existing) {
          const updated: ApiRequestItem = {
            ...existing,
            workspaceId: payload.workspaceId,
            name: payload.name.trim() || 'Untitled Request',
            method: payload.method,
            url: payload.url.trim(),
            params: payload.params,
            headers: payload.headers,
            body: payload.body,
            updatedAt: 'Updated just now',
          };
          set((state) => ({
            savedRequests: state.savedRequests.map((r) =>
              r.id === updated.id ? updated : r
            ),
            activeRequestId: updated.id,
          }));
          return updated;
        }

        const created: ApiRequestItem = {
          id: `req-${Date.now()}`,
          workspaceId: payload.workspaceId,
          name: payload.name.trim() || 'Untitled Request',
          method: payload.method,
          url: payload.url.trim(),
          params: payload.params,
          headers: payload.headers,
          body: payload.body,
          updatedAt: 'Updated just now',
        };

        set((state) => ({
          savedRequests: [created, ...state.savedRequests],
          activeRequestId: created.id,
          workspaces: state.workspaces.map((w) =>
            w.id === payload.workspaceId
              ? { ...w, requestCount: w.requestCount + 1 }
              : w
          ),
        }));
        return created;
      },

      deleteRequest: (id) => {
        const target = get().savedRequests.find((r) => r.id === id);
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
      },
    }),
    { name: 'apiflow-workspace-storage' }
  )
);
