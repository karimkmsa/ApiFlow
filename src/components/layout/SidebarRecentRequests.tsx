'use client';

import { usePathname, useRouter } from 'next/navigation';
import { HttpMethod } from '@/types';
import { useAuthStore } from '@/store/useAuthStore';
import {
  GUEST_SCOPE,
  RECENT_LIMIT,
  useRecentStore,
} from '@/store/useRecentStore';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';

const METHOD_COLOR: Record<HttpMethod, string> = {
  GET: 'text-emerald-400',
  POST: 'text-amber-400',
  PUT: 'text-sky-400',
  PATCH: 'text-violet-400',
  DELETE: 'text-rose-400',
};

interface SidebarRecentRequestsProps {
  onCloseMobile: () => void;
}

// The rows the user sent or saved lately, newest first, for this person only.
export function SidebarRecentRequests({
  onCloseMobile,
}: SidebarRecentRequestsProps) {
  const router = useRouter();
  const pathname = usePathname();

  const user = useAuthStore((state) => state.user);
  const items = useRecentStore((state) => state.items);
  const openRecent = useWorkspaceStore((state) => state.openRecent);

  // Recents belong to one person: the account, or the guest of this browser.
  const scope = user?.id ?? GUEST_SCOPE;
  const recent = items
    .filter((item) => item.userId === scope)
    .slice(0, RECENT_LIMIT);

  async function open(item: (typeof recent)[number]) {
    onCloseMobile();
    await openRecent(item);

    if (item.workspaceId && pathname !== `/workspaces/${item.workspaceId}`) {
      router.push(`/workspaces/${item.workspaceId}`);
    }
  }

  return (
    <div className="mt-6 border-t border-slate-200/70 pt-3.5 dark:border-[#162C52]">
      <p className="mb-2 px-2.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase dark:text-sky-200/50">
        Recent Requests
      </p>

      {recent.length === 0 ? (
        <p className="px-2.5 text-[11px] text-slate-400 dark:text-sky-200/45">
          Requests you send or save will show up here.
        </p>
      ) : (
        <ul className="space-y-0.5 text-[11px]">
          {recent.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => void open(item)}
                title={`${item.method} ${item.url}`}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-slate-600 transition hover:bg-slate-100 dark:text-sky-100/80 dark:hover:bg-[#0D244A]"
              >
                <span
                  className={`w-9 shrink-0 font-mono text-[9px] font-bold ${METHOD_COLOR[item.method]}`}
                >
                  {item.method}
                </span>
                <span className="truncate">{item.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
