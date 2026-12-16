'use client';

import { create } from 'zustand';
import {
  ApiRequestItem,
  RecentRequest,
  SaveRequestPayload,
  Workspace,
} from '@/types';
import { ApiError, authFetch } from '@/utils/apiClient';
import * as guest from '@/lib/guestStore';
import { useAuthStore } from './useAuthStore';
import {
  GUEST_SCOPE,
  recentFromRequest,
  useRecentStore,
} from './useRecentStore';

const DEFAULT_WORKSPACE_NAME = 'My Requests';
const DEFAULT_WORKSPACE_DESCRIPTION = 'Requests saved from the request builder.';

interface RefreshOptions {
  /** Keep whatever is in the builder (used when opening a recent request). */
  keepBuilder?: boolean;
}

interface WorkspaceState {
  workspaces: Workspace[];
  savedRequests: ApiRequestItem[];
  activeWorkspaceId: string;
  activeRequestId: string | null;
  /** Exactly what the builder should show; null means "leave the fields alone". */
  builderRequest: ApiRequestItem | null;
  /** Bumped on every explicit selection so re-opening the same request reloads it. */
  builderKey: number;
  /** Bumped only by "New request", which is the one thing that clears the fields. */
  newRequestSignal: number;
  isGuest: boolean;
  isLoading: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  fetchWorkspaces: () => Promise<void>;
  fetchRequests: (workspaceId: string, options?: RefreshOptions) => Promise<void>;
  selectWorkspace: (id: string) => void;
  selectRequest: (id: string) => void;
  startNewRequest: () => void;
  openRecent: (entry: RecentRequest) => Promise<void>;
  createWorkspace: (
    name: string,
    description: string,
    activate?: boolean
  ) => Promise<Workspace | null>;
  deleteWorkspace: (id: string) => Promise<void>;
  saveOrUpdateRequest: (
    payload: SaveRequestPayload
  ) => Promise<ApiRequestItem | null>;
  deleteRequest: (id: string) => Promise<void>;
  reset: () => void;
  /** Reload the guest's browser copy into state. */
  loadGuestForHydrate: (keepBuilder?: boolean) => void;
  clearError: () => void;
}

