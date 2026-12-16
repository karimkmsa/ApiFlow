import type { ApiRequestItem, SaveRequestPayload } from '@/types';
import * as guest from '@/lib/guestStore';
import { recentFromRequest, useRecentStore } from './useRecentStore';
import type { GetWorkspaceState, SetWorkspaceState } from './workspaceState';

/**
 * Every action that works on the guest's browser copy. The store calls into
 * here when there is no token; a guest has one bucket and nothing to manage.
 */
export function createGuestActions(
  set: SetWorkspaceState,
  get: GetWorkspaceState
) {
  /** Reload the guest's browser copy into state. */
  function load(keepBuilder = false): void {
    const workspaces = guest.listWorkspaces();
    const savedRequests = guest.listRequests();
    const activeWorkspaceId = workspaces.some(
      (workspace) => workspace.id === get().activeWorkspaceId
    )
      ? get().activeWorkspaceId
      : workspaces[0]?.id ?? '';

    const inWorkspace = savedRequests.filter(
      (request) => request.workspaceId === activeWorkspaceId
    );
    const current = keepBuilder
      ? get().builderRequest
      : inWorkspace.find((request) => request.id === get().activeRequestId) ??
        inWorkspace[0] ??
        null;

    set((state) => ({
      workspaces,
      savedRequests,
      activeWorkspaceId,
      activeRequestId: keepBuilder ? state.activeRequestId : current?.id ?? null,
      builderRequest: current,
      builderKey: keepBuilder ? state.builderKey : state.builderKey + 1,
      isGuest: true,
      isLoading: false,
    }));
  }

  /** A guest saves into their one bucket, created on the first save. */
  function saveRequest(payload: SaveRequestPayload): ApiRequestItem {
    const knownWorkspace =
      !!payload.workspaceId &&
      guest.listWorkspaces().some((workspace) => workspace.id === payload.workspaceId);
    const workspaceId = knownWorkspace
      ? payload.workspaceId
      : guest.ensureDefaultWorkspace().id;

    // Editing only works inside the same bucket; anything else is a new request.
    const existing = payload.id ? guest.findRequest(payload.id) : null;
    const saved = guest.saveRequest({
      id: existing && existing.workspaceId === workspaceId ? existing.id : undefined,
      workspaceId,
      name: payload.name.trim() || 'Untitled Request',
      method: payload.method,
      url: payload.url.trim(),
      params: payload.params,
      headers: payload.headers,
      body: payload.body,
    });

    set({ activeWorkspaceId: workspaceId, activeRequestId: saved.id });
    load();
    useRecentStore.getState().record(recentFromRequest(saved));
    return saved;
  }

  function deleteRequest(id: string): void {
    guest.deleteRequest(id);
    useRecentStore.getState().remove(id);
    if (get().activeRequestId === id) {
      set({ activeRequestId: null, builderRequest: null });
    }
    load();
  }

  function refuseCreateWorkspace(): null {
    set({ error: 'Sign in to create workspaces.' });
    return null;
  }

  function refuseDeleteWorkspace(): void {
    set({ error: 'Sign in to manage workspaces.' });
  }

  return { load, saveRequest, deleteRequest, refuseCreateWorkspace, refuseDeleteWorkspace };
}
