'use client';

import { useEffect, useState } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { AuthPromptModal } from '@/components/layout/AuthPromptModal';
import { RequestBuilder } from '@/components/request/RequestBuilder';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useAuthPrompt } from '@/hooks/useAuthPrompt';

export default function HomePage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const authPrompt = useAuthPrompt('create and manage workspaces');

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const builderRequest = useWorkspaceStore((state) => state.builderRequest);
  const builderKey = useWorkspaceStore((state) => state.builderKey);
  const newRequestSignal = useWorkspaceStore((state) => state.newRequestSignal);
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const saveOrUpdateRequest = useWorkspaceStore((state) => state.saveOrUpdateRequest);
  const hydrate = useWorkspaceStore((state) => state.hydrate);

  // Guest or signed in, this loads the right set of workspaces and requests.
  useEffect(() => {
    void hydrate();
  }, [hydrate, isAuthenticated]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        breadcrumbLabel={builderRequest?.name || 'API Request Tester'}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />

      <div className="flex min-w-0 flex-1">
        <Sidebar
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onRequestCreateWorkspace={() => authPrompt.open()}
        />

        <main className="flex min-w-0 flex-1 flex-col p-4 sm:p-6">
          <RequestBuilder
            initialRequest={builderRequest}
            builderKey={builderKey}
            newRequestSignal={newRequestSignal}
            workspaceId={activeWorkspaceId}
            onSaveRequest={saveOrUpdateRequest}
          />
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
