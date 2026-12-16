import type { ApiRequestItem, Workspace } from '@/types';
import * as guest from '@/lib/guestStore';
import { authFetch, isUnauthorized } from '@/utils/apiClient';
import { GUEST_SCOPE, recentFromRequest, useRecentStore } from './useRecentStore';
import { DEFAULT_WORKSPACE_DESCRIPTION, signOutLocally } from './workspaceState';

// Workspaces match on their trimmed lowercase name, so signing in twice with the
// same local workspace does not create a second one.
function workspaceKey(name: string): string {
  return name.trim().toLowerCase();
}

// A request is "the same" as one already in the workspace on these three fields.
function fingerprint(request: {
  name: string;
  method: string;
  url: string;
}): string {
  return `${request.name.trim().toLowerCase()}|${request.method}|${request.url.trim()}`;
}

/** The account's workspace for each local one, created where it is missing. */
async function remoteWorkspaceIds(
  authToken: string,
  localWorkspaces: Workspace[]
): Promise<Map<string, string>> {
  const existing = await authFetch<{ workspaces: Workspace[] }>(
    '/api/workspaces',
    authToken
  );
  const byName = new Map<string, Workspace>();
  for (const workspace of existing.workspaces) {
    byName.set(workspaceKey(workspace.name), workspace);
  }

  const ids = new Map<string, string>();
  for (const local of localWorkspaces) {
    const key = workspaceKey(local.name);
    let target = byName.get(key);

    if (!target) {
      const created = await authFetch<{ workspace: Workspace }>(
        '/api/workspaces',
        authToken,
        {
          method: 'POST',
          body: {
            name: local.name,
            description: local.description || DEFAULT_WORKSPACE_DESCRIPTION,
          },
        }
      );
      target = created.workspace;
      byName.set(key, target);
    }

    ids.set(local.id, target.id);
  }

  return ids;
}

/**
 * Copy the guest's requests into their workspaces, skipping any that are
 * already there, so a migration that failed halfway can simply run again.
 */
async function copyRequests(
  authToken: string,
  localRequests: ApiRequestItem[],
  workspaceIds: Map<string, string>
): Promise<ApiRequestItem[]> {
  const siblingsByWorkspace = new Map<string, ApiRequestItem[]>();
  const copied: ApiRequestItem[] = [];

  for (const request of localRequests) {
    const workspaceId = workspaceIds.get(request.workspaceId);
    if (!workspaceId) continue;

    if (!siblingsByWorkspace.has(workspaceId)) {
      const data = await authFetch<{ requests: ApiRequestItem[] }>(
        `/api/workspaces/${workspaceId}/requests`,
        authToken
      );
      siblingsByWorkspace.set(workspaceId, data.requests);
    }

    const siblings = siblingsByWorkspace.get(workspaceId) ?? [];
    if (siblings.some((sibling) => fingerprint(sibling) === fingerprint(request))) {
      continue;
    }

    const saved = await authFetch<{ request: ApiRequestItem }>(
      `/api/workspaces/${workspaceId}/requests`,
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
    copied.push(saved.request);
  }

  return copied;
}

/**
 * Push whatever the guest built up to the account, once, then drop the local
 * copy. On failure the copy stays so the next sign-in can finish the job.
 */
export async function migrateGuestWork(authToken: string): Promise<void> {
  if (!guest.hasGuestData()) return;

  const recents = useRecentStore.getState();

  try {
    const workspaceIds = await remoteWorkspaceIds(
      authToken,
      guest.listWorkspaces().reverse() // oldest first
    );
    const copied = await copyRequests(
      authToken,
      guest.listRequests(),
      workspaceIds
    );

    // Everything landed: the browser copy is no longer needed.
    guest.clearAll();
    recents.clearScope(GUEST_SCOPE);
    copied.forEach((request) => recents.record(recentFromRequest(request)));
  } catch (error) {
    if (isUnauthorized(error)) signOutLocally();
    throw error;
  }
}
