'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, ChefHat } from 'lucide-react';
import { signUp } from '@/lib/auth-client';

export default function RegisterPage() {
  const router = useRouter();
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
      callbackURL: '/login?registered=true',
      fetchOptions: {
        onError: (ctx) => {
          setError(ctx.error.message);
          setLoading(false);
        },
        onSuccess: () => {
          setLoading(false);
          router.push('/login?registered=true');
        },
      },
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4">
      <div className="bg-white p-8 rounded-3xl shadow-lg border border-stone-100 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex p-3 bg-emerald-100 text-emerald-700 rounded-2xl mb-4">
            <ChefHat size={32} />
          </div>
          <h1 className="text-2xl font-bold text-stone-800">
            Join RecipeBrowser
          </h1>
          <p className="text-stone-500 text-sm mt-2">
            Start your culinary journey today
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-600 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              className="w-full rounded-xl border-stone-200 focus:ring-emerald-500 focus:border-emerald-500 bg-stone-50"
              placeholder="Gordon Ramsay"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
            />
          </div>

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
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="animate-spin" /> : 'Create Account'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-stone-500">
          Already have an account?{' '}
          <Link
            href="/login"
            className="text-emerald-600 font-semibold hover:underline"
          >
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
}
