'use client';

import { KeyValueRow } from '@/types';
import { RequestTab } from '@/hooks/useRequestForm';
import { KeyValueEditor } from './KeyValueEditor';

interface RequestTabsProps {
  activeTab: RequestTab;
  onChangeTab: (tab: RequestTab) => void;
  params: KeyValueRow[];
  onChangeParams: (rows: KeyValueRow[]) => void;
  headers: KeyValueRow[];
  onChangeHeaders: (rows: KeyValueRow[]) => void;
  body: string;
  onChangeBody: (body: string) => void;
}

// The counter on a tab: ticked rows that have a key.
function countRows(rows: KeyValueRow[]): number {
  return rows.filter((row) => row.enabled && row.key).length;
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border-b-2 pb-2 ${
        active
          ? 'border-[#0EA5E9] text-[#0EA5E9]'
          : 'border-transparent text-slate-400'
      }`}
    >
      {children}
    </button>
  );
}

// Params / Headers / Body under the URL row.
export function RequestTabs({
  activeTab,
  onChangeTab,
  params,
  onChangeParams,
  headers,
  onChangeHeaders,
  body,
  onChangeBody,
}: RequestTabsProps) {
  return (
    <>
      <div className="mt-4 flex gap-4 border-b border-slate-200 text-xs font-medium dark:border-[#16233B]">
        <TabButton
          active={activeTab === 'params'}
          onClick={() => onChangeTab('params')}
        >
          Params ({countRows(params)})
        </TabButton>
        <TabButton
          active={activeTab === 'headers'}
          onClick={() => onChangeTab('headers')}
        >
          Headers ({countRows(headers)})
        </TabButton>
        <TabButton
          active={activeTab === 'body'}
          onClick={() => onChangeTab('body')}
        >
          Body
        </TabButton>
      </div>

      <div className="pt-3">
        {activeTab === 'params' && (
          <KeyValueEditor
            rows={params}
            addLabel="Add Query Param"
            onChange={onChangeParams}
          />
        )}
        {activeTab === 'headers' && (
          <KeyValueEditor
            rows={headers}
            addLabel="Add Header"
            onChange={onChangeHeaders}
          />
        )}
        {activeTab === 'body' && (
          <textarea
            rows={6}
            value={body}
            onChange={(e) => onChangeBody(e.target.value)}
            placeholder='{\n  "key": "value"\n}'
            className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs outline-none focus:border-[#0EA5E9] dark:border-[#1E2D4A] dark:bg-[#081226]"
          />
        )}
      </div>
    </>
  );
}
