"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { AuthPromptModal } from "@/components/layout/AuthPromptModal";
import { RequestBuilder } from "@/components/request/RequestBuilder";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { useAuthStore } from "@/store/useAuthStore";
import { HttpMethod, KeyValueRow } from "@/types";

interface WorkspaceDetailClientProps {
  workspaceId: string;
}

export function WorkspaceDetailClient({
  workspaceId,
}: WorkspaceDetailClientProps) {
  const {
    workspaces,
    savedRequests,
    activeRequestId,
    selectRequest,
    saveOrUpdateRequest,
    deleteRequest,
    fetchWorkspaces,
    fetchRequests,
  } = useWorkspaceStore();
  const { isAuthenticated } = useAuthStore();
  useEffect(() => {
    if (!isAuthenticated) return;
    void fetchWorkspaces();
    void fetchRequests(workspaceId);
  }, [isAuthenticated, workspaceId, fetchWorkspaces, fetchRequests]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [filterText, setFilterText] = useState("");
  const [creatingNew, setCreatingNew] = useState(false);

  const workspace = workspaces.find((w) => w.id === workspaceId);
  const wsRequests = savedRequests.filter(
    (r) =>
      r.workspaceId === workspaceId &&
      r.name.toLowerCase().includes(filterText.toLowerCase()),
  );

  const currentRequest = creatingNew
    ? null
    : wsRequests.find((r) => r.id === activeRequestId) || wsRequests[0] || null;

  const handleSave = (payload: {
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
      setAuthModalOpen(true);
      return;
    }
    void saveOrUpdateRequest({ ...payload, workspaceId });
    setCreatingNew(false);
  };

  const handleDeleteReq = (id: string) => {
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    void deleteRequest(id);
  };

  return (
    <div className="flex min-h-screen">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onRequestCreateWorkspace={() => {
          if (!isAuthenticated) setAuthModalOpen(true);
        }}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          breadcrumbLabel={workspace?.name || "Workspace"}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <div className="flex flex-1 flex-col lg:flex-row">
          <aside className="w-full border-b border-slate-200 bg-white p-3 lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0 dark:border-[#16233B] dark:bg-[#081226]">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold">Saved Requests</span>
              <button
                type="button"
                onClick={() => setCreatingNew(true)}
                className="inline-flex items-center gap-1 rounded-md bg-sky-500/15 px-2 py-1 text-[11px] font-semibold text-sky-500"
              >
                <Plus className="h-3 w-3" />
                <span>New</span>
              </button>
            </div>

            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter requests..."
              className="mt-2.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs outline-none dark:border-[#1E2D4A] dark:bg-[#0B172E]"
            />

            <ul className="mt-3 space-y-1">
              {wsRequests.map((req) => (
                <li
                  key={req.id}
                  className={`group flex items-center justify-between rounded-lg px-2.5 py-2 text-xs ${
                    currentRequest?.id === req.id
                      ? "bg-sky-500/15 font-semibold text-sky-600 dark:bg-[#112447] dark:text-white"
                      : "hover:bg-slate-100 dark:hover:bg-[#0E1D38]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingNew(false);
                      selectRequest(req.id);
                    }}
                    className="flex flex-1 items-center gap-2 overflow-hidden text-left"
                  >
                    <span className="font-mono text-[10px] font-bold text-sky-500">
                      {req.method}
                    </span>
                    <span className="truncate">{req.name}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteReq(req.id)}
                    className="opacity-70 hover:text-rose-500"
                    title="Delete request"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <main className="flex flex-1 flex-col p-4 sm:p-6">
            <RequestBuilder
              initialRequest={currentRequest}
              workspaceId={workspaceId}
              onSaveRequest={handleSave}
            />
          </main>
        </div>
      </div>

      <AuthPromptModal
        isOpen={authModalOpen}
        actionText="save or delete workspace requests"
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
