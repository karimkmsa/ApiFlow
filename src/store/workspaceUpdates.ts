import type { ApiRequestItem, RecentRequest, Workspace } from '@/types';

/** The two lists the workspace screens read. */
export interface WorkspaceLists {
  workspaces: Workspace[];
  savedRequests: ApiRequestItem[];
}

export function requestsIn(
  savedRequests: ApiRequestItem[],
  workspaceId: string
): ApiRequestItem[] {
  return savedRequests.filter((request) => request.workspaceId === workspaceId);
}

// Which workspace is open, and what the builder is showing.
export function activeSelection(
  savedRequests: ApiRequestItem[],
  workspaceId: string
): { activeWorkspaceId: string; activeRequestId: string | null; builderRequest: ApiRequestItem | null } {
  const first = savedRequests.find((request) => request.workspaceId === workspaceId) ?? null;
  return {
    activeWorkspaceId: workspaceId,
    activeRequestId: first?.id ?? null,
    builderRequest: first,
  };
}

// A saved request is new (front of the list, workspace counter +1) or an edit.
export function withSavedRequest(
  lists: WorkspaceLists,
  saved: ApiRequestItem
): Partial<WorkspaceLists> {
  const alreadyListed = lists.savedRequests.some((request) => request.id === saved.id);

  if (alreadyListed) {
    return {
      savedRequests: lists.savedRequests.map((request) =>
        request.id === saved.id ? saved : request
      ),
      // The edit moved nothing, so the counter is just what is loaded now.
      workspaces: lists.workspaces.map((workspace) =>
        workspace.id === saved.workspaceId
          ? { ...workspace, requestCount: requestsIn(lists.savedRequests, saved.workspaceId).length }
          : workspace
      ),
    };
  }

  return {
    savedRequests: [
      saved,
      ...lists.savedRequests.filter((request) => request.id !== saved.id),
    ],
    workspaces: lists.workspaces.map((workspace) =>
      workspace.id === saved.workspaceId
        ? { ...workspace, requestCount: workspace.requestCount + 1 }
        : workspace
    ),
  };
}

// Deleting a request also lowers its workspace counter.
export function withoutRequest(
  lists: WorkspaceLists,
  requestId: string,
  removed: ApiRequestItem | undefined
): Partial<WorkspaceLists> {
  return {
    savedRequests: lists.savedRequests.filter((request) => request.id !== requestId),
    workspaces: removed
      ? lists.workspaces.map((workspace) =>
          workspace.id === removed.workspaceId
            ? { ...workspace, requestCount: Math.max(0, workspace.requestCount - 1) }
            : workspace
        )
      : lists.workspaces,
  };
}

// Deleting a workspace drops its requests and moves the selection to the next one.
export function withoutWorkspace(
  lists: WorkspaceLists,
  workspaceId: string,
  activeWorkspaceId: string
): {
  lists: Partial<WorkspaceLists>;
  activeWorkspaceId: string;
  selectionCleared: boolean;
} {
  const remaining = lists.workspaces.filter((workspace) => workspace.id !== workspaceId);
  const wasActive = activeWorkspaceId === workspaceId;

  return {
    lists: {
      workspaces: remaining,
      savedRequests: lists.savedRequests.filter(
        (request) => request.workspaceId !== workspaceId
      ),
    },
    activeWorkspaceId: wasActive ? remaining[0]?.id ?? '' : activeWorkspaceId,
    selectionCleared: wasActive,
  };
}

// A recent row that no longer exists on the server still opens from its snapshot.
export function requestFromRecent(
  entry: RecentRequest,
  fallbackWorkspaceId: string
): ApiRequestItem {
  return {
    id: entry.id,
    workspaceId: entry.workspaceId || fallbackWorkspaceId,
    name: entry.name,
    method: entry.method,
    url: entry.url,
    params: entry.params ?? [],
    headers: entry.headers ?? [],
    body: entry.body ?? '',
    updatedAt: new Date(entry.openedAt).toISOString(),
  };
}
