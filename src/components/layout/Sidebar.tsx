'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  PlusSquare,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import { useAuthStore } from '@/store/useAuthStore';
import { ApiFlowLogo } from './ApiFlowLogo';
import { CreateWorkspaceForm } from './CreateWorkspaceForm';
import { SidebarWorkspaces } from './SidebarWorkspaces';
import { SidebarRecentRequests } from './SidebarRecentRequests';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  /** Called when a guest tries to create a workspace. */
  onRequestCreateWorkspace?: () => void;
  isAllWorkspacesActive?: boolean;
}

export function Sidebar({
  mobileOpen,
  onCloseMobile,
  onRequestCreateWorkspace,
  isAllWorkspacesActive = false,
}: SidebarProps) {
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const savedRequests = useWorkspaceStore((state) => state.savedRequests);
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const selectWorkspace = useWorkspaceStore((state) => state.selectWorkspace);
  const createWorkspace = useWorkspaceStore((state) => state.createWorkspace);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const [collapsed, setCollapsed] = useState(false);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({ name: '', description: '' });

  function toggleCreateForm() {
    // Workspaces need an account; a guest is sent to sign in.
    if (!isAuthenticated) {
      onRequestCreateWorkspace?.();
      return;
    }
    setCreating((open) => !open);
  }

  function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.name.trim()) return;

    void createWorkspace(draft.name, draft.description);
    setDraft({ name: '', description: '' });
    setCreating(false);
  }

  const content = (
    <aside
      className={`flex min-h-screen shrink-0 flex-col border-r border-slate-200/80 bg-white/95 transition-[width] duration-150 overflow-hidden dark:border-[#162C52] dark:bg-gradient-to-b dark:from-[#061226] dark:via-[#071733] dark:to-[#091E42] ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      <div className="flex items-center justify-between px-2.5 pt-2.5 pb-1 pb-2.5 border-b border-slate-200/70 dark:border-[#162C52]">
        <Link
          href="/"
          onClick={onCloseMobile}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden"
          title="ApiFlow"
        >
          <ApiFlowLogo variant="mark" height={28} className="!h-7 !w-7" />
        </Link>

        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 lg:inline-flex dark:text-sky-200/75 dark:hover:bg-white/10"
          aria-label="Toggle sidebar width"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 lg:hidden dark:text-sky-200/75 dark:hover:bg-white/10"
          aria-label="Close sidebar"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <nav className="space-y-1 px-2 pt-2">
        <Link
          href="/workspaces"
          onClick={onCloseMobile}
          className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
            isAllWorkspacesActive
              ? 'bg-sky-500/15 text-sky-700 dark:bg-[#132E5C] dark:text-white'
              : 'text-slate-600 hover:bg-slate-100 dark:text-sky-100/80 dark:hover:bg-[#0D244A]'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5 shrink-0 text-sky-500 dark:text-sky-300" />
          {!collapsed && <span>All Workspaces</span>}
        </Link>

        <button
          type="button"
          onClick={toggleCreateForm}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:text-sky-100/80 dark:hover:bg-[#0D244A]"
        >
          <PlusSquare className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-sky-300/75" />
          {!collapsed && <span>Create Workspace</span>}
        </button>

        {!collapsed && creating && isAuthenticated && (
          <CreateWorkspaceForm
            draft={draft}
            onChangeDraft={setDraft}
            onSubmit={handleCreate}
          />
        )}
      </nav>

      {!collapsed && (
        <div className="mt-4 flex-1 overflow-y-auto px-2 pb-4">
          <SidebarWorkspaces
            workspaces={workspaces}
            savedRequests={savedRequests}
            activeWorkspaceId={activeWorkspaceId}
            onSelect={(id) => {
              selectWorkspace(id);
              onCloseMobile();
            }}
          />

          <SidebarRecentRequests onCloseMobile={onCloseMobile} />
        </div>
      )}
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block">{content}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
