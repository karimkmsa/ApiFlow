'use client';

import { Plus, Trash2 } from 'lucide-react';
import { KeyValueRow } from '@/types';

interface KeyValueEditorProps {
  rows: KeyValueRow[];
  addLabel: string;
  onChange: (rows: KeyValueRow[]) => void;
}

export function KeyValueEditor({
  rows,
  addLabel,
  onChange,
}: KeyValueEditorProps) {
  const addRow = () => {
    onChange([
      ...rows,
      { id: `kv-${Date.now()}-${Math.random()}`, key: '', value: '', enabled: true },
    ]);
  };

  const updateRow = (
    id: string,
    field: 'key' | 'value' | 'enabled',
    val: string | boolean
  ) => {
    onChange(rows.map((r) => (r.id === id ? { ...r, [field]: val } : r)));
  };

  const removeRow = (id: string) => {
    onChange(rows.filter((r) => r.id !== id));
  };

  return (
    <div className="space-y-2.5">
<<<<<<< HEAD
      <div className="grid grid-cols-[28px_1fr_1fr_32px] gap-2 px-1 text-[11px] font-medium text-slate-400">
=======
      <div className="grid grid-cols-[24px_1fr_1fr_28px] gap-1.5 px-1 text-[11px] font-medium text-slate-400 sm:grid-cols-[28px_1fr_1fr_32px] sm:gap-2">
>>>>>>> origin/responsive
        <span>On</span>
        <span>Key</span>
        <span>Value</span>
        <span />
      </div>

      {rows.map((row) => (
        <div
          key={row.id}
<<<<<<< HEAD
          className="grid grid-cols-[28px_1fr_1fr_32px] items-center gap-2"
=======
          className="grid grid-cols-[24px_1fr_1fr_28px] items-center gap-1.5 sm:grid-cols-[28px_1fr_1fr_32px] sm:gap-2"
>>>>>>> origin/responsive
        >
          <input
            type="checkbox"
            checked={row.enabled}
            onChange={(e) => updateRow(row.id, 'enabled', e.target.checked)}
            className="h-4 w-4 accent-[#0EA5E9]"
          />
          <input
            type="text"
            value={row.key}
            placeholder="Key"
            onChange={(e) => updateRow(row.id, 'key', e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs outline-none focus:border-[#0EA5E9] dark:border-[#1E2D4A] dark:bg-[#081226]"
          />
          <input
            type="text"
            value={row.value}
            placeholder="Value"
            onChange={(e) => updateRow(row.id, 'value', e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs outline-none focus:border-[#0EA5E9] dark:border-[#1E2D4A] dark:bg-[#081226]"
          />
          <button
            type="button"
            onClick={() => removeRow(row.id)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-500"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={addRow}
        className="inline-flex items-center gap-1.5 pt-1 text-xs font-medium text-[#0EA5E9] hover:underline"
      >
        <Plus className="h-3.5 w-3.5" />
        <span>{addLabel}</span>
      </button>
    </div>
  );
}
