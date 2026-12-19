'use client';

import { useState } from 'react';
import { AlertTriangle, Check, Copy, Loader2 } from 'lucide-react';
import { ApiResponseData } from '@/types';

interface ResponseViewerProps {
  response: ApiResponseData | null;
  isLoading: boolean;
  onClear: () => void;
}

export function ResponseViewer({
  response,
  isLoading,
  onClear,
}: ResponseViewerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!response?.body) return;
    await navigator.clipboard.writeText(response.body);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
<<<<<<< HEAD
    <div className="flex min-w-0 flex-1 flex-col rounded-xl border border-slate-200 bg-white dark:border-[#1E2D4A] dark:bg-[#0B172E]">
=======
    <div className="flex min-w-0 flex-1 flex-col rounded-xl border border-slate-200 bg-white max-sm:min-h-[220px] dark:border-[#1E2D4A] dark:bg-[#0B172E]">
>>>>>>> origin/responsive
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-2.5 dark:border-[#16233B]">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold">Response</span>
          {response && (
            <>
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                  response.isError
                    ? 'bg-rose-500/15 text-rose-500'
                    : 'bg-emerald-500/15 text-emerald-500'
                }`}
              >
                {response.statusText || response.status}
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                {response.timeMs} ms
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                {response.sizeLabel}
              </span>
            </>
          )}
        </div>

        {response && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium dark:border-[#1E2D4A]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Response</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClear}
              className="rounded-lg px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {response?.isError && (
        <div className="mx-4 mt-3 flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
          <div>
            <p className="font-semibold">
              {response.status === 0
                ? 'The request never reached the API'
                : `The API answered ${response.status}`}
            </p>
            <p className="mt-0.5 opacity-90">
              {response.status === 0
                ? 'The details below come from the /api/send proxy.'
                : 'That is an error status from the API itself. The body below is what it sent back.'}
            </p>
          </div>
        </div>
      )}

      <div className="min-w-0 flex-1 overflow-y-auto p-4">
        {isLoading ? (
          <div className="flex h-36 items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-sky-500" />
            <span>Sending HTTP request...</span>
          </div>
        ) : response ? (
          <pre className="max-w-full font-mono text-xs leading-relaxed break-words whitespace-pre-wrap">
            <code>{response.body}</code>
          </pre>
        ) : (
          <div className="flex h-36 items-center justify-center text-xs text-slate-400">
            Enter a URL and click Send Request to inspect the response.
          </div>
        )}
      </div>
    </div>
  );
}
