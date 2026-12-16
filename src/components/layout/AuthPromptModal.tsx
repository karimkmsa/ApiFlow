'use client';

import Link from 'next/link';
import { Lock, X } from 'lucide-react';

interface AuthPromptModalProps {
  isOpen: boolean;
  actionText?: string;
  onClose: () => void;
}

export function AuthPromptModal({
  isOpen,
  actionText = 'save requests and manage workspaces',
  onClose,
}: AuthPromptModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-[#1E2D4A] dark:bg-[#0B172E]">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/15 text-sky-500">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Sign in required
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Guest Session can test requests freely
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-[#132342]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
          Please log in or create an account to {actionText}.
        </p>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 dark:border-[#1E2D4A] dark:text-slate-300"
          >
            Continue as Guest
          </button>
          <Link
            href="/login"
            onClick={onClose}
            className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-center text-xs font-semibold text-sky-600 dark:text-sky-400"
          >
            Login
          </Link>
          <Link
            href="/register"
            onClick={onClose}
            className="rounded-lg bg-[#0EA5E9] px-4 py-2 text-center text-xs font-semibold text-white hover:bg-[#0284C7]"
          >
            Sign Up
          </Link>
        </div>
      </div>
    </div>
  );
}