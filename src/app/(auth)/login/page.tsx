'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Mail } from 'lucide-react';
import { AuthPageLayout } from '@/components/layout/AuthPageLayout';
import { useAuthStore } from '@/store/useAuthStore';

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const isSubmitting = useAuthStore((state) => state.isSubmitting);
  const error = useAuthStore((state) => state.error);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const success = await login(email, password);
    if (success) router.push('/workspaces');
  }

  return (
    <AuthPageLayout
      title="Log in to ApiFlow"
      subtitle="Access your API workspaces and saved HTTP requests."
    >
      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium">Email</label>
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
          <label className="mb-1.5 block text-xs font-medium">Password</label>
          <div className="relative">
            <Lock className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-[#0EA5E9] dark:border-[#1E2D4A] dark:bg-[#081226]"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-[#0EA5E9] py-2 text-xs font-semibold text-white hover:bg-[#0284C7] disabled:opacity-60"
        >
          {isSubmitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
        Don&apos;t have an account?{' '}
        <Link href="/register" className="font-semibold text-[#0EA5E9]">
          Create an account
        </Link>
      </p>
    </AuthPageLayout>
  );
}
