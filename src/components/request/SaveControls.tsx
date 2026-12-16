'use client';

import { Check, ChevronDown, Loader2, Save } from 'lucide-react';
import { Workspace } from '@/types';
import { SaveState, SaveTarget } from '@/hooks/useSaveRequest';

interface SaveControlsProps {
  isAuthenticated: boolean;
  /** The workspace the builder is in, ticked in the menu. */
  workspaceId: string;
  workspaces: Workspace[];
  state: SaveState;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onSave: (target?: SaveTarget) => void;
  newWorkspaceName: string;
  onChangeNewWorkspaceName: (name: string) => void;
}

// The split Save button: save here, or pick another workspace from the menu.
export function SaveControls({
  isAuthenticated,
  workspaceId,
  workspaces,
  state,
  menuOpen,
  onToggleMenu,
  onSave,
  newWorkspaceName,
  onChangeNewWorkspaceName,
}: SaveControlsProps) {
  return (
    <div className="relative">
      <div className="inline-flex overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-[#1E2D4A] dark:bg-[#0E1D38]">
        <button
          type="button"
          onClick={() => onSave()}
          disabled={state === 'saving'}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60 dark:text-slate-200 dark:hover:bg-[#15284A]"
          title={
            !isAuthenticated
              ? 'Save this request in this browser'
              : workspaceId
                ? 'Save this request in the current workspace'
                : 'Save this request; a workspace is created for it'
          }
        >
          {state === 'saving' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : state === 'saved' ? (
            <Check className="h-3.5 w-3.5 text-emerald-500" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          <span>{state === 'saved' ? 'Saved' : 'Save'}</span>
        </button>

        {/* Picking a workspace is an account thing; a guest has one bucket. */}
        {isAuthenticated && (
          <button
            type="button"
            onClick={onToggleMenu}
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
            onClick={onToggleMenu}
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
              {workspaces.map((workspace) => (
                <li key={workspace.id}>
                  <button
                    type="button"
                    onClick={() => onSave({ workspaceId: workspace.id })}
                    className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#132342]"
                  >
                    <span className="truncate">{workspace.name}</span>
                    {workspace.id === workspaceId && (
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
                onChange={(e) => onChangeNewWorkspaceName(e.target.value)}
                placeholder="New workspace name"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] outline-none focus:border-[#0EA5E9] dark:border-[#1E2D4A] dark:bg-[#081226]"
              />
              <button
                type="button"
                disabled={!newWorkspaceName.trim()}
                onClick={() =>
                  onSave({ createWorkspaceName: newWorkspaceName.trim() })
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
  );
}
