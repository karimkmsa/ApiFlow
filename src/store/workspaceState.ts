import type {
  ApiRequestItem,
  RecentRequest,
  SaveRequestPayload,
  Workspace,
} from '@/types';
import { useAuthStore } from './useAuthStore';

/** Where a request goes when the user has not picked a workspace yet. */
export const DEFAULT_WORKSPACE_NAME = 'My Requests';
export const DEFAULT_WORKSPACE_DESCRIPTION =
  'Requests saved from the request builder.';

export interface RefreshOptions {
  /** Keep whatever is in the builder (used when opening a recent request). */
  keepBuilder?: boolean;
}

export interface WorkspaceState {
  workspaces: Workspace[];
  savedRequests: ApiRequestItem[];
  activeWorkspaceId: string;
  activeRequestId: string | null;
  /** Exactly what the builder should show; null means "leave the fields alone". */
  builderRequest: ApiRequestItem | null;
  /** Bumped on every explicit selection so re-opening the same request reloads it. */
  builderKey: number;
  /** Bumped only by "New request", which is the one thing that clears the fields. */
  newRequestSignal: number;
  isGuest: boolean;
  isLoading: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  fetchWorkspaces: () => Promise<void>;
  fetchRequests: (workspaceId: string, options?: RefreshOptions) => Promise<void>;
  selectWorkspace: (id: string) => void;
  selectRequest: (id: string) => void;
  startNewRequest: () => void;
  openRecent: (entry: RecentRequest) => Promise<void>;
  createWorkspace: (
    name: string,
    description: string,
    activate?: boolean
  ) => Promise<Workspace | null>;
  deleteWorkspace: (id: string) => Promise<void>;
  saveOrUpdateRequest: (
    payload: SaveRequestPayload
  ) => Promise<ApiRequestItem | null>;
  deleteRequest: (id: string) => Promise<void>;
  reset: () => void;
  /** Reload the guest's browser copy into state. */
  loadGuest: (keepBuilder?: boolean) => void;
  clearError: () => void;
}

/** What a zustand action may change, and how it reads the rest. */
export type SetWorkspaceState = (
  partial:
    | Partial<WorkspaceState>
    | ((state: WorkspaceState) => Partial<WorkspaceState>)
) => void;
export type GetWorkspaceState = () => WorkspaceState;

/** The token every account call needs; null means the guest path. */
export function token(): string | null {
  return useAuthStore.getState().token;
}

/** The saved token is no longer good: drop it and fall back to guest mode. */
export function signOutLocally(): void {
  useAuthStore.setState({ user: null, token: null, isAuthenticated: false });
}
