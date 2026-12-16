"use client";
import { useEffect, useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { AuthPromptModal } from "@/components/layout/AuthPromptModal";
import { RequestBuilder } from "@/components/request/RequestBuilder";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { useAuthStore } from "@/store/useAuthStore";

export default function HomePage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const { isAuthenticated } = useAuthStore();
  const {
    builderRequest,
    builderKey,
    newRequestSignal,
    activeWorkspaceId,
    saveOrUpdateRequest,
    hydrate,
  } = useWorkspaceStore();

  // Guest or signed in, this loads the right set of workspaces and requests.
  useEffect(() => {
    void hydrate();
  }, [hydrate, isAuthenticated]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        breadcrumbLabel={builderRequest?.name || "API Request Tester"}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />

      <div className="flex min-w-0 flex-1">
        <Sidebar
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onRequestCreateWorkspace={() => setAuthModalOpen(true)}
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
        isOpen={authModalOpen}
        actionText="create and manage workspaces"
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
