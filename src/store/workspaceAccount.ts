import type { ApiRequestItem, SaveRequestPayload, Workspace } from '@/types';
import { authFetch, errorMessage, isUnauthorized } from '@/utils/apiClient';
import { recentFromRequest, useRecentStore } from './useRecentStore';
import {
  DEFAULT_WORKSPACE_DESCRIPTION,
  DEFAULT_WORKSPACE_NAME,
  signOutLocally,
  type GetWorkspaceState,
  type RefreshOptions,
  type SetWorkspaceState,
} from './workspaceState';
import {
  withSavedRequest,
  withoutRequest,
  withoutWorkspace,
} from './workspaceUpdates';

/**
 * Every action that talks to the account's API. The store calls into here
 * whenever there is a token; without one it uses workspaceGuest instead.
 */
export function createAccountActions(
  set: SetWorkspaceState,
  get: GetWorkspaceState
) {
  // An expired token is not an error the user can fix here: sign out and hand
  // the screen back to guest mode.
  function recoverFromExpiredToken(): void {
    signOutLocally();
    get().reset();
    get().loadGuest();
  }

  function reportError(error: unknown, fallback: string): void {
    if (isUnauthorized(error)) signOutLocally();
    set({ error: errorMessage(error, fallback) });
  }

  async function fetchWorkspaces(authToken: string): Promise<void> {
    set({ isLoading: true, error: null });
    try {
      const data = await authFetch<{ workspaces: Workspace[] }>(
        '/api/workspaces',
        authToken
      );

      const workspaces = data.workspaces;
      const stillThere = workspaces.some((workspace) => workspace.id === get().activeWorkspaceId);
      const activeWorkspaceId = stillThere ? get().activeWorkspaceId : workspaces[0]?.id ?? '';

      set({ workspaces, activeWorkspaceId, isGuest: false, isLoading: false });

      if (activeWorkspaceId) {
        await get().fetchRequests(activeWorkspaceId);
        return;
      }
      set({ savedRequests: [], activeRequestId: null, builderRequest: null });
    } catch (error) {
      if (isUnauthorized(error)) {
        recoverFromExpiredToken();
        return;
      }
      set({ isLoading: false, error: errorMessage(error, 'Could not load workspaces.') });
    }
  }

  async function fetchRequests(
    authToken: string,
    workspaceId: string,
    options?: RefreshOptions
  ): Promise<void> {
    if (!workspaceId) return;
    const keepBuilder = options?.keepBuilder ?? false;

    set({ isLoading: true, error: null });
    try {
      const data = await authFetch<{ requests: ApiRequestItem[] }>(
        `/api/workspaces/${workspaceId}/requests`,
        authToken
      );

      set((state) => {
        // Replace only this workspace's requests, keep the others cached.
        const savedRequests = [
          ...data.requests,
          ...state.savedRequests.filter((request) => request.workspaceId !== workspaceId),
        ];
        const patch: Partial<typeof state> = {
          savedRequests,
          isLoading: false,
          workspaces: state.workspaces.map((workspace) =>
            workspace.id === workspaceId
              ? { ...workspace, requestCount: data.requests.length }
              : workspace
          ),
        };

        if (keepBuilder) return patch;

        const current =
          data.requests.find((request) => request.id === state.activeRequestId) ??
          data.requests[0] ??
          null;
        return {
          ...patch,
          activeRequestId: current?.id ?? null,
          builderRequest: current,
          builderKey: state.builderKey + 1,
        };
      });
    } catch (error) {
      if (isUnauthorized(error)) {
        recoverFromExpiredToken();
        return;
      }
      set({ isLoading: false, error: errorMessage(error, 'Could not load requests.') });
    }
  }

  async function createWorkspace(
    authToken: string,
    name: string,
    description: string,
    activate = true
  ): Promise<Workspace | null> {
    try {
      const data = await authFetch<{ workspace: Workspace }>(
        '/api/workspaces',
        authToken,
        { method: 'POST', body: { name, description } }
      );

      set((state) => ({
        workspaces: [data.workspace, ...state.workspaces],
        ...(activate
          ? {
              activeWorkspaceId: data.workspace.id,
              activeRequestId: null,
              builderRequest: null,
              builderKey: state.builderKey + 1,
            }
          : {}),
      }));
      return data.workspace;
    } catch (error) {
      reportError(error, 'Could not create the workspace.');
      return null;
    }
  }

  async function deleteWorkspace(authToken: string, id: string): Promise<void> {
    try {
      await authFetch<{ deleted: boolean }>(`/api/workspaces/${id}`, authToken, {
        method: 'DELETE',
      });
      useRecentStore.getState().removeByWorkspace(id);

      set((state) => {
        const { lists, activeWorkspaceId, selectionCleared } = withoutWorkspace(
          state,
          id,
          state.activeWorkspaceId
        );
        return {
          ...lists,
          activeWorkspaceId,
          activeRequestId: selectionCleared ? null : state.activeRequestId,
          builderRequest: selectionCleared ? null : state.builderRequest,
        };
      });
    } catch (error) {
      reportError(error, 'Could not delete the workspace.');
    }
  }

  /**
   * Where does this request go? An explicit workspace, a brand new one, the
   * current one, or the first one there is. Never fail just because none exists.
   */
  async function resolveWorkspaceId(
    payload: SaveRequestPayload
  ): Promise<string | null> {
    const requestedName = payload.createWorkspaceName?.trim();
    if (requestedName) {
      const created = await get().createWorkspace(
        requestedName,
        DEFAULT_WORKSPACE_DESCRIPTION,
        false
      );
      return created ? created.id : null;
    }

    const known = get().workspaces.some(
      (workspace) => workspace.id === payload.workspaceId
    );
    if (payload.workspaceId && known) return payload.workspaceId;

    const first = get().workspaces[0];
    if (first) return first.id;

    const created = await get().createWorkspace(
      DEFAULT_WORKSPACE_NAME,
      DEFAULT_WORKSPACE_DESCRIPTION,
      false
    );
    return created ? created.id : null;
  }

  async function saveOrUpdateRequest(
    authToken: string,
    payload: SaveRequestPayload
  ): Promise<ApiRequestItem | null> {
    const workspaceId = await resolveWorkspaceId(payload);
    if (!workspaceId) return null;

    const body = {
      name: payload.name.trim() || 'Untitled Request',
      method: payload.method,
      url: payload.url.trim(),
      params: payload.params,
      headers: payload.headers,
      body: payload.body,
    };

    const current = payload.id
      ? get().savedRequests.find((request) => request.id === payload.id)
      : undefined;
    const updating = !!current && current.workspaceId === workspaceId;

    try {
      const data =
        updating && current
          ? await authFetch<{ request: ApiRequestItem }>(
              `/api/requests/${current.id}`,
              authToken,
              { method: 'PATCH', body }
            )
          : await authFetch<{ request: ApiRequestItem }>(
              `/api/workspaces/${workspaceId}/requests`,
              authToken,
              { method: 'POST', body }
            );

      const saved = data.request;

      set((state) => ({
        ...withSavedRequest(state, saved),
        activeWorkspaceId: saved.workspaceId,
        activeRequestId: saved.id,
        builderRequest: saved,
        builderKey: state.builderKey + 1,
      }));

      useRecentStore.getState().record(recentFromRequest(saved));
      return saved;
    } catch (error) {
      reportError(error, 'Could not save the request.');
      return null;
    }
  }

  async function deleteRequest(authToken: string, id: string): Promise<void> {
    const removed = get().savedRequests.find((request) => request.id === id);

    try {
      await authFetch<{ deleted: boolean }>(`/api/requests/${id}`, authToken, {
        method: 'DELETE',
      });
      useRecentStore.getState().remove(id);

      set((state) => ({
        ...withoutRequest(state, id, removed),
        activeRequestId: state.activeRequestId === id ? null : state.activeRequestId,
        builderRequest: state.activeRequestId === id ? null : state.builderRequest,
      }));
    } catch (error) {
      reportError(error, 'Could not delete the request.');
    }
  }

  return {
    fetchWorkspaces,
    fetchRequests,
    createWorkspace,
    deleteWorkspace,
    saveOrUpdateRequest,
    deleteRequest,
  };
}
