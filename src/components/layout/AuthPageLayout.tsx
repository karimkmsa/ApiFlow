'use client';

import Link from 'next/link';
import { ApiFlowLogo } from './ApiFlowLogo';
import { ThemeToggle } from './ThemeToggle';

interface AuthPageLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

// The frame the login and register pages share: logo bar, theme switch, card.
export function AuthPageLayout({ title, subtitle, children }: AuthPageLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] dark:bg-[#071124]">
      <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 dark:border-[#16233B] dark:bg-[#081226]">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <ApiFlowLogo variant="full" height={38} />
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#1E2D4A] dark:bg-[#0B172E]">
          <h1 className="text-lg font-bold">{title}</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
          {children}
        </div>
      </main>
    </div>
  );
}
