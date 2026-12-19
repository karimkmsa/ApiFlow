import type { Types } from 'mongoose';
import type { ApiRequestItem, UserProfile, Workspace } from '@/types';
import type { HttpMethod, KeyValueAttrs } from '@/models/ApiRequest';

// Structural types, so they accept .lean() results without fighting mongoose types.
export type UserLike = { _id: Types.ObjectId; name: string; email: string };

export type WorkspaceLike = {
  _id: Types.ObjectId;
  name: string;
  description: string;
  updatedAt: Date;
};

export type ApiRequestLike = {
  _id: Types.ObjectId;
  workspace: Types.ObjectId;
  name: string;
  method: HttpMethod;
  url: string;
  params: KeyValueAttrs[];
  headers: KeyValueAttrs[];
  body: string;
  updatedAt: Date;
};

// The UI renders updatedAt as text ("Updated 2h ago"), so the API returns text.
export function formatRelative(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  const minutes = Math.floor((Date.now() - date.getTime()) / 60_000);

  if (minutes < 1) return 'Updated just now';
  if (minutes < 60) return `Updated ${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Updated ${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `Updated ${days}d ago`;

  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `Updated ${weeks}w ago`;

  return `Updated ${date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  })}`;
}

export function toUserProfile(user: UserLike): UserProfile {
  return { id: user._id.toString(), name: user.name, email: user.email };
}

export function toWorkspace(doc: WorkspaceLike, requestCount: number): Workspace {
  return {
    id: doc._id.toString(),
    name: doc.name,
    description: doc.description,
    requestCount,
    updatedAt: formatRelative(doc.updatedAt),
  };
}

export function toApiRequestItem(doc: ApiRequestLike): ApiRequestItem {
  return {
    id: doc._id.toString(),
    workspaceId: doc.workspace.toString(),
    name: doc.name,
    method: doc.method,
    url: doc.url,
    params: (doc.params ?? []).map((row) => ({
      id: row.id,
      key: row.key,
      value: row.value,
      enabled: row.enabled,
    })),
    headers: (doc.headers ?? []).map((row) => ({
      id: row.id,
      key: row.key,
      value: row.value,
      enabled: row.enabled,
    })),
    body: doc.body,
    updatedAt: formatRelative(doc.updatedAt),
  };
}