'use client';

import Link from 'next/link';
import { Menu } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { ApiFlowLogo } from './ApiFlowLogo';
import { Breadcrumb } from './Breadcrumb';
import { AccountActions } from './AccountActions';
import { useAuthStore } from '@/store/useAuthStore';

interface NavbarProps {
  breadcrumbLabel?: string;
  onOpenMobileMenu?: () => void;
}

export function Navbar({
  breadcrumbLabel = 'Workspaces > All Workspaces',
  onOpenMobileMenu,
}: NavbarProps) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return (
<<<<<<< HEAD
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md dark:border-[#162C52] dark:bg-[#061329]/90">
      <div className="flex min-w-0 items-center gap-2.5">
=======
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/90 px-2.5 backdrop-blur-md sm:px-4 dark:border-[#162C52] dark:bg-[#061329]/90">
      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
>>>>>>> origin/responsive
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden dark:text-sky-200 dark:hover:bg-white/10"
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>
        )}

        <Link href="/" className="inline-flex shrink-0 items-center">
          <ApiFlowLogo variant="full" height={22} />
        </Link>

<<<<<<< HEAD
        <span className="text-slate-300 dark:text-sky-300/35">/</span>
=======
        <span className="hidden text-slate-300 sm:inline dark:text-sky-300/35">/</span>
>>>>>>> origin/responsive

        <Breadcrumb label={breadcrumbLabel} />
      </div>

<<<<<<< HEAD
      <div className="flex items-center gap-2">
=======
      <div className="flex items-center gap-1 sm:gap-2">
>>>>>>> origin/responsive
        {!isAuthenticated && (
          <Link
            href="/login"
            title="Your work is saved in this browser only. Sign in to keep it on your account."
            className="hidden items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-[11px] font-medium text-amber-700 sm:inline-flex dark:text-amber-300"
          >
            Guest mode
          </Link>
        )}

        <ThemeToggle />

        <AccountActions />
      </div>
    </header>
  );
}
