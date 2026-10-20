'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Check,
  Star,
  Calendar,
  ShoppingCart,
  Flame,
  Search,
  WifiOff,
  Sparkles,
  Crown,
  Loader2,
} from 'lucide-react';
import { Suspense } from 'react';

const FREE_FEATURES = [
  { text: 'Browse unlimited recipes', included: true },
  { text: 'Save up to 20 favorites', included: true },
  { text: 'Basic search & filters', included: true },
  { text: 'Cook mode (with affiliate links)', included: true },
  { text: 'Comment & rate recipes', included: true },
  { text: 'Unlimited favorites', included: false },
  { text: 'Advanced search (diet, macros, allergens)', included: false },
  { text: 'Meal planner', included: false },
  { text: 'Auto shopping list', included: false },
  { text: 'Nutrition breakdown', included: false },
  { text: 'Ad-free cook mode', included: false },
  { text: 'Offline access', included: false },
];

const PRO_FEATURES = [
  { icon: Star, text: 'Unlimited favorites', desc: 'Save as many recipes as you want' },
  { icon: Search, text: 'Advanced search', desc: 'Filter by diet, macros, allergens, skill level' },
  { icon: Calendar, text: 'Meal planner', desc: 'Drag recipes into a weekly calendar' },
  { icon: ShoppingCart, text: 'Auto shopping list', desc: 'Aggregates ingredients across your meal plan' },
  { icon: Flame, text: 'Nutrition breakdown', desc: 'Calories, protein, carbs, fat per serving' },
  { icon: WifiOff, text: 'Offline access', desc: 'Download recipes for the kitchen with no signal' },
  { icon: Sparkles, text: 'Ad-free cook mode', desc: 'Focus on cooking, no distractions' },
];

function ProPageContent() {
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState<'monthly' | 'yearly' | null>(null);
  const [isPro, setIsPro] = useState(false);

  useState(() => {
    fetch('/api/stripe/subscription-status')
      .then((res) => res.ok ? res.json() : { isPro: false })
      .then((data) => setIsPro(data.isPro))
      .catch(() => setIsPro(false));
  });

  const handleSubscribe = async (billing: 'monthly' | 'yearly') => {
    setLoading(billing);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planKey: 'pro', billing }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        // No checkout URL (for example payments are off and the route
        // answered 503): release the button instead of spinning forever.
        setLoading(null);
      }
    } catch {
      setLoading(null);
    }
  };

  const handleManage = async () => {
    try {
      const res = await fetch('/api/stripe/portal', { method: 'POST' });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="container mx-auto px-4 py-16 max-w-4xl">
        {/* Success/cancel banners */}
        {searchParams.get('success') && (
          <div className="mb-8 p-4 bg-emerald-50 text-emerald-800 rounded-xl text-center font-medium">
            Welcome to Pro! Your subscription is now active.
          </div>
        )}
        {searchParams.get('canceled') && (
          <div className="mb-8 p-4 bg-stone-100 text-stone-600 rounded-xl text-center">
            Checkout was canceled. You can subscribe anytime.
          </div>
        )}

        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex p-4 bg-emerald-100 text-emerald-700 rounded-2xl mb-4">
            <Crown size={40} />
          </div>
          <h1 className="text-4xl font-black text-stone-800 tracking-tight mb-3">
            Recipe Browser Pro
          </h1>
          <p className="text-stone-500 text-lg max-w-xl mx-auto">
            Unlock the full potential of your kitchen with advanced planning, nutrition, and search tools.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-2 gap-6 mb-16">
          {/* Free */}
          <div className="bg-white rounded-2xl border border-stone-200 p-8">
            <h2 className="text-lg font-bold text-stone-800 mb-1">Free</h2>
            <p className="text-stone-500 text-sm mb-6">Get started with the basics</p>
            <div className="text-3xl font-black text-stone-800 mb-6">
              $0<span className="text-sm font-normal text-stone-400">/mo</span>
            </div>
            <ul className="space-y-3">
              {FREE_FEATURES.map((feature) => (
                <li key={feature.text} className="flex items-start gap-2 text-sm">
                  <Check
                    size={16}
                    className={feature.included ? 'text-emerald-600 mt-0.5 shrink-0' : 'text-stone-300 mt-0.5 shrink-0'}
                  />
                  <span className={feature.included ? 'text-stone-700' : 'text-stone-400'}>
                    {feature.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Pro */}
          <div className="bg-white rounded-2xl border-2 border-emerald-500 p-8 relative shadow-lg">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-xs font-bold px-3 py-1 rounded-full">
              RECOMMENDED
            </div>
            <h2 className="text-lg font-bold text-stone-800 mb-1">Pro</h2>
            <p className="text-stone-500 text-sm mb-6">For serious home cooks</p>
            <div className="flex items-baseline gap-3 mb-6">
              <span className="text-3xl font-black text-stone-800">
                $6.99<span className="text-sm font-normal text-stone-400">/mo</span>
              </span>
              <span className="text-sm text-emerald-600 font-medium">
                or $59.99/yr (save 28%)
              </span>
            </div>

            {isPro ? (
              <button
                onClick={handleManage}
                className="w-full bg-stone-800 text-white font-bold py-3 rounded-xl hover:bg-stone-900 transition-colors mb-6"
              >
                Manage Subscription
              </button>
            ) : (
              <div className="flex flex-col gap-3 mb-6">
                <button
                  onClick={() => handleSubscribe('monthly')}
                  disabled={loading !== null}
                  className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading === 'monthly' ? <Loader2 size={18} className="animate-spin" /> : null}
                  Subscribe Monthly
                </button>
                <button
                  onClick={() => handleSubscribe('yearly')}
                  disabled={loading !== null}
                  className="w-full bg-emerald-50 text-emerald-700 font-bold py-3 rounded-xl hover:bg-emerald-100 transition-colors border border-emerald-200 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading === 'yearly' ? <Loader2 size={18} className="animate-spin" /> : null}
                  Subscribe Yearly (Save 28%)
                </button>
              </div>
            )}

            <ul className="space-y-3">
              {PRO_FEATURES.map((feature) => (
                <li key={feature.text} className="flex items-start gap-2 text-sm">
                  <feature.icon size={16} className="text-emerald-600 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-stone-700 font-medium">{feature.text}</span>
                    <p className="text-stone-400 text-xs">{feature.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Feature showcase */}
        <div className="text-center">
          <h2 className="text-2xl font-bold text-stone-800 mb-8">Everything in Pro</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {PRO_FEATURES.map((feature) => (
              <div key={feature.text} className="bg-white p-6 rounded-2xl border border-stone-100">
                <feature.icon size={24} className="text-emerald-600 mb-3" />
                <h3 className="font-bold text-stone-800 mb-1">{feature.text}</h3>
                <p className="text-stone-500 text-sm">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 text-center text-sm text-stone-400">
          <Link href="/" className="hover:text-stone-600 transition-colors">Back to Home</Link>
        </div>
      </div>
    </div>
  );
}

export default function ProPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-stone-400" /></div>}>
      <ProPageContent />
    </Suspense>
  );
}