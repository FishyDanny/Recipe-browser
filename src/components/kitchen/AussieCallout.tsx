'use client';

import { useKitchen } from './KitchenContext';

/** Banner on US recipes offering the one-tap conversion. */
export function AussieCallout() {
  const kitchen = useKitchen();
  if (!kitchen || kitchen.source !== 'us') return null;
  const converted = kitchen.view === 'australian';

  const toggle = () => {
    kitchen.setView(converted ? 'as-written' : 'australian');
    document.getElementById('ingredients-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="rounded-2xl border border-tomato-200 bg-tomato-50 p-4 md:p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
      <div>
        <p className="font-semibold text-stone-900">
          {converted ? 'Showing Australian measures' : 'This recipe is written in US cups, sticks and °F'}
        </p>
        <p className="text-sm text-stone-700">
          {converted
            ? 'Cups and sticks are now grams and millilitres, spoons are Australian, the oven is in °C, and US ingredient names are swapped for the ones on Australian supermarket shelves.'
            : 'A US cup is about 237 ml and a US tablespoon is 15 ml, so Australian measuring cups and spoons come out wrong.'}
        </p>
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={converted}
        className={`shrink-0 px-5 py-3 rounded-full font-semibold transition-colors ${
          converted ? 'bg-white border border-stone-300 text-stone-800 hover:bg-stone-100' : 'bg-tomato-600 text-white hover:bg-tomato-700'
        }`}
      >
        {converted ? 'Show the original' : 'Cook it the Aussie way'}
      </button>
    </div>
  );
}
