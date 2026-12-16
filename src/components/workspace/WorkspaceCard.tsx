'use client';

import Link from 'next/link';
import { MoreVertical, Trash2 } from 'lucide-react';
import { Workspace } from '@/types';

interface WorkspaceCardProps {
  workspace: Workspace;
  requestCount: number;
  canDelete: boolean;
  onOpen: () => void;
  onDelete: () => void;
}

// One card in the workspaces grid.
export function WorkspaceCard({
  workspace,
  requestCount,
  canDelete,
  onOpen,
  onDelete,
}: WorkspaceCardProps) {
  return (
    <div className="flex flex-col justify-between rounded-2xl bg-white/85 p-5 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:bg-white dark:bg-gradient-to-br dark:from-[#0C254F]/90 dark:to-[#113166]/90 dark:hover:from-[#0F2C5C] dark:hover:to-[#153B7A]">
      <div>
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/workspaces/${workspace.id}`}
            onClick={onOpen}
            className="text-base font-bold text-slate-900 transition hover:text-sky-600 dark:text-white dark:hover:text-sky-300"
          >
            {workspace.name}
          </Link>

          <div className="flex items-center gap-1">
            {canDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-500"
                title="Delete workspace"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}

            <span className="p-1.5 text-slate-400 dark:text-sky-200/60">
              <MoreVertical className="h-4 w-4" />
            </span>
          </div>
        </div>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-sky-100/75">
          {workspace.description}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between pt-3 text-xs">
        <span className="text-slate-500 dark:text-sky-200/65">
          {requestCount} requests
        </span>

        <span className="text-slate-400 dark:text-sky-200/50">
          {workspace.updatedAt}
        </span>

        <Link
          href={`/workspaces/${workspace.id}`}
          onClick={onOpen}
          className="font-semibold text-sky-600 transition hover:underline dark:text-sky-300"
        >
          Open Workspace
        </Link>
      </div>
    </div>
  );
}
