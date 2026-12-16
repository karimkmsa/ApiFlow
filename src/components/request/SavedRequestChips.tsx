'use client';

import { Plus, Trash2 } from 'lucide-react';
import { ApiRequestItem, HttpMethod } from '@/types';

const METHOD_COLOR: Record<HttpMethod, string> = {
  GET: 'text-emerald-500',
  POST: 'text-amber-500',
  PUT: 'text-sky-500',
  PATCH: 'text-violet-500',
  DELETE: 'text-rose-500',
};

interface SavedRequestChipsProps {
  requests: ApiRequestItem[];
  activeRequestId: string | null;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
}

// The row of saved requests above the builder in a workspace.
export function SavedRequestChips({
  requests,
  activeRequestId,
  onSelect,
  onCreate,
  onDelete,
}: SavedRequestChipsProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase dark:text-sky-200/50">
        Saved requests
      </span>

      <button
        type="button"
        onClick={onCreate}
        className="inline-flex items-center gap-1 rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-500 hover:border-sky-400 hover:text-sky-500 dark:border-[#1E3B6B] dark:text-sky-200/70"
      >
        <Plus className="h-3 w-3" />
        <span>New</span>
      </button>

      {requests.map((request) => (
        <span
          key={request.id}
          className={`inline-flex items-center overflow-hidden rounded-full border text-[11px] transition ${
            activeRequestId === request.id
              ? 'border-sky-400 bg-sky-500/10 text-sky-600 dark:border-sky-400/60 dark:text-sky-200'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-[#1E3B6B] dark:bg-[#0B172E] dark:text-sky-100/80'
          }`}
        >
          <button
            type="button"
            onClick={() => onSelect(request.id)}
            className="inline-flex max-w-52 items-center gap-1.5 px-2.5 py-1"
            title={`${request.method} ${request.url}`}
          >
            <span
              className={`font-mono text-[9px] font-bold ${METHOD_COLOR[request.method]}`}
            >
              {request.method}
            </span>
            <span className="truncate">{request.name}</span>
          </button>
          <button
            type="button"
            onClick={() => onDelete(request.id)}
            className="px-1.5 py-1 text-slate-400 hover:text-rose-500"
            title="Delete request"
            aria-label={`Delete ${request.name}`}
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </span>
      ))}

      {requests.length === 0 && (
        <span className="text-[11px] text-slate-400 dark:text-sky-200/45">
          Nothing saved here yet. Build a request below and press Save.
        </span>
      )}
    </div>
  );
}
