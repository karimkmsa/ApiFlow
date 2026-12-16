'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Loader2, RotateCcw, Save, Send } from 'lucide-react';
import {
  ApiRequestItem,
  ApiResponseData,
  HttpMethod,
  KeyValueRow,
  SaveRequestPayload,
} from '@/types';
import { executeHttpRequest } from '@/utils/apiClient';
import { useRecentStore } from '@/store/useRecentStore';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import { useAuthStore } from '@/store/useAuthStore';
import { KeyValueEditor } from './KeyValueEditor';
import { ResponseViewer } from '../response/ResponseViewer';

const METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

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
  const [name, setName] = useState(initialRequest?.name || 'New Request');
  const [method, setMethod] = useState<HttpMethod>(
    initialRequest?.method || 'GET'
  );
  const [url, setUrl] = useState(initialRequest?.url || '');
  const [params, setParams] = useState<KeyValueRow[]>(
    initialRequest?.params || []
  );
  const [headers, setHeaders] = useState<KeyValueRow[]>(
    initialRequest?.headers || []
  );
  const [body, setBody] = useState(initialRequest?.body || '');
  const [activeTab, setActiveTab] = useState<'params' | 'headers' | 'body'>(
    'params'
  );
  const [response, setResponse] = useState<ApiResponseData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveMessage, setSaveMessage] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');

  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const loadedId = useRef<string | null>(initialRequest?.id ?? null);
  const loadedKey = useRef<number | undefined>(builderKey);
  const resetSignal = useRef<number | undefined>(newRequestSignal);

  useEffect(() => {
    // The one path that clears the fields: the user pressed "New".
    if (resetSignal.current !== newRequestSignal) {
      resetSignal.current = newRequestSignal;
      loadedId.current = null;
      loadedKey.current = builderKey;
      setName('New Request');
      setMethod('GET');
      setUrl('');
      setParams([]);
      setHeaders([]);
      setBody('');
      setResponse(null);
      return;
    }

    if (!initialRequest) return;

    const idChanged = loadedId.current !== initialRequest.id;
    const reopened = loadedKey.current !== builderKey;
    loadedId.current = initialRequest.id;
    loadedKey.current = builderKey;

    setName(initialRequest.name);
    setMethod(initialRequest.method);
    setUrl(initialRequest.url);
    setParams(initialRequest.params);
    setHeaders(initialRequest.headers);
    setBody(initialRequest.body);

    // Keep the last response when the same request is saved again.
    if (idChanged || reopened) setResponse(null);
  }, [initialRequest, builderKey, newRequestSignal]);

  const handleSend = async () => {
    setIsLoading(true);
    // Remember it before sending, so a failed call is still recoverable.
    useRecentStore.getState().record({
      id: initialRequest?.id,
      workspaceId,
      name,
      method,
      url,
      params,
      headers,
      body,
    });

    const result = await executeHttpRequest({ method, url, params, headers, body });
    setResponse(result);
    setIsLoading(false);
  };

  const handleReset = () => {
    setName('New Request');
    setMethod('GET');
    setUrl('');
    setParams([]);
    setHeaders([]);
    setBody('');
    setResponse(null);
  };

  const save = async (target: {
    workspaceId?: string;
    createWorkspaceName?: string;
  }) => {
    setMenuOpen(false);
    setSaveState('saving');
    setSaveMessage('');

    const saved = await onSaveRequest({
      id: initialRequest?.id,
      workspaceId: target.workspaceId ?? workspaceId,
      name,
      method,
      url,
      params,
      headers,
      body,
      createWorkspaceName: target.createWorkspaceName,
    });

    if (saved) {
      setNewWorkspaceName('');
      setSaveState('saved');
      setTimeout(() => setSaveState('idle'), 1800);
      return;
    }

    setSaveState('error');
    setSaveMessage(useWorkspaceStore.getState().error ?? 'Could not save.');
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-[#1E2D4A] dark:bg-[#0B172E]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Request name"
            className="min-w-44 bg-transparent text-sm font-semibold outline-none focus:underline"
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-[#1E2D4A] dark:text-slate-300 dark:hover:bg-[#132342]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>

            <div className="relative">
              <div className="inline-flex overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-[#1E2D4A] dark:bg-[#0E1D38]">
                <button
                  type="button"
                  onClick={() => void save({})}
                  disabled={saveState === 'saving'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60 dark:text-slate-200 dark:hover:bg-[#15284A]"
                  title={
                    !isAuthenticated
                      ? 'Save this request in this browser'
                      : workspaceId
                        ? 'Save this request in the current workspace'
                        : 'Save this request; a workspace is created for it'
                  }
                >
                  {saveState === 'saving' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : saveState === 'saved' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>{saveState === 'saved' ? 'Saved' : 'Save'}</span>
                </button>
                {/* Picking a workspace is an account thing; a guest has one bucket. */}
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => setMenuOpen((open) => !open)}
                    className="border-l border-slate-200 px-1.5 text-slate-500 hover:bg-slate-100 dark:border-[#1E2D4A] dark:text-slate-300 dark:hover:bg-[#15284A]"
                    aria-label="Save into another workspace"
                    title="Save into another workspace"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {isAuthenticated && menuOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setMenuOpen(false)}
                    className="fixed inset-0 z-10 cursor-default"
                  />
                  <div className="absolute right-0 z-20 mt-1 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-[#1E2D4A] dark:bg-[#0B172E]">
                    <p className="px-2 py-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                      Save into
                    </p>

                    {workspaces.length === 0 && (
                      <p className="px-2 py-1 text-[11px] text-slate-400">
                        No workspaces yet. Save creates one.
                      </p>
                    )}

                    <ul className="max-h-44 overflow-y-auto">
                      {workspaces.map((ws) => (
                        <li key={ws.id}>
                          <button
                            type="button"
                            onClick={() => void save({ workspaceId: ws.id })}
                            className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#132342]"
                          >
                            <span className="truncate">{ws.name}</span>
                            {ws.id === workspaceId && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-1 border-t border-slate-200 pt-1.5 dark:border-[#1E2D4A]">
                      <input
                        type="text"
                        value={newWorkspaceName}
                        onChange={(e) => setNewWorkspaceName(e.target.value)}
                        placeholder="New workspace name"
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] outline-none focus:border-[#0EA5E9] dark:border-[#1E2D4A] dark:bg-[#081226]"
                      />
                      <button
                        type="button"
                        disabled={!newWorkspaceName.trim()}
                        onClick={() =>
                          void save({
                            createWorkspaceName: newWorkspaceName.trim(),
                          })
                        }
                        className="mt-1.5 w-full rounded-lg bg-[#0EA5E9] py-1.5 text-[11px] font-semibold text-white hover:bg-[#0284C7] disabled:opacity-50"
                      >
                        Create and save
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {saveState === 'error' && (
          <p className="mb-2 rounded-lg bg-rose-500/10 px-3 py-1.5 text-[11px] text-rose-600 dark:text-rose-400">
            {saveMessage}
          </p>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as HttpMethod)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs font-bold outline-none dark:border-[#1E2D4A] dark:bg-[#081226]"
          >
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://api.example.com/v1/resource"
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs outline-none focus:border-[#0EA5E9] dark:border-[#1E2D4A] dark:bg-[#081226]"
          />

          <button
            type="button"
            onClick={handleSend}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0EA5E9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0284C7] disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Send Request</span>
          </button>
        </div>

        <div className="mt-4 flex gap-4 border-b border-slate-200 text-xs font-medium dark:border-[#16233B]">
          <button
            type="button"
            onClick={() => setActiveTab('params')}
            className={`border-b-2 pb-2 ${
              activeTab === 'params'
                ? 'border-[#0EA5E9] text-[#0EA5E9]'
                : 'border-transparent text-slate-400'
            }`}
          >
            Params ({params.filter((p) => p.enabled && p.key).length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('headers')}
            className={`border-b-2 pb-2 ${
              activeTab === 'headers'
                ? 'border-[#0EA5E9] text-[#0EA5E9]'
                : 'border-transparent text-slate-400'
            }`}
          >
            Headers ({headers.filter((h) => h.enabled && h.key).length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('body')}
            className={`border-b-2 pb-2 ${
              activeTab === 'body'
                ? 'border-[#0EA5E9] text-[#0EA5E9]'
                : 'border-transparent text-slate-400'
            }`}
          >
            Body
          </button>
        </div>

        <div className="pt-3">
          {activeTab === 'params' && (
            <KeyValueEditor
              rows={params}
              addLabel="Add Query Param"
              onChange={setParams}
            />
          )}
          {activeTab === 'headers' && (
            <KeyValueEditor
              rows={headers}
              addLabel="Add Header"
              onChange={setHeaders}
            />
          )}
          {activeTab === 'body' && (
            <textarea
              rows={6}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder='{\n  "key": "value"\n}'
              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs outline-none focus:border-[#0EA5E9] dark:border-[#1E2D4A] dark:bg-[#081226]"
            />
          )}
        </div>
      </div>

      <ResponseViewer
        response={response}
        isLoading={isLoading}
        onClear={() => setResponse(null)}
      />
    </div>
  );
}