function token(): string | null {
  return useAuthStore.getState().token;
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

/** The saved token is no longer good: drop it and fall back to guest mode. */
function signOutLocally(): void {
  useAuthStore.setState({ user: null, token: null, isAuthenticated: false });
}

function workspaceKey(name: string): string {
  return name.trim().toLowerCase();
}

/**
 * Push whatever the guest built up to the account, once, then drop the local copy.
 *
 * Workspaces match on their trimmed lowercase name, so logging in twice with the
 * same local workspace does not create a second one. Requests are de-duplicated
 * on name + method + url inside their target workspace for the same reason: a
 * migration that failed halfway can simply run again.
 */
async function migrateGuestWork(authToken: string): Promise<void> {
  if (!guest.hasGuestData()) return;

  const localWorkspaces = guest.listWorkspaces().reverse(); // oldest first
  const localRequests = guest.listRequests();
  const recents = useRecentStore.getState();

  try {
    const existing = await authFetch<{ workspaces: Workspace[] }>(
      '/api/workspaces',
      authToken
    );

    const byName = new Map<string, Workspace>();
    existing.workspaces.forEach((ws) => byName.set(workspaceKey(ws.name), ws));

    const idMap = new Map<string, string>();

    for (const ws of localWorkspaces) {
      const key = workspaceKey(ws.name);
      let target = byName.get(key);

      if (!target) {
        const created = await authFetch<{ workspace: Workspace }>(
          '/api/workspaces',
          authToken,
          {
            method: 'POST',
            body: {
              name: ws.name,
              description: ws.description || DEFAULT_WORKSPACE_DESCRIPTION,
            },
          }
        );
        target = created.workspace;
        byName.set(key, target);
      }

      idMap.set(ws.id, target.id);
    }

    const perWorkspace = new Map<string, ApiRequestItem[]>();
    const pushed: ApiRequestItem[] = [];

    for (const request of localRequests) {
      const targetId = idMap.get(request.workspaceId);
      if (!targetId) continue;

      if (!perWorkspace.has(targetId)) {
        const data = await authFetch<{ requests: ApiRequestItem[] }>(
          `/api/workspaces/${targetId}/requests`,
          authToken
        );
        perWorkspace.set(targetId, data.requests);
      }

      const siblings = perWorkspace.get(targetId) ?? [];
      const fingerprint = `${request.name.trim().toLowerCase()}|${request.method}|${request.url.trim()}`;
      const duplicate = siblings.some(
        (r) =>
          `${r.name.trim().toLowerCase()}|${r.method}|${r.url.trim()}` ===
          fingerprint
      );
      if (duplicate) continue;

      const saved = await authFetch<{ request: ApiRequestItem }>(
        `/api/workspaces/${targetId}/requests`,
        authToken,
        {
          method: 'POST',
          body: {
            name: request.name,
            method: request.method,
            url: request.url,
            params: request.params,
            headers: request.headers,
            body: request.body,
          },
        }
      );

      siblings.push(saved.request);
      pushed.push(saved.request);
    }

    // Everything landed: the browser copy is no longer needed.
    guest.clearAll();
    recents.clearScope(GUEST_SCOPE);
    pushed.forEach((request) => recents.record(recentFromRequest(request)));
  } catch (error) {
    // Keep the local copy so the next sign-in can finish the job.
    if (isUnauthorized(error)) signOutLocally();
    throw error;
  }
}

let hydrating: Promise<void> | null = null;

export const useWorkspaceStore = create<WorkspaceState>()((set, get) => ({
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

  clearError: () => set({ error: null }),

  reset: () =>
    set({
      workspaces: [],
      savedRequests: [],
      activeWorkspaceId: '',
      activeRequestId: null,
      builderRequest: null,
      builderKey: 0,
      newRequestSignal: 0,
      isGuest: !token(),
      isLoading: false,
      error: null,
    }),

  /** One entry point: guest storage or the account, decided by the token. */
  hydrate: async () => {
    if (hydrating) return hydrating;

    hydrating = (async () => {
      const authToken = token();
      if (!authToken) {
        get().loadGuestForHydrate();
        return;
      }

      try {
        await migrateGuestWork(authToken);
      } catch (error) {
        if (!token()) {
          get().loadGuestForHydrate();
          return;
        }
        set({ error: messageOf(error, 'Could not move your guest work into the account.') });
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
      get().loadGuestForHydrate();
      return;
    }

    set({ isLoading: true, error: null });
    try {
      const data = await authFetch<{ workspaces: Workspace[] }>(
        '/api/workspaces',
        authToken
      );
      const workspaces = data.workspaces;
      const activeWorkspaceId = workspaces.some(
        (w) => w.id === get().activeWorkspaceId
      )
        ? get().activeWorkspaceId
        : workspaces[0]?.id ?? '';

      set({ workspaces, activeWorkspaceId, isGuest: false, isLoading: false });

      if (activeWorkspaceId) {
        await get().fetchRequests(activeWorkspaceId);
      } else {
        set({ savedRequests: [], activeRequestId: null, builderRequest: null });
      }
    } catch (error) {
      if (isUnauthorized(error)) {
        signOutLocally();
        get().reset();
        get().loadGuestForHydrate();
        return;
      }
      set({
        isLoading: false,
        error: messageOf(error, 'Could not load workspaces.'),
      });
    }
  },

  fetchRequests: async (workspaceId, options) => {
    const keepBuilder = options?.keepBuilder ?? false;

    if (!token()) {
      get().loadGuestForHydrate(keepBuilder);
      return;
    }
    if (!workspaceId) return;

    set({ isLoading: true, error: null });
    try {
      const data = await authFetch<{ requests: ApiRequestItem[] }>(
        `/api/workspaces/${workspaceId}/requests`,
        token() as string
      );

      set((state) => {
        // Replace only this workspace's requests, keep the others cached.
        const savedRequests = [
          ...data.requests,
          ...state.savedRequests.filter((r) => r.workspaceId !== workspaceId),
        ];
        const patch: Partial<WorkspaceState> = {
          savedRequests,
          isLoading: false,
          workspaces: state.workspaces.map((w) =>
            w.id === workspaceId
              ? { ...w, requestCount: data.requests.length }
              : w
          ),
        };

        if (!keepBuilder) {
          const current =
            data.requests.find((r) => r.id === state.activeRequestId) ??
            data.requests[0] ??
            null;
          patch.activeRequestId = current?.id ?? null;
          patch.builderRequest = current;
          patch.builderKey = state.builderKey + 1;
        }

        return patch;
      });
    } catch (error) {
      if (isUnauthorized(error)) {
        signOutLocally();
        get().reset();
        get().loadGuestForHydrate();
        return;
      }
      set({
        isLoading: false,
        error: messageOf(error, 'Could not load requests.'),
      });
    }
  },

  selectWorkspace: (id) => {
    const first =
      get().savedRequests.find((r) => r.workspaceId === id) ?? null;

    set((state) => ({
      activeWorkspaceId: id,
      activeRequestId: first?.id ?? null,
      builderRequest: first,
      builderKey: state.builderKey + 1,
    }));

    void get().fetchRequests(id, { keepBuilder: true });
  },

  selectRequest: (id) => {
    const request = get().savedRequests.find((r) => r.id === id) ?? null;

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
    const live = get().savedRequests.find((r) => r.id === entry.id) ?? null;

    const target: ApiRequestItem =
      live ?? {
        id: entry.id,
        workspaceId: entry.workspaceId || get().activeWorkspaceId,
        name: entry.name,
        method: entry.method,
        url: entry.url,
        params: entry.params ?? [],
        headers: entry.headers ?? [],
        body: entry.body ?? '',
        updatedAt: new Date(entry.openedAt).toISOString(),
      };

    set((state) => ({
      activeWorkspaceId: entry.workspaceId || state.activeWorkspaceId,
      activeRequestId: live?.id ?? null,
      builderRequest: target,
      builderKey: state.builderKey + 1,
    }));

    useRecentStore.getState().record(entry);

    const workspaceStillThere = get().workspaces.some(
      (w) => w.id === entry.workspaceId
    );
    if (entry.workspaceId && workspaceStillThere) {
      await get().fetchRequests(entry.workspaceId, { keepBuilder: true });
    }
  },

  createWorkspace: async (name, description, activate = true) => {
    const authToken = token();

    // Workspaces belong to accounts. A guest only gets the implicit bucket
    // that saving creates, so there is nothing here to manage.
    if (!authToken) {
      set({ error: 'Sign in to create workspaces.' });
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
      if (isUnauthorized(error)) signOutLocally();
      set({ error: messageOf(error, 'Could not create the workspace.') });
      return null;
    }
  },

  deleteWorkspace: async (id) => {
    const authToken = token();

    if (!authToken) {
      set({ error: 'Sign in to manage workspaces.' });
      return;
    }

    try {
      await authFetch<{ deleted: boolean }>(`/api/workspaces/${id}`, authToken, {
        method: 'DELETE',
      });
      useRecentStore.getState().removeByWorkspace(id);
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
          builderRequest:
            state.activeWorkspaceId === id ? null : state.builderRequest,
        };
      });
    } catch (error) {
      if (isUnauthorized(error)) signOutLocally();
      set({ error: messageOf(error, 'Could not delete the workspace.') });
    }
  },

  saveOrUpdateRequest: async (payload) => {
    const authToken = token();
    const name = payload.name.trim() || 'Untitled Request';
    const url = payload.url.trim();

    if (!authToken) {
      // A guest saves into their one bucket. It is created on the first save
      // and is not something they picked or can manage.
      const known =
        !!payload.workspaceId &&
        guest.listWorkspaces().some((w) => w.id === payload.workspaceId);
      const workspaceId = known
        ? (payload.workspaceId as string)
        : guest.ensureDefaultWorkspace().id;

      const existing = payload.id ? guest.findRequest(payload.id) : null;
      const saved = guest.saveRequest({
        id:
          existing && existing.workspaceId === workspaceId
            ? existing.id
            : undefined,
        workspaceId,
        name,
        method: payload.method,
        url,
        params: payload.params,
        headers: payload.headers,
        body: payload.body,
      });

      set({ activeWorkspaceId: workspaceId, activeRequestId: saved.id });
      get().loadGuestForHydrate();
      useRecentStore.getState().record(recentFromRequest(saved));
      return saved;
    }

    // Where does this go? An explicit workspace, a brand new one, the current
    // one, or the first one there is. Never fail just because none exists.
    let workspaceId = payload.workspaceId;
    const requestedName = payload.createWorkspaceName?.trim();

    if (requestedName) {
      const created = await get().createWorkspace(
        requestedName,
        DEFAULT_WORKSPACE_DESCRIPTION,
        false
      );
      if (!created) return null;
      workspaceId = created.id;
    } else if (!workspaceId || !get().workspaces.some((w) => w.id === workspaceId)) {
      const fallback = get().workspaces[0];
      if (fallback) {
        workspaceId = fallback.id;
      } else {
        const created = await get().createWorkspace(
          DEFAULT_WORKSPACE_NAME,
          DEFAULT_WORKSPACE_DESCRIPTION,
          false
        );
        if (!created) return null;
        workspaceId = created.id;
      }
    }

    const body = {
      name,
      method: payload.method,
      url,
      params: payload.params,
      headers: payload.headers,
      body: payload.body,
    };

    const current = payload.id
      ? get().savedRequests.find((r) => r.id === payload.id)
      : undefined;
    const updating = !!current && current.workspaceId === workspaceId;

    try {
      const data = updating && current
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

      set((state) => {
        const alreadyListed = state.savedRequests.some((r) => r.id === saved.id);
        const withoutSaved = state.savedRequests.filter((r) => r.id !== saved.id);

        return {
          savedRequests: alreadyListed
            ? state.savedRequests.map((r) => (r.id === saved.id ? saved : r))
            : [saved, ...withoutSaved],
          activeWorkspaceId: saved.workspaceId,
          activeRequestId: saved.id,
          builderRequest: saved,
          builderKey: state.builderKey + 1,
          workspaces: alreadyListed
            ? state.workspaces.map((w) =>
                w.id === saved.workspaceId
                  ? {
                      ...w,
                      requestCount: state.savedRequests.filter(
                        (r) => r.workspaceId === saved.workspaceId
                      ).length,
                    }
                  : w
              )
            : state.workspaces.map((w) =>
                w.id === saved.workspaceId
                  ? { ...w, requestCount: w.requestCount + 1 }
                  : w
              ),
        };
      });

      useRecentStore.getState().record(recentFromRequest(saved));
      return saved;
    } catch (error) {
      if (isUnauthorized(error)) signOutLocally();
      set({ error: messageOf(error, 'Could not save the request.') });
      return null;
    }
  },

  deleteRequest: async (id) => {
    const authToken = token();
    const target = get().savedRequests.find((r) => r.id === id);

    if (!authToken) {
      guest.deleteRequest(id);
      useRecentStore.getState().remove(id);
      if (get().activeRequestId === id) {
        set({ activeRequestId: null, builderRequest: null });
      }
      get().loadGuestForHydrate();
      return;
    }

    try {
      await authFetch<{ deleted: boolean }>(`/api/requests/${id}`, authToken, {
        method: 'DELETE',
      });
      useRecentStore.getState().remove(id);
      set((state) => ({
        savedRequests: state.savedRequests.filter((r) => r.id !== id),
        activeRequestId:
          state.activeRequestId === id ? null : state.activeRequestId,
        builderRequest:
          state.activeRequestId === id ? null : state.builderRequest,
        workspaces: target
          ? state.workspaces.map((w) =>
              w.id === target.workspaceId
                ? { ...w, requestCount: Math.max(0, w.requestCount - 1) }
                : w
            )
          : state.workspaces,
      }));
    } catch (error) {
      if (isUnauthorized(error)) signOutLocally();
      set({ error: messageOf(error, 'Could not delete the request.') });
    }
  },

  loadGuestForHydrate: (keepBuilder = false) => {
    const workspaces = guest.listWorkspaces();
    const savedRequests = guest.listRequests();
    const activeWorkspaceId = workspaces.some(
      (w) => w.id === get().activeWorkspaceId
    )
      ? get().activeWorkspaceId
      : workspaces[0]?.id ?? '';

    const inWorkspace = savedRequests.filter(
      (r) => r.workspaceId === activeWorkspaceId
    );
    const current = keepBuilder
      ? get().builderRequest
      : inWorkspace.find((r) => r.id === get().activeRequestId) ??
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
  },
}));
