'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, LogIn } from 'lucide-react';
import { Suspense } from 'react';
import { signIn } from '@/lib/auth-client';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const [registered, setRegistered] = useState(false);
  useEffect(() => {
    if (searchParams.get('registered')) {
      setRegistered(true);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    await signIn.email({
      email: formData.email,
      password: formData.password,
      callbackURL: '/recipes', // Redirect to recipes feed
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
          <LogIn size={32} />
        </div>
        <h1 className="text-2xl font-bold text-stone-800">Welcome Back</h1>
        <p className="text-stone-500 text-sm mt-2">Log in to your account</p>
      </div>

      {registered && (
        <div className="mb-4 p-3 bg-emerald-50 text-emerald-700 text-sm rounded-lg text-center font-medium">
          Account created! Please log in.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-stone-600 mb-1">
            Email
          </label>
          <input
            type="email"
            required
            className="w-full rounded-xl border-stone-200 focus:ring-emerald-500 focus:border-emerald-500 bg-stone-50"
            placeholder="chef@kitchen.com"
            value={formData.email}
            onChange={(e) =>
              setFormData({ ...formData, email: e.target.value })
            }
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-600 mb-1">
            Password
          </label>
          <input
            type="password"
            required
            className="w-full rounded-xl border-stone-200 focus:ring-emerald-500 focus:border-emerald-500 bg-stone-50"
            placeholder="••••••••"
            value={formData.password}
            onChange={(e) =>
              setFormData({ ...formData, password: e.target.value })
            }
          />
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg text-center">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-stone-800 hover:bg-stone-900 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 className="animate-spin" /> : 'Log In'}
        </button>
      </form>

      <div className="mt-6 text-center text-sm text-stone-500">
        Don't have an account?{' '}
        <Link
          href="/register"
          className="text-emerald-600 font-semibold hover:underline"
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
