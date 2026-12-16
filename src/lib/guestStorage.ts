import type { HttpMethod, KeyValueRow } from '@/types';

/**
 * The guest's copy of their work: one localStorage key, so every write is
 * all-or-nothing. Nothing here knows about the UI; guestStore turns these
 * records into the same shapes the API returns.
 */

const STORAGE_KEY = 'apiflow-guest-v1';

export interface GuestWorkspaceRecord {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  updatedAt: number;
}

export interface GuestRequestRecord {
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

export interface GuestData {
  workspaces: GuestWorkspaceRecord[];
  requests: GuestRequestRecord[];
}

// A fresh object every time: a shared empty literal would let one read's
// pushes leak into the next read of an empty store.
export function emptyGuestData(): GuestData {
  return { workspaces: [], requests: [] };
}

function storageAvailable(): boolean {
  return typeof window !== 'undefined' && !!window.localStorage;
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export function readGuestData(): GuestData {
  if (!storageAvailable()) return emptyGuestData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyGuestData();
    const parsed = JSON.parse(raw) as Partial<GuestData>;
    return {
      workspaces: Array.isArray(parsed.workspaces) ? parsed.workspaces : [],
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
    };
  } catch {
    return emptyGuestData();
  }
}

export function writeGuestData(data: GuestData): void {
  if (!storageAvailable()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Quota or private mode: the session still works, it just won't persist.
  }
}

export function removeGuestData(): void {
  if (!storageAvailable()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to do; the data is unreadable anyway.
  }
}
