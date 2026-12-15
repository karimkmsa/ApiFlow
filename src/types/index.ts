export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type ResponseStatePreset = '200' | '400' | '401' | '404' | '500';

export type ThemeMode = 'light' | 'dark';

export interface KeyValueRow {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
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