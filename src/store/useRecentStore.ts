'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  ApiRequestItem,
  HttpMethod,
  KeyValueRow,
  RecentRequest,
} from '@/types';
import { useAuthStore } from './useAuthStore';

/** How many rows the sidebar shows. More than this is kept for other accounts. */
export const RECENT_LIMIT = 8;
const STORE_CAP = 40;

/** Recents belong to a person, not to the browser: 'guest' when signed out. */
export const GUEST_SCOPE = 'guest';

export interface RecentInput {
  /** Saved request id, when the request exists on the server or in guest storage. */
  id?: string;
  workspaceId?: string;
  name: string;
  method: HttpMethod;
  url: string;
  params?: KeyValueRow[];
  headers?: KeyValueRow[];
  body?: string;
}

interface RecentState {
  items: RecentRequest[];
  /** Record that a request was opened, saved or sent. */
  record: (input: RecentInput) => void;
  remove: (requestId: string) => void;
  removeByWorkspace: (workspaceId: string) => void;
  /** Drop every entry belonging to one account (or the guest). */
  clearScope: (scope?: string) => void;
}

function currentScope(): string {
  return useAuthStore.getState().user?.id ?? GUEST_SCOPE;
}

function entryFrom(input: RecentInput, scope: string): RecentRequest {
  const url = input.url.trim();
  return {
    // Unsaved sends collapse into one row per method + url.
    id: input.id || `recent:${input.method}:${url}`,
    workspaceId: input.workspaceId ?? '',
    userId: scope,
    name: input.name.trim() || 'Untitled Request',
    method: input.method,
    url,
    params: input.params ?? [],
    headers: input.headers ?? [],
    body: input.body ?? '',
    openedAt: Date.now(),
  };
}

/** The new row first, one row per id, and never more than STORE_CAP per scope. */
function withNewestFirst(
  items: RecentRequest[],
  entry: RecentRequest
): RecentRequest[] {
  const rest = items.filter(
    (item) => !(item.userId === entry.userId && item.id === entry.id)
  );
  const seen = new Map<string, number>();

  return [entry, ...rest].filter((item) => {
    const count = (seen.get(item.userId) ?? 0) + 1;
    seen.set(item.userId, count);
    return count <= STORE_CAP;
  });
}

export function recentFromRequest(request: ApiRequestItem): RecentInput {
  return {
    id: request.id,
    workspaceId: request.workspaceId,
    name: request.name,
    method: request.method,
    url: request.url,
    params: request.params,
    headers: request.headers,
    body: request.body,
  };
}

export const useRecentStore = create<RecentState>()(
  persist(
    (set) => ({
      items: [],

      record: (input) => {
        // Nothing worth remembering without a URL.
        if (!input.url.trim()) return;
        const entry = entryFrom(input, currentScope());
        set((state) => ({ items: withNewestFirst(state.items, entry) }));
      },

      remove: (requestId) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== requestId),
        })),

      removeByWorkspace: (workspaceId) =>
        set((state) => ({
          items: state.items.filter((item) => item.workspaceId !== workspaceId),
        })),

      clearScope: (scope) => {
        const target = scope ?? currentScope();
        set((state) => ({
          items: state.items.filter((item) => item.userId !== target),
        }));
      },
    }),
    {
      name: 'apiflow-recent',
      version: 2,
      // Version 1 stored ids only. They cannot open a request any more, and
      // keeping them would show rows that do nothing when clicked.
      migrate: () => ({ items: [] }),
    }
  )
);
