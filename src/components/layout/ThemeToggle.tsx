'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeMode } from '@/types';

const OPTIONS: { value: ThemeMode; label: string; Icon: typeof Sun }[] = [
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
];

export function ThemeToggle() {
  const { theme, setTheme } = useThemeStore();

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="inline-flex items-center rounded-lg border border-slate-200/80 bg-slate-50 p-0.5 dark:border-[#1E3B6B] dark:bg-[#0B2145]"
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            onClick={() => setTheme(value)}
<<<<<<< HEAD
            className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition ${
=======
            className={`inline-flex h-6 w-6 items-center justify-center rounded-md transition sm:h-7 sm:w-7 ${
>>>>>>> origin/responsive
              active
                ? 'bg-white text-sky-600 shadow-sm dark:bg-[#113063] dark:text-sky-200'
                : 'text-slate-400 hover:text-slate-700 dark:text-sky-200/50 dark:hover:text-sky-100'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
          </button>
        );
      })}
    </div>
  );
}
