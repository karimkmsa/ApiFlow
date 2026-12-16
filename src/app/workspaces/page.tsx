"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MoreVertical, Plus, Search, Trash2, X } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { AuthPromptModal } from "@/components/layout/AuthPromptModal";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { useAuthStore } from "@/store/useAuthStore";

export default function WorkspacesPage() {
  const {
    workspaces,
    savedRequests,
    selectWorkspace,
    createWorkspace,
    deleteWorkspace,
    hydrate,
  } = useWorkspaceStore();

  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    void hydrate().then(() => setReady(true));
  }, [hydrate, isAuthenticated]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const filtered = workspaces.filter(
    (ws) =>
      ws.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ws.description.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // Creating and deleting workspaces needs an account.
  const handleOpenCreate = () => {
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    setModalOpen(true);
  };

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    void createWorkspace(name, description);
    setName("");
    setDescription("");
    setModalOpen(false);
  };

  const countFor = (workspaceId: string, fallback: number) => {
    const local = savedRequests.filter((r) => r.workspaceId === workspaceId).length;
    return local > 0 ? local : fallback;
  };

  return (
    <div className="flex min-h-screen">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onRequestCreateWorkspace={() => setAuthModalOpen(true)}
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

              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-400 dark:text-sky-200/60">
                  Showing {filtered.length} workspaces
                </span>

                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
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

            {filtered.length === 0 && !ready ? null : filtered.length === 0 ? (
              <div className="rounded-2xl bg-white/85 p-8 text-center dark:bg-[#0C254F]/80">
                <p className="text-sm font-semibold text-slate-800 dark:text-white">
                  {workspaces.length === 0
                    ? "No workspaces yet"
                    : "Nothing matches that search"}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-sky-200/70">
                  {workspaces.length > 0
                    ? "Try a different name."
                    : isAuthenticated
                      ? "Create one, or just build a request and press Save: a workspace is made for it."
                      : "As a guest you can build and save requests; they go into My Requests in this browser. Sign in to create and manage workspaces."}
                </p>
                {workspaces.length === 0 && !isAuthenticated && (
                  <Link
                    href="/login"
                    className="mt-3 inline-flex rounded-lg bg-[#0EA5E9] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0284C7]"
                  >
                    Sign in
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filtered.map((ws) => {
                  const reqCount = countFor(ws.id, ws.requestCount);

                  return (
                    <div
                      key={ws.id}
                      className="flex flex-col justify-between rounded-2xl bg-white/85 p-5 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:bg-white dark:bg-gradient-to-br dark:from-[#0C254F]/90 dark:to-[#113166]/90 dark:hover:from-[#0F2C5C] dark:hover:to-[#153B7A]"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/workspaces/${ws.id}`}
                            onClick={() => selectWorkspace(ws.id)}
                            className="text-base font-bold text-slate-900 transition hover:text-sky-600 dark:text-white dark:hover:text-sky-300"
                          >
                            {ws.name}
                          </Link>

                          <div className="flex items-center gap-1">
                            {isAuthenticated && (
                              <button
                                type="button"
                                onClick={() => void deleteWorkspace(ws.id)}
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-500"
                                title="Delete workspace"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}

                            <span className="p-1.5 text-slate-400 dark:text-sky-200/60">
                              <MoreVertical className="h-4 w-4" />
                            </span>
                          </div>
                        </div>

                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-sky-100/75">
                          {ws.description}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between pt-3 text-xs">
                        <span className="text-slate-500 dark:text-sky-200/65">
                          {reqCount} requests
                        </span>

                        <span className="text-slate-400 dark:text-sky-200/50">
                          {ws.updatedAt}
                        </span>

                        <Link
                          href={`/workspaces/${ws.id}`}
                          onClick={() => selectWorkspace(ws.id)}
                          className="font-semibold text-sky-600 transition hover:underline dark:text-sky-300"
                        >
                          Open Workspace
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>

      <AuthPromptModal
        isOpen={authModalOpen}
        actionText="create and manage workspaces"
        onClose={() => setAuthModalOpen(false)}
      />

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-[#091F42]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold">Create Workspace</h2>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitCreate} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Workspace Name
                </label>

                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Billing & Invoices API"
                  className="w-full rounded-xl bg-slate-900/5 px-3 py-2 text-xs outline-none dark:bg-white/8"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">
                  Description
                </label>

                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe endpoints, auth, or services..."
                  className="w-full rounded-xl bg-slate-900/5 px-3 py-2 text-xs outline-none dark:bg-white/8"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl bg-slate-900/5 px-3.5 py-2 text-xs font-medium dark:bg-white/8"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
