'use client';

interface CreateWorkspaceFormProps {
  draft: { name: string; description: string };
  onChangeDraft: (draft: { name: string; description: string }) => void;
  onSubmit: (e: React.FormEvent) => void;
}

// The small inline form the sidebar opens under "Create Workspace".
export function CreateWorkspaceForm({
  draft,
  onChangeDraft,
  onSubmit,
}: CreateWorkspaceFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="mt-1.5 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-[#1E3B6B] dark:bg-[#061329]"
    >
      <input
        type="text"
        value={draft.name}
        onChange={(e) => onChangeDraft({ ...draft, name: e.target.value })}
        placeholder="Workspace name"
        className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px] outline-none dark:border-[#1E3B6B] dark:bg-[#0A1F40]"
      />
      <input
        type="text"
        value={draft.description}
        onChange={(e) =>
          onChangeDraft({ ...draft, description: e.target.value })
        }
        placeholder="Short description"
        className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px] outline-none dark:border-[#1E3B6B] dark:bg-[#0A1F40]"
      />
      <button
        type="submit"
        className="w-full rounded bg-[#0EA5E9] py-1 text-[11px] font-semibold text-white hover:bg-[#0284C7]"
      >
        Add Workspace
      </button>
    </form>
  );
}
