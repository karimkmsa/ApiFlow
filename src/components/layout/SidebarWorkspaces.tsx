'use client';

import Link from 'next/link';
import { ApiRequestItem, Workspace } from '@/types';

interface SidebarWorkspacesProps {
  workspaces: Workspace[];
  savedRequests: ApiRequestItem[];
  activeWorkspaceId: string;
  onSelect: (id: string) => void;
}

// The number beside a workspace: what is loaded now, else the count from the API.
function requestCount(
  workspace: Workspace,
  savedRequests: ApiRequestItem[]
): number {
  const loaded = savedRequests.filter(
    (request) => request.workspaceId === workspace.id
  ).length;
  return loaded > 0 ? loaded : workspace.requestCount;
}

export function SidebarWorkspaces({
  workspaces,
  savedRequests,
  activeWorkspaceId,
  onSelect,
}: SidebarWorkspacesProps) {
  return (
    <>
      <div className="mb-1.5 flex items-center justify-between px-2.5">
        <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase dark:text-sky-200/50">
          Workspaces
        </span>
        <span className="text-[10px] font-medium text-slate-400 dark:text-sky-200/50">
          {workspaces.length}
        </span>
      </div>

      <ul className="space-y-0.5">
        {workspaces.map((workspace) => (
          <li key={workspace.id}>
            <Link
              href={`/workspaces/${workspace.id}`}
              onClick={() => onSelect(workspace.id)}
              className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                activeWorkspaceId === workspace.id
                  ? 'bg-sky-500/15 font-medium text-sky-700 dark:bg-[#122D59] dark:text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-sky-100/80 dark:hover:bg-[#0D244A]'
              }`}
            >
              <span className="truncate">{workspace.name}</span>
              <span className="ml-2 font-mono text-[10px] text-slate-400 dark:text-sky-200/55">
                {requestCount(workspace, savedRequests)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
