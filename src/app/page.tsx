"use client";
import { useEffect, useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { AuthPromptModal } from "@/components/layout/AuthPromptModal";
import { RequestBuilder } from "@/components/request/RequestBuilder";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { useAuthStore } from "@/store/useAuthStore";
import { HttpMethod, KeyValueRow } from "@/types";

export default function HomePage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authActionText, setAuthActionText] = useState(
    "save requests and manage workspaces",
  );

  const { isAuthenticated } = useAuthStore();
  const {
    savedRequests,
    activeRequestId,
    activeWorkspaceId,
    saveOrUpdateRequest,
    fetchWorkspaces,
    fetchRequests,
  } = useWorkspaceStore();
  useEffect(() => {
    if (!isAuthenticated) return;
    void (async () => {
      await fetchWorkspaces();
      const id = useWorkspaceStore.getState().activeWorkspaceId;
      if (id) await fetchRequests(id);
    })();
  }, [isAuthenticated, fetchWorkspaces, fetchRequests]);
  const selectedRequest =
    savedRequests.find((r) => r.id === activeRequestId) ||
    savedRequests[0] ||
    null;

  const handleSaveRequest = (payload: {
    id?: string;
    workspaceId: string;
    name: string;
    method: HttpMethod;
    url: string;
    params: KeyValueRow[];
    headers: KeyValueRow[];
    body: string;
  }) => {
    if (!isAuthenticated) {
      setAuthActionText("save API requests");
      setAuthModalOpen(true);
      return;
    }
    if (!activeWorkspaceId) {
      setAuthActionText("create a workspace first");
      setAuthModalOpen(true);
      return;
    }
    void saveOrUpdateRequest(payload);
  };

  const handleRequestCreateWorkspace = () => {
    if (!isAuthenticated) {
      setAuthActionText("create new workspaces");
      setAuthModalOpen(true);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        breadcrumbLabel={selectedRequest?.name || "API Request Tester"}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />

      <div className="flex flex-1">
        <Sidebar
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onRequestCreateWorkspace={handleRequestCreateWorkspace}
        />

        <main className="flex flex-1 flex-col p-4 sm:p-6">
          <RequestBuilder
            initialRequest={selectedRequest}
            workspaceId={activeWorkspaceId}
            onSaveRequest={handleSaveRequest}
          />
        </main>
      </div>

      <AuthPromptModal
        isOpen={authModalOpen}
        actionText={authActionText}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
