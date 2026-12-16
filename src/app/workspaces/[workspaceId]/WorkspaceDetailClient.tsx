"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { AuthPromptModal } from "@/components/layout/AuthPromptModal";
import { RequestBuilder } from "@/components/request/RequestBuilder";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { useAuthStore } from "@/store/useAuthStore";
import { HttpMethod } from "@/types";

interface WorkspaceDetailClientProps {
  workspaceId: string;
}

const METHOD_COLOR: Record<HttpMethod, string> = {
  GET: "text-emerald-500",
  POST: "text-amber-500",
  PUT: "text-sky-500",
  PATCH: "text-violet-500",
  DELETE: "text-rose-500",
};

export function WorkspaceDetailClient({
  workspaceId,
}: WorkspaceDetailClientProps) {
  const {
    workspaces,
    savedRequests,
    activeRequestId,
    builderRequest,
    builderKey,
    newRequestSignal,
    selectRequest,
    startNewRequest,
    saveOrUpdateRequest,
    deleteRequest,
    hydrate,
  } = useWorkspaceStore();
  const { isAuthenticated } = useAuthStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void (async () => {
      await hydrate();
      const state = useWorkspaceStore.getState();
      const known = state.workspaces.some((w) => w.id === workspaceId);
      if (known && state.activeWorkspaceId !== workspaceId) {
        state.selectWorkspace(workspaceId);
      }
      setReady(true);
    })();
  }, [hydrate, isAuthenticated, workspaceId]);

  const workspace = workspaces.find((w) => w.id === workspaceId);
  const wsRequests = savedRequests.filter((r) => r.workspaceId === workspaceId);

  return (
    <div className="flex min-h-screen">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onRequestCreateWorkspace={() => setAuthModalOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          breadcrumbLabel={workspace?.name || "Workspace"}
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
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase dark:text-sky-200/50">
                  Saved requests
                </span>

                <button
                  type="button"
                  onClick={startNewRequest}
                  className="inline-flex items-center gap-1 rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-500 hover:border-sky-400 hover:text-sky-500 dark:border-[#1E3B6B] dark:text-sky-200/70"
                >
                  <Plus className="h-3 w-3" />
                  <span>New</span>
                </button>

                {wsRequests.map((req) => {
                  const isActive = activeRequestId === req.id;
                  return (
                    <span
                      key={req.id}
                      className={`inline-flex items-center overflow-hidden rounded-full border text-[11px] transition ${
                        isActive
                          ? "border-sky-400 bg-sky-500/10 text-sky-600 dark:border-sky-400/60 dark:text-sky-200"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-[#1E3B6B] dark:bg-[#0B172E] dark:text-sky-100/80"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => selectRequest(req.id)}
                        className="inline-flex max-w-52 items-center gap-1.5 px-2.5 py-1"
                        title={`${req.method} ${req.url}`}
                      >
                        <span
                          className={`font-mono text-[9px] font-bold ${METHOD_COLOR[req.method]}`}
                        >
                          {req.method}
                        </span>
                        <span className="truncate">{req.name}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteRequest(req.id)}
                        className="px-1.5 py-1 text-slate-400 hover:text-rose-500"
                        title="Delete request"
                        aria-label={`Delete ${req.name}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  );
                })}

                {wsRequests.length === 0 && (
                  <span className="text-[11px] text-slate-400 dark:text-sky-200/45">
                    Nothing saved here yet. Build a request below and press Save.
                  </span>
                )}
              </div>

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
        isOpen={authModalOpen}
        actionText="create and manage workspaces"
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
