'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { AuthPromptModal } from '@/components/layout/AuthPromptModal';
import { RequestBuilder } from '@/components/request/RequestBuilder';
import { SavedRequestChips } from '@/components/request/SavedRequestChips';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useAuthPrompt } from '@/hooks/useAuthPrompt';

interface WorkspaceDetailClientProps {
  workspaceId: string;
}

export function WorkspaceDetailClient({
  workspaceId,
}: WorkspaceDetailClientProps) {
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const savedRequests = useWorkspaceStore((state) => state.savedRequests);
  const activeRequestId = useWorkspaceStore((state) => state.activeRequestId);
  const builderRequest = useWorkspaceStore((state) => state.builderRequest);
  const builderKey = useWorkspaceStore((state) => state.builderKey);
  const newRequestSignal = useWorkspaceStore((state) => state.newRequestSignal);
  const selectRequest = useWorkspaceStore((state) => state.selectRequest);
  const startNewRequest = useWorkspaceStore((state) => state.startNewRequest);
  const saveOrUpdateRequest = useWorkspaceStore((state) => state.saveOrUpdateRequest);
  const deleteRequest = useWorkspaceStore((state) => state.deleteRequest);
  const hydrate = useWorkspaceStore((state) => state.hydrate);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const authPrompt = useAuthPrompt('create and manage workspaces');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void (async () => {
      await hydrate();

      // The URL names the workspace; make the store agree with it.
      const state = useWorkspaceStore.getState();
      const known = state.workspaces.some((workspace) => workspace.id === workspaceId);
      if (known && state.activeWorkspaceId !== workspaceId) {
        state.selectWorkspace(workspaceId);
      }
      setReady(true);
    })();
  }, [hydrate, isAuthenticated, workspaceId]);

  const workspace = workspaces.find((item) => item.id === workspaceId);
  const workspaceRequests = savedRequests.filter(
    (request) => request.workspaceId === workspaceId
  );

  return (
    <div className="flex min-h-screen">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onRequestCreateWorkspace={() => authPrompt.open()}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          breadcrumbLabel={workspace?.name || 'Workspace'}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex min-w-0 flex-1 flex-col gap-3 p-4 sm:p-6">
          {!ready ? (
            <p className="text-xs text-slate-400">Loading workspace...</p>
          ) : !workspace ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-[#1E2D4A] dark:bg-[#0B172E]">
              <p className="text-sm font-semibold">This workspace is not here.</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                It may have been deleted, or it belongs to another account.
              </p>
              <Link
                href="/workspaces"
                className="mt-3 inline-flex rounded-lg bg-[#0EA5E9] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0284C7]"
              >
                Back to workspaces
              </Link>
            </div>
          ) : (
            <>
              <SavedRequestChips
                requests={workspaceRequests}
                activeRequestId={activeRequestId}
                onSelect={selectRequest}
                onCreate={startNewRequest}
                onDelete={(id) => void deleteRequest(id)}
              />

              <RequestBuilder
                initialRequest={builderRequest}
                builderKey={builderKey}
                newRequestSignal={newRequestSignal}
                workspaceId={workspaceId}
                onSaveRequest={saveOrUpdateRequest}
              />
            </>
          )}
        </main>
      </div>

      <AuthPromptModal
        isOpen={authPrompt.isOpen}
        actionText={authPrompt.actionText}
        onClose={authPrompt.close}
      />
    </div>
  );
}
