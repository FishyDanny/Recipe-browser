'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, Eye, EyeOff, Lock } from 'lucide-react';
import { Suspense } from 'react';
import { authClient } from '@/lib/auth-client';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    await authClient.resetPassword({
      newPassword: password,
      token: token || '',
      fetchOptions: {
        onError: (ctx) => {
          setError(ctx.error.message);
          setLoading(false);
        },
        onSuccess: () => {
          setSuccess(true);
          setLoading(false);
        },
      },
    });
  };

  if (!token) {
    return (
      <div className="bg-white p-8 rounded-3xl shadow-lg border border-stone-100 w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex p-3 bg-red-100 text-red-700 rounded-2xl mb-4">
            <Lock size={32} />
          </div>
          <h1 className="text-2xl font-bold text-stone-800">
            Invalid or Expired Link
          </h1>
          <p className="text-stone-500 text-sm mt-2">
            This password reset link is invalid or has expired.
          </p>
        </div>

        <div className="mt-6 text-center text-sm text-stone-500">
          <Link
            href="/forgot-password"
            className="text-emerald-600 font-semibold hover:underline"
          >
            Request a new reset link
          </Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="bg-white p-8 rounded-3xl shadow-lg border border-stone-100 w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex p-3 bg-emerald-100 text-emerald-700 rounded-2xl mb-4">
            <Lock size={32} />
          </div>
          <h1 className="text-2xl font-bold text-stone-800">
            Password Reset Successfully
          </h1>
          <p className="text-stone-500 text-sm mt-2">
            Your password has been updated. You can now log in with your new password.
          </p>
        </div>

        <div className="mt-6 text-center text-sm text-stone-500">
          <Link
            href="/login"
            className="text-emerald-600 font-semibold hover:underline"
          >
            Go to login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-8 rounded-3xl shadow-lg border border-stone-100 w-full max-w-md">
      <div className="text-center mb-8">
        <div className="inline-flex p-3 bg-stone-100 text-stone-700 rounded-2xl mb-4">
          <Lock size={32} />
        </div>
        <h1 className="text-2xl font-bold text-stone-800">Reset Password</h1>
        <p className="text-stone-500 text-sm mt-2">
          Enter your new password below
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-stone-600 mb-1">
            New Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              className="w-full rounded-xl border-stone-200 focus:ring-emerald-500 focus:border-emerald-500 bg-stone-50 pr-10"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-600 mb-1">
            Confirm Password
          </label>
          <div className="relative">
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              required
              className="w-full rounded-xl border-stone-200 focus:ring-emerald-500 focus:border-emerald-500 bg-stone-50 pr-10"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
              aria-label={
                showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
              }
            >
              {showConfirmPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </div>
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
          {loading ? (
            <Loader2 className="animate-spin" />
          ) : (
            'Reset Password'
          )}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4">
      <Suspense fallback={<Loader2 className="animate-spin" />}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
