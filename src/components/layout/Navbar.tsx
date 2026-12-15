"use client";

import Link from "next/link";
import { ChevronRight, LogOut, Menu, Moon, Sun, User } from "lucide-react";
import { useThemeStore } from "@/store/useThemeStore";
import { useAuthStore } from "@/store/useAuthStore";
import { ApiFlowLogo } from "./ApiFlowLogo";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

interface NavbarProps {
  breadcrumbLabel?: string;
  onOpenMobileMenu?: () => void;
}

export function Navbar({
  breadcrumbLabel = "Workspaces > All Workspaces",
  onOpenMobileMenu,
}: NavbarProps) {
  const { theme, toggleTheme } = useThemeStore();
  const { user, isAuthenticated, logout } = useAuthStore();

  const trailParts = breadcrumbLabel
    .split(">")
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md dark:border-[#162C52] dark:bg-[#061329]/90">
      <div className="flex min-w-0 items-center gap-2.5">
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

        <span className="text-slate-300 dark:text-sky-300/35">/</span>

        <nav className="flex min-w-0 items-center gap-1.5 text-xs">
          {trailParts.map((part, idx) => {
            const isLast = idx === trailParts.length - 1;
            return (
              <span
                key={`${part}-${idx}`}
                className="flex min-w-0 items-center gap-1.5"
              >
                {idx > 0 && (
                  <span className="text-slate-400 dark:text-sky-300/45">
                    {idx === 1 ? (
                      "/"
                    ) : (
                      <ChevronRight className="inline h-3.5 w-3.5" />
                    )}
                  </span>
                )}
                <span
                  className={`truncate ${
                    isLast
                      ? "font-semibold text-slate-900 dark:text-white"
                      : "text-sky-600/80 dark:text-sky-300/75"
                  }`}
                >
                  {part}
                </span>
              </span>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-700 transition hover:bg-slate-100 dark:border-[#1E3B6B] dark:bg-[#0B2145] dark:text-sky-200 dark:hover:bg-[#113063]"
          aria-label="Toggle theme"
          title={
            theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
          }
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4 text-amber-300" />
          ) : (
            <Moon className="h-4 w-4 text-slate-700" />
          )}
        </button>

        {isAuthenticated && user ? (
          <div className="flex items-center gap-1.5">
            <span className="hidden items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 sm:inline-flex dark:border-[#1E3B6B] dark:bg-[#0B2145] dark:text-white">
              <User className="h-3.5 w-3.5 text-sky-400" />
              {user.name}
            </span>
            <button
              type="button"
              onClick={() => {
                logout();
                void useWorkspaceStore.getState().fetchWorkspaces();
              }}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200/80 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-[#1E3B6B] dark:text-slate-200 dark:hover:bg-[#113063]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <Link
              href="/login"
              className="inline-flex h-8 items-center rounded-lg border border-slate-200/80 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-[#1E3B6B] dark:bg-[#0B2145] dark:text-slate-100 dark:hover:bg-[#113063]"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="inline-flex h-8 items-center rounded-lg bg-[#0EA5E9] px-3 text-xs font-semibold text-white hover:bg-[#0284C7]"
            >
              Sign Up
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
