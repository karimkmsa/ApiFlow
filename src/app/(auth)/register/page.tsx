"use client";
import { Lock, Mail, Moon, Sun, User } from "lucide-react";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiFlowLogo } from "@/components/layout/ApiFlowLogo";
import { useAuthStore } from "@/store/useAuthStore";
import { useThemeStore } from "@/store/useThemeStore";

export default function RegisterPage() {
  const router = useRouter();
  const { register, isSubmitting, error } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError("");
    if (password !== confirmPassword) {
      setLocalError("Passwords do not match.");
      return;
    }
    const success = await register(name, email, password);
    if (success) router.push("/workspaces");
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] dark:bg-[#071124]">
      <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 dark:border-[#16233B] dark:bg-[#081226]">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <ApiFlowLogo variant="full" height={38} />
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-[#1E2D4A]"
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>
      </header>

      <main className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#1E2D4A] dark:bg-[#0B172E]">
          <h1 className="text-lg font-bold">Create your ApiFlow account</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Start organizing workspaces and testing HTTP requests.
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium">
                Full name
              </label>
              <div className="relative">
                <User className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ranim Mohamed"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-[#0EA5E9] dark:border-[#1E2D4A] dark:bg-[#081226]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Email</label>
              <div className="relative">
                <Mail className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.dev"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-[#0EA5E9] dark:border-[#1E2D4A] dark:bg-[#081226]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Password</label>
              <div className="relative">
                <Lock className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-[#0EA5E9] dark:border-[#1E2D4A] dark:bg-[#081226]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">
                Confirm password
              </label>
              <div className="relative">
                <Lock className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-[#0EA5E9] dark:border-[#1E2D4A] dark:bg-[#081226]"
                />
              </div>
            </div>
            {(localError || error) && (
              <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400">
                {localError || error}
              </p>
            )}
             <button
               type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-[#0EA5E9] py-2 text-xs font-semibold text-white hover:bg-[#0284C7] disabled:opacity-60"
             >
              {isSubmitting ? 'Creating account...' : 'Create Account'}
             </button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-[#0EA5E9]">
              Log in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
