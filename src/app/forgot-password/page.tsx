'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, KeyRound } from 'lucide-react';
import { Suspense } from 'react';
import { authClient, useSession } from '@/lib/auth-client';

function ForgotPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const [email, setEmail] = useState('');

  useEffect(() => {
    if (session) {
      router.push('/');
    }
  }, [session, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await authClient.requestPasswordReset({
        email,
        redirectTo: '/reset-password',
      });
    } catch {
      // Swallow error to prevent user enumeration
    } finally {
      setLoading(false);
      setSubmitted(true);
    }
  };

  if (submitted) {
    return (
      <div className="bg-white p-8 rounded-3xl shadow-lg border border-stone-100 w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex p-3 bg-emerald-100 text-emerald-700 rounded-2xl mb-4">
            <KeyRound size={32} />
          </div>
          <h1 className="text-2xl font-bold text-stone-800">Check Your Email</h1>
          <p className="text-stone-500 text-sm mt-2">
            If an account exists for this address, you will receive a password reset link shortly.
          </p>
        </div>

        <div className="mt-6 text-center text-sm text-stone-500">
          <Link
            href={searchParams.get('callbackUrl') ? `/login?callbackUrl=${encodeURIComponent(searchParams.get('callbackUrl') as string)}` : '/login'}
            className="text-emerald-600 font-semibold hover:underline"
          >
            Back to login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-8 rounded-3xl shadow-lg border border-stone-100 w-full max-w-md">
      <div className="text-center mb-8">
        <div className="inline-flex p-3 bg-stone-100 text-stone-700 rounded-2xl mb-4">
          <KeyRound size={32} />
        </div>
        <h1 className="text-2xl font-bold text-stone-800">Forgot Password?</h1>
        <p className="text-stone-500 text-sm mt-2">
          Enter your email and we will send you a reset link
        </p>
      </div>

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
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
          {loading ? <Loader2 className="animate-spin" /> : 'Send Reset Link'}
        </button>
      </form>

      <div className="mt-6 text-center text-sm text-stone-500">
        <Link
          href={searchParams.get('callbackUrl') ? `/login?callbackUrl=${encodeURIComponent(searchParams.get('callbackUrl') as string)}` : '/login'}
          className="text-emerald-600 font-semibold hover:underline"
        >
          Back to login
        </Link>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4">
      <Suspense fallback={<Loader2 className="animate-spin" />}>
        <ForgotPasswordForm />
      </Suspense>
    </div>
  );
}
