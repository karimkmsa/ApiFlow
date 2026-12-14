'use client';

import { useEffect, useState } from 'react';
import { RotateCcw, Save, Send } from 'lucide-react';
import {
  ApiRequestItem,
  ApiResponseData,
  HttpMethod,
  KeyValueRow,
} from '@/types';
import { executeHttpRequest } from '@/utils/apiClient';
import { KeyValueEditor } from './KeyValueEditor';
import { ResponseViewer } from '../response/ResponseViewer';

const METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

interface RequestBuilderProps {
  initialRequest: ApiRequestItem | null;
  workspaceId: string;
  onSaveRequest: (payload: {
    id?: string;
    workspaceId: string;
    name: string;
    method: HttpMethod;
    url: string;
    params: KeyValueRow[];
    headers: KeyValueRow[];
    body: string;
  }) => void;
}

export function RequestBuilder({
  initialRequest,
  workspaceId,
  onSaveRequest,
}: RequestBuilderProps) {
  const [name, setName] = useState(initialRequest?.name || 'New Request');
  const [method, setMethod] = useState<HttpMethod>(
    initialRequest?.method || 'GET'
  );
  const [url, setUrl] = useState(
    initialRequest?.url || 'https://api.stripe.com/v1/payment_intents'
  );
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

  useEffect(() => {
    if (initialRequest) {
      setName(initialRequest.name);
      setMethod(initialRequest.method);
      setUrl(initialRequest.url);
      setParams(initialRequest.params);
      setHeaders(initialRequest.headers);
      setBody(initialRequest.body);
      setResponse(null);
    }
  }, [initialRequest]);

  const handleSend = async () => {
    setIsLoading(true);
    const result = await executeHttpRequest({
      method,
      url,
      params,
      headers,
      body,
    });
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

  const handleSave = () => {
    onSaveRequest({
      id: initialRequest?.id,
      workspaceId,
      name,
      method,
      url,
      params,
      headers,
      body,
    });
  };

  return (
    <div className="flex flex-1 flex-col gap-4">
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
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-[#1E2D4A] dark:bg-[#0E1D38] dark:text-slate-200 dark:hover:bg-[#15284A]"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Request</span>
            </button>
          </div>
        </div>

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
