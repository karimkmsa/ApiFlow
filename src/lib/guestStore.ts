import { formatRelative } from '@/lib/serialize';
import {
  emptyGuestData,
  newId,
  readGuestData,
  removeGuestData,
  writeGuestData,
  type GuestRequestRecord,
  type GuestWorkspaceRecord,
} from '@/lib/guestStorage';
import type {
  ApiRequestItem,
  HttpMethod,
  KeyValueRow,
  Workspace,
} from '@/types';

/**
 * The guest's work, kept in localStorage so it survives a browser restart.
 *
 * This is a plain repository, not a second copy of the workspace store: the
 * store branches on the token and calls into here for the no-token path.
 */

/** Guests cannot create workspaces, so every request they save lands here. */
const DEFAULT_WORKSPACE_NAME = 'My Requests';
const DEFAULT_WORKSPACE_DESCRIPTION = 'Requests saved in this browser.';

export interface GuestSaveInput {
  id?: string;
  workspaceId: string;
  name: string;
  method: HttpMethod;
  url: string;
  params: KeyValueRow[];
  headers: KeyValueRow[];
  body: string;
}

function toWorkspace(
  record: GuestWorkspaceRecord,
  requestCount: number
): Workspace {
  return {
    id: record.id,
    name: record.name,
    description: record.description,
    requestCount,
    updatedAt: formatRelative(new Date(record.updatedAt)),
  };
}

function toRequest(record: GuestRequestRecord): ApiRequestItem {
  return {
    id: record.id,
    workspaceId: record.workspaceId,
    name: record.name,
    method: record.method,
    url: record.url,
    params: record.params ?? [],
    headers: record.headers ?? [],
    body: record.body ?? '',
    updatedAt: formatRelative(new Date(record.updatedAt)),
  };
}

function countRequests(workspaceId: string): number {
  return readGuestData().requests.filter((r) => r.workspaceId === workspaceId)
    .length;
}

// Oldest first, so a migration creates workspaces in the order they were made.
export function listWorkspaces(): Workspace[] {
  const data = readGuestData();
  return [...data.workspaces]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((workspace) => toWorkspace(workspace, countRequests(workspace.id)));
}

/** Newest first, the same order the API returns. */
export function listRequests(workspaceId?: string): ApiRequestItem[] {
  const data = readGuestData();
  return [...data.requests]
    .filter((request) => (workspaceId ? request.workspaceId === workspaceId : true))
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map(toRequest);
}

export function findWorkspaceByName(name: string): Workspace | null {
  const key = name.trim().toLowerCase();
  const match = readGuestData().workspaces.find(
    (workspace) => workspace.name.trim().toLowerCase() === key
  );
  return match ? toWorkspace(match, countRequests(match.id)) : null;
}

export function findRequest(id: string): ApiRequestItem | null {
  const match = readGuestData().requests.find((request) => request.id === id);
  return match ? toRequest(match) : null;
}

export function hasGuestData(): boolean {
  const data = readGuestData();
  return data.workspaces.length > 0 || data.requests.length > 0;
}

/** The guest's one bucket, created the first time they save something. */
export function ensureDefaultWorkspace(): Workspace {
  const existing = findWorkspaceByName(DEFAULT_WORKSPACE_NAME);
  if (existing) return existing;

  const data = readGuestData();
  const now = Date.now();
  const record: GuestWorkspaceRecord = {
    id: newId('local-ws'),
    name: DEFAULT_WORKSPACE_NAME,
    description: DEFAULT_WORKSPACE_DESCRIPTION,
    createdAt: now,
    updatedAt: now,
  };
  data.workspaces.push(record);
  writeGuestData(data);
  return toWorkspace(record, 0);
}

export function deleteWorkspace(id: string): void {
  const data = readGuestData();
  writeGuestData({
    workspaces: data.workspaces.filter((workspace) => workspace.id !== id),
    // No orphans, same as the API: the workspace's requests go with it.
    requests: data.requests.filter((request) => request.workspaceId !== id),
  });
}

export function saveRequest(input: GuestSaveInput): ApiRequestItem {
  const data = readGuestData();
  const now = Date.now();
  const existing = input.id
    ? data.requests.find((request) => request.id === input.id)
    : undefined;

  const record: GuestRequestRecord = {
    id: existing ? existing.id : newId('local-rq'),
    workspaceId: input.workspaceId,
    name: input.name.trim() || 'Untitled Request',
    method: input.method,
    url: input.url.trim(),
    params: input.params,
    headers: input.headers,
    body: input.body,
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now,
  };

  writeGuestData({
    workspaces: data.workspaces.map((workspace) =>
      workspace.id === record.workspaceId
        ? { ...workspace, updatedAt: now }
        : workspace
    ),
    requests: existing
      ? data.requests.map((request) =>
          request.id === record.id ? record : request
        )
      : [record, ...data.requests],
  });

  return toRequest(record);
}

export function deleteRequest(id: string): void {
  const data = readGuestData();
  const target = data.requests.find((request) => request.id === id);
  const now = Date.now();
  writeGuestData({
    workspaces: data.workspaces.map((workspace) =>
      target && workspace.id === target.workspaceId
        ? { ...workspace, updatedAt: now }
        : workspace
    ),
    requests: data.requests.filter((request) => request.id !== id),
  });
}

export function clearAll(): void {
  removeGuestData();
}

export { emptyGuestData };
