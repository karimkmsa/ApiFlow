'use client';

import Link from 'next/link';

interface WorkspaceEmptyStateProps {
  hasWorkspaces: boolean;
  isAuthenticated: boolean;
}

// What the grid says when there is nothing to show: no workspaces, or no match.
export function WorkspaceEmptyState({
  hasWorkspaces,
  isAuthenticated,
}: WorkspaceEmptyStateProps) {
  return (
    <div className="rounded-2xl bg-white/85 p-8 text-center dark:bg-[#0C254F]/80">
      <p className="text-sm font-semibold text-slate-800 dark:text-white">
        {hasWorkspaces ? 'Nothing matches that search' : 'No workspaces yet'}
      </p>

      <p className="mt-1 text-xs text-slate-500 dark:text-sky-200/70">
        {hasWorkspaces
          ? 'Try a different name.'
          : isAuthenticated
            ? 'Create one, or just build a request and press Save: a workspace is made for it.'
            : 'As a guest you can build and save requests; they go into My Requests in this browser. Sign in to create and manage workspaces.'}
      </p>

      {!hasWorkspaces && !isAuthenticated && (
        <Link
          href="/login"
          className="mt-3 inline-flex rounded-lg bg-[#0EA5E9] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0284C7]"
        >
          Sign in
        </Link>
      )}
    </div>
  );
}
