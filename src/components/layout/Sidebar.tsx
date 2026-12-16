'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  PlusSquare,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import { useAuthStore } from '@/store/useAuthStore';
import {
  GUEST_SCOPE,
  RECENT_LIMIT,
  useRecentStore,
} from '@/store/useRecentStore';
import { HttpMethod, Workspace } from '@/types';
import { ApiFlowLogo } from './ApiFlowLogo';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  /** Called when a guest tries to create a workspace. */
  onRequestCreateWorkspace?: () => void;
  isAllWorkspacesActive?: boolean;
}

const METHOD_COLOR: Record<HttpMethod, string> = {
  GET: 'text-emerald-400',
  POST: 'text-amber-400',
  PUT: 'text-sky-400',
  PATCH: 'text-violet-400',
  DELETE: 'text-rose-400',
};

export function Sidebar({
  mobileOpen,
  onCloseMobile,
  onRequestCreateWorkspace,
  isAllWorkspacesActive = false,
}: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const {
    workspaces,
    savedRequests,
    activeWorkspaceId,
    selectWorkspace,
    openRecent,
    createWorkspace,
  } = useWorkspaceStore();
  const { user, isAuthenticated } = useAuthStore();

  const recentItems = useRecentStore((s) => s.items);
  // Recents belong to one person: the account, or the guest of this browser.
  const scope = user?.id ?? GUEST_SCOPE;
  const recent = recentItems
    .filter((i) => i.userId === scope)
    .slice(0, RECENT_LIMIT);

  const [collapsed, setCollapsed] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (!isAuthenticated) {
      onRequestCreateWorkspace?.();
      setCreating(false);
      return;
    }
    void createWorkspace(name, description);
    setName('');
    setDescription('');
    setCreating(false);
  };

  // Guest work is saved in this browser, so counting it works the same way.
  const requestCount = (workspace: Workspace) => {
    const local = savedRequests.filter((r) => r.workspaceId === workspace.id).length;
    return local > 0 ? local : workspace.requestCount;
  };

  const handleOpenRecent = async (id: string, workspaceId: string) => {
    const item = recentItems.find((entry) => entry.id === id);
    if (!item) return;

    onCloseMobile();
    await openRecent(item);

    if (workspaceId && pathname !== `/workspaces/${workspaceId}`) {
      router.push(`/workspaces/${workspaceId}`);
    }
  };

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
          onClick={() => setCollapsed((c) => !c)}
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
          onClick={() => {
            // Workspaces need an account; a guest is sent to sign in.
            if (!isAuthenticated) {
              onRequestCreateWorkspace?.();
              return;
            }
            setCreating((v) => !v);
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:text-sky-100/80 dark:hover:bg-[#0D244A]"
        >
          <PlusSquare className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-sky-300/75" />
          {!collapsed && <span>Create Workspace</span>}
        </button>

        {!collapsed && creating && isAuthenticated && (
          <form
            onSubmit={handleCreate}
            className="mt-1.5 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-[#1E3B6B] dark:bg-[#061329]"
          >
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Workspace name"
              className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px] outline-none dark:border-[#1E3B6B] dark:bg-[#0A1F40]"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description"
              className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px] outline-none dark:border-[#1E3B6B] dark:bg-[#0A1F40]"
            />
            <button
              type="submit"
              className="w-full rounded bg-[#0EA5E9] py-1 text-[11px] font-semibold text-white hover:bg-[#0284C7]"
            >
              Add Workspace
            </button>
          </form>
        )}
      </nav>

      {!collapsed && (
        <div className="mt-4 flex-1 overflow-y-auto px-2 pb-4">
          <div className="mb-1.5 flex items-center justify-between px-2.5">
            <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase dark:text-sky-200/50">
              Workspaces
            </span>
            <span className="text-[10px] font-medium text-slate-400 dark:text-sky-200/50">
              {workspaces.length}
            </span>
          </div>

          <ul className="space-y-0.5">
            {workspaces.map((ws) => {
              const isSelected = activeWorkspaceId === ws.id;
              return (
                <li key={ws.id}>
                  <Link
                    href={`/workspaces/${ws.id}`}
                    onClick={() => {
                      selectWorkspace(ws.id);
                      onCloseMobile();
                    }}
                    className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                      isSelected
                        ? 'bg-sky-500/15 font-medium text-sky-700 dark:bg-[#122D59] dark:text-white'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-sky-100/80 dark:hover:bg-[#0D244A]'
                    }`}
                  >
                    <span className="truncate">{ws.name}</span>
                    <span className="ml-2 font-mono text-[10px] text-slate-400 dark:text-sky-200/55">
                      {requestCount(ws)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-6 border-t border-slate-200/70 pt-3.5 dark:border-[#162C52]">
            <p className="mb-2 px-2.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase dark:text-sky-200/50">
              Recent Requests
            </p>
            {recent.length === 0 ? (
              <p className="px-2.5 text-[11px] text-slate-400 dark:text-sky-200/45">
                Requests you send or save will show up here.
              </p>
            ) : (
              <ul className="space-y-0.5 text-[11px]">
                {recent.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => void handleOpenRecent(item.id, item.workspaceId)}
                      title={`${item.method} ${item.url}`}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-slate-600 transition hover:bg-slate-100 dark:text-sky-100/80 dark:hover:bg-[#0D244A]"
                    >
                      <span
                        className={`w-9 shrink-0 font-mono text-[9px] font-bold ${METHOD_COLOR[item.method]}`}
                      >
                        {item.method}
                      </span>
                      <span className="truncate">{item.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block">{content}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
