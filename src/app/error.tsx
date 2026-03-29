'use client'; // Error components must be Client Components

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Sentry will automatically capture this if configured, but it's good practice
    // to manually log it here or stringify it for edge analytics.
    console.error('Captured in Global Error Boundary:', error);
  }, [error]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-stone-50 px-4">
      <div className="bg-white p-8 sm:p-12 rounded-3xl shadow-xl max-w-lg w-full text-center border border-stone-100 relative overflow-hidden">
        {/* Decorative background element */}
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-rose-50 rounded-full blur-2xl" />
        
        <div className="inline-flex p-4 bg-rose-100 text-rose-600 rounded-full mb-6 relative z-10">
          <AlertTriangle size={48} />
        </div>
        
        <h1 className="text-3xl font-black text-stone-900 mb-3 tracking-tight">Something went wrong</h1>
        
        <p className="text-stone-500 mb-8 max-w-sm mx-auto leading-relaxed">
          We&apos;ve encountered an unexpected issue while loading this page. Our team has been notified.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={() => reset()}
            className="flex items-center justify-center gap-2 bg-stone-800 text-white px-6 py-3 rounded-xl font-bold hover:bg-stone-900 transition-colors shadow-sm w-full sm:w-auto"
          >
            <RotateCcw size={18} />
            Try Again
          </button>
          
          <Link
            href="/"
            className="flex items-center justify-center gap-2 bg-stone-100 text-stone-700 px-6 py-3 rounded-xl font-bold hover:bg-stone-200 transition-colors w-full sm:w-auto"
          >
            <Home size={18} />
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
