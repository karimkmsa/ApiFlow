'use client';

import { RotateCcw, Send } from 'lucide-react';
import { ApiRequestItem, HttpMethod, SaveRequestPayload } from '@/types';
import { useRequestForm } from '@/hooks/useRequestForm';
import { useSaveRequest } from '@/hooks/useSaveRequest';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import { useAuthStore } from '@/store/useAuthStore';
import { RequestTabs } from './RequestTabs';
import { SaveControls } from './SaveControls';
import { ResponseViewer } from '../response/ResponseViewer';

const METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

interface RequestBuilderProps {
  initialRequest: ApiRequestItem | null;
  workspaceId: string;
  /** Changes whenever a request is explicitly opened, so re-opening reloads it. */
  builderKey?: number;
  /** Changes only when the user asks for a blank builder. */
  newRequestSignal?: number;
  onSaveRequest: (
    payload: SaveRequestPayload
  ) => Promise<ApiRequestItem | null>;
}

export function RequestBuilder({
  initialRequest,
  workspaceId,
  builderKey,
  newRequestSignal,
  onSaveRequest,
}: RequestBuilderProps) {
  const {
    form,
    setField,
    activeTab,
    setActiveTab,
    response,
    isSending,
    send,
    reset,
    clearResponse,
  } = useRequestForm(initialRequest, workspaceId, builderKey, newRequestSignal);

  const save = useSaveRequest({
    initialRequest,
    workspaceId,
    form,
    onSaveRequest,
  });

  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-[#1E2D4A] dark:bg-[#0B172E]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <input
            type="text"
            value={form.name}
            onChange={(e) => setField('name', e.target.value)}
            placeholder="Request name"
            className="min-w-44 bg-transparent text-sm font-semibold outline-none focus:underline"
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-[#1E2D4A] dark:text-slate-300 dark:hover:bg-[#132342]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>

            <SaveControls
              isAuthenticated={isAuthenticated}
              workspaceId={workspaceId}
              workspaces={workspaces}
              state={save.state}
              menuOpen={save.menuOpen}
              onToggleMenu={() => save.setMenuOpen((open) => !open)}
              onSave={save.save}
              newWorkspaceName={save.newWorkspaceName}
              onChangeNewWorkspaceName={save.setNewWorkspaceName}
            />
          </div>
        </div>

        {save.state === 'error' && (
          <p className="mb-2 rounded-lg bg-rose-500/10 px-3 py-1.5 text-[11px] text-rose-600 dark:text-rose-400">
            {save.message}
          </p>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            value={form.method}
            onChange={(e) => setField('method', e.target.value as HttpMethod)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs font-bold outline-none dark:border-[#1E2D4A] dark:bg-[#081226]"
          >
            {METHODS.map((method) => (
              <option key={method} value={method}>
                {method}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={form.url}
            onChange={(e) => setField('url', e.target.value)}
            placeholder="https://api.example.com/v1/resource"
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs outline-none focus:border-[#0EA5E9] dark:border-[#1E2D4A] dark:bg-[#081226]"
          />

          <button
            type="button"
            onClick={send}
            disabled={isSending}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0EA5E9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0284C7] disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Send Request</span>
          </button>
        </div>

        <RequestTabs
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          params={form.params}
          onChangeParams={(rows) => setField('params', rows)}
          headers={form.headers}
          onChangeHeaders={(rows) => setField('headers', rows)}
          body={form.body}
          onChangeBody={(body) => setField('body', body)}
        />
      </div>

      <ResponseViewer
        response={response}
        isLoading={isSending}
        onClear={clearResponse}
      />
    </div>
  );
}
