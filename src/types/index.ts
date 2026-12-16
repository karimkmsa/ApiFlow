export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type ResponseStatePreset = '200' | '400' | '401' | '404' | '500';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface KeyValueRow {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

/**
 * One entry in the Recent Requests list.
 *
 * It carries a full snapshot of the request, not just its id, so a request that
 * was sent but never saved (or that was deleted afterwards) can still be opened
 * and re-sent. `id` is the saved request's id when there is one, otherwise a
 * stable key derived from method + url so repeat sends collapse into one row.
 */
export interface RecentRequest {
  id: string;
  workspaceId: string;
  /** Account id, or 'guest' when nobody is signed in. */
  userId: string;
  name: string;
  method: HttpMethod;
  url: string;
  params: KeyValueRow[];
  headers: KeyValueRow[];
  body: string;
  openedAt: number;
}

export interface ApiRequestItem {
  id: string;
  workspaceId: string;
  name: string;
  method: HttpMethod;
  url: string;
  params: KeyValueRow[];
  headers: KeyValueRow[];
  body: string;
  updatedAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  description: string;
  requestCount: number;
  updatedAt: string;
}

export interface ApiResponseData {
  status: number;
  statusText: string;
  timeMs: number;
  sizeLabel: string;
  body: string;
  isError?: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
}

/** What the request builder hands to the store when the user hits Save. */
export interface SaveRequestPayload {
  id?: string;
  workspaceId: string;
  name: string;
  method: HttpMethod;
  url: string;
  params: KeyValueRow[];
  headers: KeyValueRow[];
  body: string;
  /** When set, a workspace with this name is created and the request goes into it. */
  createWorkspaceName?: string;
}
