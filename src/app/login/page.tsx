'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, LogIn } from 'lucide-react';
import { Suspense } from 'react';
import { signIn } from '@/lib/auth-client';

function LoginForm() {
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const callbackUrl = searchParams.get('callbackUrl');

  const getContextMessage = () => {
    if (!callbackUrl) return null;
    if (callbackUrl.startsWith('/share') || callbackUrl.startsWith('/recipes/create')) {
      return 'Log in to share your recipe with the community.';
    }
    if (callbackUrl.startsWith('/profile')) {
      return 'Log in to view your profile.';
    }
    return 'Please log in to continue.';
  };

  const contextMessage = getContextMessage();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    await signIn.email({
      email: formData.email,
      password: formData.password,
      callbackURL: searchParams.get('callbackUrl') || '/recipes',
      fetchOptions: {
        onError: (ctx) => {
          setError(ctx.error.message);
          setLoading(false);
        },
        onSuccess: () => {
          // router.push('/') handled by callbackURL
          setLoading(false);
        },
      },
    });
  };

  return (
    <div className="bg-white p-8 rounded-3xl shadow-lg border border-stone-100 w-full max-w-md">
      <div className="text-center mb-8">
        <div className="inline-flex p-3 bg-stone-100 text-stone-700 rounded-2xl mb-4">
          <LogIn size={32} aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-stone-900">Welcome back</h1>
        <p className="text-stone-600 text-sm mt-2">Log in to your account</p>
      </div>

      {contextMessage && (
        <div className="mb-4 p-3 bg-stone-100 text-stone-800 text-sm rounded-xl text-center">
          {contextMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="block text-sm font-semibold text-stone-800 mb-1">
              Email
            </label>
            <input
              id="login-email"
              autoComplete="email"
            type="email"
            required
            className="w-full rounded-xl border border-stone-300 px-3 py-2.5 focus:ring-2 focus:ring-tomato-600 focus:border-transparent bg-white"
            placeholder="you@example.com"
            value={formData.email}
            onChange={(e) =>
              setFormData({ ...formData, email: e.target.value })
            }
          />
        </div>

        <div>
          <label htmlFor="login-password" className="block text-sm font-semibold text-stone-800 mb-1">
              Password
            </label>
            <input
              id="login-password"
              autoComplete="current-password"
            type="password"
            required
            className="w-full rounded-xl border border-stone-300 px-3 py-2.5 focus:ring-2 focus:ring-tomato-600 focus:border-transparent bg-white"
            placeholder="••••••••"
            value={formData.password}
            onChange={(e) =>
              setFormData({ ...formData, password: e.target.value })
            }
          />
        </div>

        {error && (
          <div role="alert" className="p-3 bg-red-50 text-red-800 text-sm rounded-lg text-center">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-stone-800 hover:bg-stone-900 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 className="animate-spin" aria-label="Logging in" /> : 'Log in'}
        </button>

        <div className="text-right">
          <Link
            href="/forgot-password"
            className="text-sm text-tomato-700 hover:underline"
          >
            Forgot password?
          </Link>
        </div>
      </form>

      <div className="mt-6 text-center text-sm text-stone-600">
        Don&apos;t have an account?{' '}
        <Link
          href={searchParams.get('callbackUrl') ? `/register?callbackUrl=${encodeURIComponent(searchParams.get('callbackUrl') as string)}` : '/register'}
          className="text-tomato-700 font-semibold hover:underline"
        >
          Sign up
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4">
      <Suspense fallback={<Loader2 className="animate-spin" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
