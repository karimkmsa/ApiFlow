'use client';

import Link from 'next/link';
import { LogOut, User } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useLogout } from '@/hooks/useLogout';

// The right end of the navbar: who is signed in, or the way to sign in.
export function AccountActions() {
  const { user, isAuthenticated } = useAuthStore();
  const logout = useLogout();

  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center gap-1.5">
        <Link
          href="/login"
<<<<<<< HEAD
          className="inline-flex h-8 items-center rounded-lg border border-slate-200/80 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-[#1E3B6B] dark:bg-[#0B2145] dark:text-slate-100 dark:hover:bg-[#113063]"
=======
          className="inline-flex h-8 items-center rounded-lg border border-slate-200/80 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:px-3 dark:border-[#1E3B6B] dark:bg-[#0B2145] dark:text-slate-100 dark:hover:bg-[#113063]"
>>>>>>> origin/responsive
        >
          Login
        </Link>
        <Link
          href="/register"
<<<<<<< HEAD
          className="inline-flex h-8 items-center rounded-lg bg-[#0EA5E9] px-3 text-xs font-semibold text-white hover:bg-[#0284C7]"
=======
          className="inline-flex h-8 items-center rounded-lg bg-[#0EA5E9] px-2 text-xs font-semibold text-white hover:bg-[#0284C7] sm:px-3"
>>>>>>> origin/responsive
        >
          Sign Up
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <span className="hidden items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 sm:inline-flex dark:border-[#1E3B6B] dark:bg-[#0B2145] dark:text-white">
        <User className="h-3.5 w-3.5 text-sky-400" />
        {user.name}
      </span>
      <button
        type="button"
        onClick={() => void logout()}
        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200/80 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-[#1E3B6B] dark:text-slate-200 dark:hover:bg-[#113063]"
      >
        <LogOut className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Logout</span>
      </button>
    </div>
  );
}
