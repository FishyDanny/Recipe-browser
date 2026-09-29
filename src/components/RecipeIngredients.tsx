'use client';

import { Minus, Plus } from 'lucide-react';
import { convertIngredient, type IngredientInput, type MeasureSystem } from '@/lib/measures';
import { KitchenProvider, MAX_SERVINGS, useKitchen } from './kitchen/KitchenContext';
import { MeasureToggle } from './kitchen/MeasureToggle';

interface RecipeIngredientsProps {
  initialIngredients: IngredientInput[];
  baseServings: number;
  /** Which measures the recipe was written in. Defaults to Australian metric. */
  source?: MeasureSystem;
}

export function ServingsStepper({ id = 'servings' }: { id?: string }) {
  const kitchen = useKitchen();
  if (!kitchen) return null;
  const { servings, setServings } = kitchen;

  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={() => setServings(servings - 1)}
        disabled={servings <= 1}
        aria-label="Fewer servings"
        className="h-10 w-10 inline-flex items-center justify-center rounded-full border border-stone-300 bg-white text-stone-800 hover:bg-stone-100 disabled:opacity-40"
      >
        <Minus size={16} aria-hidden="true" />
      </button>
      <label htmlFor={id} className="sr-only">
        Servings
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_SERVINGS}
        value={servings}
        onChange={(event) => setServings(Number.parseInt(event.target.value, 10))}
        className="w-14 rounded-lg border border-stone-300 bg-white py-1.5 text-center font-bold text-stone-900"
      />
      <button
        type="button"
        onClick={() => setServings(servings + 1)}
        disabled={servings >= MAX_SERVINGS}
        aria-label="More servings"
        className="h-10 w-10 inline-flex items-center justify-center rounded-full border border-stone-300 bg-white text-stone-800 hover:bg-stone-100 disabled:opacity-40"
      >
        <Plus size={16} aria-hidden="true" />
      </button>
      <span className="text-sm text-stone-700">servings</span>
    </div>
  );
}

function IngredientsPanel({ ingredients }: { ingredients: IngredientInput[] }) {
  const kitchen = useKitchen();
  if (!kitchen) return null;
  const options = { source: kitchen.source, view: kitchen.view, factor: kitchen.factor };
  const showingConversion = kitchen.view !== 'as-written';

  return (
    <section aria-labelledby="ingredients-heading">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 id="ingredients-heading" className="text-2xl font-bold text-stone-900">
          Ingredients
        </h2>
        <ServingsStepper />
      </div>
      <div className="mb-5">
        <MeasureToggle />
      </div>

      {ingredients.length === 0 ? (
        <p className="text-stone-600">No ingredients listed yet.</p>
      ) : (
        <ul className="divide-y divide-stone-200 border-y border-stone-200" data-testid="ingredient-list">
          {ingredients.map((ingredient, index) => {
            const shown = convertIngredient(ingredient, options);
            const original = convertIngredient(ingredient, { ...options, view: 'as-written' });
            const changed = showingConversion && (shown.converted || shown.renamed);
            return (
              <li key={`${ingredient.name}-${index}`} className="py-3 flex gap-3">
                <span className="mt-2 h-2 w-2 rounded-full bg-tomato-500 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-stone-900">
                    {shown.quantity && <span className="font-bold">{shown.quantity}</span>}
                    {shown.unit && <span className="font-semibold text-stone-700"> {shown.unit}</span>}
                    <span> {shown.name}</span>
                    {shown.equivalent && <span className="text-stone-600"> ({shown.equivalent})</span>}
                  </p>
                  {changed && (
                    <p className="text-sm text-stone-600">
                      was {[original.quantity, original.unit, original.name].filter(Boolean).join(' ')}
                    </p>
                  )}
                  {shown.note && showingConversion && <p className="text-sm text-stone-600">{shown.note}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/**
 * Ingredient list with servings scaling and measure conversion. Uses the
 * surrounding KitchenProvider when there is one (so Cook Mode and the method
 * stay in step), otherwise provides its own.
 */
export function RecipeIngredients({ initialIngredients, baseServings, source = 'metric' }: RecipeIngredientsProps) {
  const kitchen = useKitchen();
  if (kitchen) return <IngredientsPanel ingredients={initialIngredients} />;
  return (
    <KitchenProvider source={source} baseServings={baseServings}>
      <IngredientsPanel ingredients={initialIngredients} />
    </KitchenProvider>
  );
}
