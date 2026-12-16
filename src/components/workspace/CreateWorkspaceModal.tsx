'use client';

import { X } from 'lucide-react';

interface CreateWorkspaceModalProps {
  name: string;
  description: string;
  onChangeName: (name: string) => void;
  onChangeDescription: (description: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}

// The "Create Workspace" dialog on the workspaces page.
export function CreateWorkspaceModal({
  name,
  description,
  onChangeName,
  onChangeDescription,
  onClose,
  onSubmit,
}: CreateWorkspaceModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-[#091F42]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold">Create Workspace</h2>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
          className="space-y-3"
        >
          <div>
            <label className="mb-1 block text-xs font-medium">
              Workspace Name
            </label>

            <input
              type="text"
              required
              value={name}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder="e.g., Billing & Invoices API"
              className="w-full rounded-xl bg-slate-900/5 px-3 py-2 text-xs outline-none dark:bg-white/8"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Description</label>

            <textarea
              rows={3}
              value={description}
              onChange={(e) => onChangeDescription(e.target.value)}
              placeholder="Describe endpoints, auth, or services..."
              className="w-full rounded-xl bg-slate-900/5 px-3 py-2 text-xs outline-none dark:bg-white/8"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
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
  );
}
