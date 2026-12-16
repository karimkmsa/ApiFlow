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
const MAX_RECENT = 8;
const STORE_CAP = 40;

/** Recents belong to a person, not to the browser: 'guest' when signed out. */
export const GUEST_SCOPE = 'guest';

export function recentScope(): string {
  return useAuthStore.getState().user?.id ?? GUEST_SCOPE;
}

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
  removeMany: (requestIds: string[]) => void;
  removeByWorkspace: (workspaceId: string) => void;
  /** Drop every entry belonging to one account (or the guest). */
  clearScope: (scope?: string) => void;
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
        const scope = recentScope();
        const entry = entryFrom(input, scope);

        set((state) => {
          const rest = state.items.filter(
            (i) => !(i.userId === scope && i.id === entry.id)
          );
          const seen = new Map<string, number>();
          const capped = [entry, ...rest].filter((item) => {
            const count = (seen.get(item.userId) ?? 0) + 1;
            seen.set(item.userId, count);
            return count <= STORE_CAP;
          });
          return { items: capped };
        });
      },

      remove: (requestId) =>
        set((state) => ({ items: state.items.filter((i) => i.id !== requestId) })),

      removeMany: (requestIds) =>
        set((state) => ({
          items: state.items.filter((i) => !requestIds.includes(i.id)),
        })),

      removeByWorkspace: (workspaceId) =>
        set((state) => ({
          items: state.items.filter((i) => i.workspaceId !== workspaceId),
        })),

      clearScope: (scope) => {
        const target = scope ?? recentScope();
        set((state) => ({
          items: state.items.filter((i) => i.userId !== target),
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

export const RECENT_LIMIT = MAX_RECENT;
