'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, ChefHat } from 'lucide-react';
import { Suspense } from 'react';
import { signUp } from '@/lib/auth-client';

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    await signUp.email({
      email: formData.email,
      password: formData.password,
      name: formData.name,
      callbackURL: searchParams.get('callbackUrl') || '/recipes',
      fetchOptions: {
        onError: (ctx) => {
          setError(ctx.error.message);
          setLoading(false);
        },
        onSuccess: () => {
          setLoading(false);
          // Refresh so the server-rendered header picks up the new session.
          router.push(searchParams.get('callbackUrl') || '/recipes');
          router.refresh();
        },
      },
    });
  };

  return (
    <div className="bg-white p-8 rounded-3xl shadow-lg border border-stone-100 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex p-3 bg-emerald-100 text-emerald-700 rounded-2xl mb-4">
            <ChefHat size={32} aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-stone-800">
            Join RecipeBrowser
          </h1>
          <p className="text-stone-600 text-sm mt-2">
            Free during the beta. Keep your family&apos;s recipes in one place.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="register-name" className="block text-sm font-semibold text-stone-800 mb-1">
              Your name
            </label>
            <input
              id="register-name"
              autoComplete="name"
              type="text"
              required
              maxLength={30}
              aria-describedby="register-name-hint"
              className="w-full rounded-xl border border-stone-300 px-3 py-2.5 focus:ring-2 focus:ring-tomato-600 focus:border-transparent bg-white"
              placeholder="e.g. Kate"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
            />
            <p id="register-name-hint" className="text-xs text-stone-600 mt-1">Shown on your recipes and comments.</p>
          </div>

          <div>
            <label htmlFor="register-email" className="block text-sm font-semibold text-stone-800 mb-1">
              Email
            </label>
            <input
              id="register-email"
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
            <label htmlFor="register-password" className="block text-sm font-semibold text-stone-800 mb-1">
              Password
            </label>
            <input
              id="register-password"
              autoComplete="new-password"
              minLength={8}
              aria-describedby="register-password-hint"
              type="password"
              required
              className="w-full rounded-xl border border-stone-300 px-3 py-2.5 focus:ring-2 focus:ring-tomato-600 focus:border-transparent bg-white"
              placeholder="••••••••"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
            />
            <p id="register-password-hint" className="text-xs text-stone-600 mt-1">At least 8 characters.</p>
          </div>

          {error && (
            <div role="alert" className="p-3 bg-red-50 text-red-800 text-sm rounded-lg text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-tomato-600 hover:bg-tomato-700 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="animate-spin" aria-label="Creating your account" /> : 'Create account'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-stone-600">
          Already have an account?{' '}
          <Link
            href={searchParams.get('callbackUrl') ? `/login?callbackUrl=${encodeURIComponent(searchParams.get('callbackUrl') as string)}` : '/login'}
            className="text-tomato-700 font-semibold hover:underline"
          >
            Log in
          </Link>
        </div>
      </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4">
      <Suspense fallback={<Loader2 className="animate-spin" />}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
