import { formatRelative } from '@/lib/serialize';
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
 * Everything lives under one key so a write is all-or-nothing.
 */

const STORAGE_KEY = 'apiflow-guest-v1';

interface GuestWorkspaceRecord {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  updatedAt: number;
}

interface GuestRequestRecord {
  id: string;
  workspaceId: string;
  name: string;
  method: HttpMethod;
  url: string;
  params: KeyValueRow[];
  headers: KeyValueRow[];
  body: string;
  createdAt: number;
  updatedAt: number;
}

interface GuestData {
  workspaces: GuestWorkspaceRecord[];
  requests: GuestRequestRecord[];
}

// A fresh object every time: a shared empty literal would let one read's
// pushes leak into the next read of an empty store.
function empty(): GuestData {
  return { workspaces: [], requests: [] };
}

function available(): boolean {
  return typeof window !== 'undefined' && !!window.localStorage;
}

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function read(): GuestData {
  if (!available()) return empty();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw) as Partial<GuestData>;
    return {
      workspaces: Array.isArray(parsed.workspaces) ? parsed.workspaces : [],
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
    };
  } catch {
    return empty();
  }
}

function write(data: GuestData): void {
  if (!available()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Quota or private mode: the session still works, it just won't persist.
  }
}

function toWorkspace(record: GuestWorkspaceRecord, requestCount: number): Workspace {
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

export function hasGuestData(): boolean {
  const data = read();
  return data.workspaces.length > 0 || data.requests.length > 0;
}

export function countRequests(workspaceId: string): number {
  return read().requests.filter((r) => r.workspaceId === workspaceId).length;
}

/** Newest first, same order the API returns. */
export function listWorkspaces(): Workspace[] {
  const data = read();
  return [...data.workspaces]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((ws) => toWorkspace(ws, countRequests(ws.id)));
}

export function listRequests(workspaceId?: string): ApiRequestItem[] {
  const data = read();
  return [...data.requests]
    .filter((r) => (workspaceId ? r.workspaceId === workspaceId : true))
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map(toRequest);
}

export function findWorkspaceByName(name: string): Workspace | null {
  const key = name.trim().toLowerCase();
  const match = read().workspaces.find((w) => w.name.trim().toLowerCase() === key);
  return match ? toWorkspace(match, countRequests(match.id)) : null;
}

export function findRequest(id: string): ApiRequestItem | null {
  const match = read().requests.find((r) => r.id === id);
  return match ? toRequest(match) : null;
}

/**
 * The guest's one bucket. Guests cannot create or manage workspaces, so every
 * request they save lands here; it appears the first time they save something.
 */
export const DEFAULT_WORKSPACE_NAME = 'My Requests';

export function ensureDefaultWorkspace(): Workspace {
  const existing = findWorkspaceByName(DEFAULT_WORKSPACE_NAME);
  if (existing) return existing;

  const data = read();
  const now = Date.now();
  const record: GuestWorkspaceRecord = {
    id: newId('local-ws'),
    name: DEFAULT_WORKSPACE_NAME,
    description: 'Requests saved in this browser.',
    createdAt: now,
    updatedAt: now,
  };
  data.workspaces.push(record);
  write(data);
  return toWorkspace(record, 0);
}

export function createWorkspace(name: string, description: string): Workspace {
  const data = read();
  const now = Date.now();
  const record: GuestWorkspaceRecord = {
    id: newId('local-ws'),
    name: name.trim() || 'Untitled Workspace',
    description: description.trim(),
    createdAt: now,
    updatedAt: now,
  };
  data.workspaces.push(record);
  write(data);
  return toWorkspace(record, 0);
}

export function deleteWorkspace(id: string): void {
  const data = read();
  write({
    workspaces: data.workspaces.filter((w) => w.id !== id),
    // No orphans, same as the API: the workspace's requests go with it.
    requests: data.requests.filter((r) => r.workspaceId !== id),
  });
}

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

export function saveRequest(input: GuestSaveInput): ApiRequestItem {
  const data = read();
  const now = Date.now();
  const existing = input.id
    ? data.requests.find((r) => r.id === input.id)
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

  const requests = existing
    ? data.requests.map((r) => (r.id === record.id ? record : r))
    : [record, ...data.requests];

  write({
    workspaces: data.workspaces.map((w) =>
      w.id === record.workspaceId ? { ...w, updatedAt: now } : w
    ),
    requests,
  });

  return toRequest(record);
}

export function deleteRequest(id: string): void {
  const data = read();
  const target = data.requests.find((r) => r.id === id);
  const now = Date.now();
  write({
    workspaces: data.workspaces.map((w) =>
      target && w.id === target.workspaceId ? { ...w, updatedAt: now } : w
    ),
    requests: data.requests.filter((r) => r.id !== id),
  });
}

export function clearAll(): void {
  if (!available()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to do; the data is unreadable anyway.
  }
}
