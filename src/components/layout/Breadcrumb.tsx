'use client';

import { ChevronRight } from 'lucide-react';

/** "Workspaces > All Workspaces" as a trail, the last part in full strength. */
export function Breadcrumb({ label }: { label: string }) {
  const parts = label
    .split('>')
    .map((part) => part.trim())
    .filter(Boolean);

  return (
<<<<<<< HEAD
    <nav className="flex min-w-0 items-center gap-1.5 text-xs">
=======
    <nav className="hidden min-w-0 items-center gap-1.5 text-xs sm:flex">
>>>>>>> origin/responsive
      {parts.map((part, index) => {
        const isLast = index === parts.length - 1;
        return (
          <span
            key={`${part}-${index}`}
            className="flex min-w-0 items-center gap-1.5"
          >
            {index > 0 && (
              <span className="text-slate-400 dark:text-sky-300/45">
                {index === 1 ? (
                  '/'
                ) : (
                  <ChevronRight className="inline h-3.5 w-3.5" />
                )}
              </span>
            )}
            <span
              className={`truncate ${
                isLast
                  ? 'font-semibold text-slate-900 dark:text-white'
                  : 'text-sky-600/80 dark:text-sky-300/75'
              }`}
            >
              {part}
            </span>
          </span>
        );
      })}
    </nav>
  );
}
