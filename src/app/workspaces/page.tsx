'use client';

import { useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { AuthPromptModal } from '@/components/layout/AuthPromptModal';
import { WorkspaceCard } from '@/components/workspace/WorkspaceCard';
import { WorkspaceEmptyState } from '@/components/workspace/WorkspaceEmptyState';
import { CreateWorkspaceModal } from '@/components/workspace/CreateWorkspaceModal';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useAuthPrompt } from '@/hooks/useAuthPrompt';

export default function WorkspacesPage() {
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const savedRequests = useWorkspaceStore((state) => state.savedRequests);
  const selectWorkspace = useWorkspaceStore((state) => state.selectWorkspace);
  const createWorkspace = useWorkspaceStore((state) => state.createWorkspace);
  const deleteWorkspace = useWorkspaceStore((state) => state.deleteWorkspace);
  const hydrate = useWorkspaceStore((state) => state.hydrate);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const authPrompt = useAuthPrompt('create and manage workspaces');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    void hydrate().then(() => setReady(true));
  }, [hydrate, isAuthenticated]);

  const visibleWorkspaces = workspaces.filter(
    (workspace) =>
      workspace.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      workspace.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // The loaded count wins; the server's count covers workspaces not opened yet.
  function countRequests(workspaceId: string, fallback: number): number {
    const loaded = savedRequests.filter(
      (request) => request.workspaceId === workspaceId
    ).length;
    return loaded > 0 ? loaded : fallback;
  }

  // Creating and deleting workspaces needs an account.
  function openCreateForm() {
    if (!isAuthenticated) {
      authPrompt.open();
      return;
    }
    setModalOpen(true);
  }

  function submitCreate() {
    if (!name.trim()) return;

    void createWorkspace(name, description);
    setName('');
    setDescription('');
    setModalOpen(false);
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onRequestCreateWorkspace={openCreateForm}
        isAllWorkspacesActive={true}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          breadcrumbLabel="Workspaces > All Workspaces"
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 bg-gradient-to-br from-[#F4F7FB] via-[#EDF2F9] to-[#E3ECF8] p-6 sm:p-8 dark:bg-gradient-to-br dark:from-[#061124] dark:via-[#091E42] dark:to-[#0E2C5E]">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                  Workspaces
                </h1>

                <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-sky-200/70">
                  Organize your API endpoints, headers, and request payloads by
                  project.
                </p>
              </div>

<<<<<<< HEAD
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-400 dark:text-sky-200/60">
=======
              <div className="flex flex-wrap items-center gap-3">
                <span className="whitespace-nowrap text-xs text-slate-400 dark:text-sky-200/60">
>>>>>>> origin/responsive
                  Showing {visibleWorkspaces.length} workspaces
                </span>

                <button
                  type="button"
                  onClick={openCreateForm}
<<<<<<< HEAD
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
=======
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 sm:w-auto"
>>>>>>> origin/responsive
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Workspace</span>
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-sky-200/55" />

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search workspaces..."
                className="w-full rounded-2xl bg-white/85 py-3 pr-4 pl-11 text-xs text-slate-800 shadow-xs outline-none transition focus:bg-white dark:bg-white/7 dark:text-white dark:placeholder:text-sky-200/45 dark:focus:bg-white/10"
              />
            </div>

            {visibleWorkspaces.length === 0 && !ready ? null : visibleWorkspaces.length === 0 ? (
              <WorkspaceEmptyState
                hasWorkspaces={workspaces.length > 0}
                isAuthenticated={isAuthenticated}
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleWorkspaces.map((workspace) => (
                  <WorkspaceCard
                    key={workspace.id}
                    workspace={workspace}
                    requestCount={countRequests(workspace.id, workspace.requestCount)}
                    canDelete={isAuthenticated}
                    onOpen={() => selectWorkspace(workspace.id)}
                    onDelete={() => void deleteWorkspace(workspace.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      <AuthPromptModal
        isOpen={authPrompt.isOpen}
        actionText={authPrompt.actionText}
        onClose={authPrompt.close}
      />

      {modalOpen && (
        <CreateWorkspaceModal
          name={name}
          description={description}
          onChangeName={setName}
          onChangeDescription={setDescription}
          onClose={() => setModalOpen(false)}
          onSubmit={submitCreate}
        />
      )}
    </div>
  );
}
