'use client';

import { availableViews } from '@/lib/measures';
import { useKitchen } from './KitchenContext';

/** Switches between the recipe as written and converted measures. */
export function MeasureToggle() {
  const kitchen = useKitchen();
  if (!kitchen) return null;
  const options = availableViews(kitchen.source);

  return (
    <div>
      <div role="group" aria-label="Measures" className="grid grid-cols-2 rounded-2xl bg-stone-100 p-1 gap-1 max-w-md">
        {options.map((option) => {
          const active = kitchen.view === option.view;
          const isAussie = option.view === 'australian';
          return (
            <button
              key={option.view}
              type="button"
              aria-pressed={active}
              onClick={() => kitchen.setView(option.view)}
              className={`px-3 py-2 rounded-xl text-sm font-semibold leading-tight transition-colors ${
                active
                  ? isAussie
                    ? 'bg-tomato-600 text-white shadow-sm'
                    : 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-700 hover:bg-white/70'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-sm text-stone-600" aria-live="polite">
        {kitchen.view === 'australian'
          ? 'Converted to Australian measures: 250 ml cups, 20 ml tablespoons, grams and °C, with local ingredient names.'
          : kitchen.view === 'us'
            ? 'Shown in US cups (about 237 ml), ounces and °F.'
            : kitchen.source === 'us'
              ? 'Written in US measures. A US cup is about 237 ml and a US tablespoon is 15 ml.'
              : 'Written in Australian measures: a 250 ml cup and a 20 ml tablespoon.'}
      </p>
    </div>
  );
}
