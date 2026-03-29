import Link from 'next/link';
import { ChefHat, ArrowLeft, Dices } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4">
      <div className="text-center max-w-lg">
        <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-8 mx-auto shadow-sm">
          <ChefHat size={48} />
        </div>
        
        <h1 className="text-6xl font-black text-stone-800 tracking-tight mb-4">404</h1>
        <h2 className="text-2xl font-bold text-stone-700 mb-6">Looks like this recipe is missing!</h2>
        
        <p className="text-stone-500 mb-10 text-lg leading-relaxed">
          The page you&apos;re looking for might have been moved, deleted, or possibly never existed. Let&apos;s get you back to the kitchen.
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link 
            href="/"
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-stone-800 text-white px-8 py-4 rounded-xl font-bold hover:bg-stone-900 transition-colors shadow-md"
          >
            <ArrowLeft size={20} />
            Back to Home
          </Link>
          <Link 
            href="/api/recipes/random"
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-emerald-50 text-emerald-700 px-8 py-4 rounded-xl font-bold hover:bg-emerald-100 transition-colors border border-emerald-200 shadow-sm"
          >
            <Dices size={20} />
            Surprise Me
          </Link>
        </div>
      </div>
    </div>
  );
}
