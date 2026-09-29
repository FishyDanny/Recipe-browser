'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Loader2, Plus, X } from 'lucide-react';
import { Dialog } from './Dialog';
import { MEAL_TYPES, addDays, formatDayLabel, weekDays, type MealTypeKey } from '@/lib/meal-plan';

export interface MealPlanEntry {
  id: string;
  date: string;
  mealType: MealTypeKey;
  recipe: { id: string; title: string; slug: string; servings: number };
}

interface RecipeResult {
  id: string;
  title: string;
  slug: string;
}

interface Slot {
  date: string;
  mealType: MealTypeKey;
  label: string;
}

interface MealPlannerProps {
  /** Monday of the week shown, as YYYY-MM-DD. */
  week: string;
  /** Today in the cook's time zone, to mark the current day. */
  today: string;
  /** Called after the plan changes, so the shopping list can offer to update. */
  onPlanChange?: () => void;
}

interface ApiError {
  error?: string;
}

const slotKey = (date: string, mealType: MealTypeKey) => `${date}|${mealType}`;

export function MealPlanner({ week, today, onPlanChange }: MealPlannerProps) {
  const [entries, setEntries] = useState<MealPlanEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<RecipeResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const searchRequest = useRef(0);

  const days = weekDays(week);

  const loadWeek = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/meal-plans?start=${week}&end=${addDays(week, 6)}`);
      if (!res.ok) throw new Error(String(res.status));
      const data: MealPlanEntry[] = await res.json();
      setEntries(data);
    } catch {
      setLoadError("Couldn't load your meal plan. Refresh the page to try again.");
    } finally {
      setLoading(false);
    }
  }, [week]);

  useEffect(() => {
    // Loads the week shown; state is set once the request finishes.
    loadWeek().catch(() => undefined);
  }, [loadWeek]);

  useEffect(() => {
    if (!slot) return;
    const term = query.trim();
    const request = ++searchRequest.current;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const params = new URLSearchParams({ limit: '8' });
        if (term) params.set('search', term);
        const res = await fetch(`/api/recipes?${params.toString()}`);
        if (!res.ok) throw new Error(String(res.status));
        const data: RecipeResult[] = await res.json();
        if (request === searchRequest.current) setResults(data);
      } catch {
        if (request === searchRequest.current) setResults([]);
      } finally {
        if (request === searchRequest.current) setSearching(false);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query, slot]);

  const openSlot = (date: string, mealType: MealTypeKey, label: string) => {
    setSlot({ date, mealType, label });
    setQuery('');
    setResults([]);
    setDialogError(null);
  };

  const closeSlot = () => {
    if (saving) return;
    setSlot(null);
  };

  const addRecipe = async (recipe: RecipeResult) => {
    if (!slot || saving) return;
    setSaving(true);
    setDialogError(null);
    try {
      const res = await fetch('/api/meal-plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: slot.date, mealType: slot.mealType, recipeId: recipe.id }),
      });
      if (!res.ok) {
        const data: ApiError = await res.json().catch(() => ({}));
        setDialogError(data.error ?? "Couldn't add that meal. Try again.");
        return;
      }
      const entry: MealPlanEntry = await res.json();
      setEntries((current) => [...current, entry]);
      setSlot(null);
      onPlanChange?.();
    } catch {
      setDialogError("Couldn't reach RecipeBrowser. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const removeEntry = async (entry: MealPlanEntry) => {
    setRemoveError(null);
    const previous = entries;
    setEntries((current) => current.filter((item) => item.id !== entry.id));
    try {
      const res = await fetch(`/api/meal-plans/${entry.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(String(res.status));
      onPlanChange?.();
    } catch {
      setEntries(previous);
      setRemoveError(`Couldn't remove ${entry.recipe.title}. Try again.`);
    }
  };

  const bySlot = new Map(entries.map((entry) => [slotKey(entry.date, entry.mealType), entry]));

  return (
    <section aria-labelledby="meal-plan-heading" aria-busy={loading}>
      <h2 id="meal-plan-heading" className="text-2xl font-bold text-stone-900 mb-4">
        Meal plan
      </h2>

      {loadError && (
        <p role="alert" className="mb-4 text-red-700">
          {loadError}
        </p>
      )}
      {removeError && (
        <p role="alert" className="mb-4 text-red-700">
          {removeError}
        </p>
      )}

      <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {days.map((day) => {
          const dayLabel = formatDayLabel(day);
          const isToday = day === today;
          return (
            <li
              key={day}
              className={`rounded-2xl border bg-white p-4 ${isToday ? 'border-tomato-400 ring-1 ring-tomato-300' : 'border-stone-200'}`}
            >
              <h3 className="font-bold text-stone-900 flex items-baseline justify-between gap-2">
                {dayLabel}
                {isToday && <span className="text-xs font-semibold uppercase tracking-wide text-tomato-800">Today</span>}
              </h3>
              <dl className="mt-3 space-y-2">
                {MEAL_TYPES.map(({ key, label }) => {
                  const entry = bySlot.get(slotKey(day, key));
                  const slotName = `${dayLabel} ${label.toLowerCase()}`;
                  return (
                    <div key={key} className="flex items-start gap-2 min-h-9">
                      <dt className="w-20 shrink-0 pt-1.5 text-sm text-stone-600">{label}</dt>
                      <dd className="flex-1 min-w-0">
                        {entry ? (
                          <div className="flex items-start gap-1 rounded-lg bg-emerald-50 border border-emerald-100 px-2 py-1.5">
                            <Link
                              href={`/recipes/${entry.recipe.slug}`}
                              className="flex-1 min-w-0 text-sm font-medium text-emerald-900 hover:underline break-words"
                            >
                              {entry.recipe.title}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeEntry(entry)}
                              aria-label={`Remove ${entry.recipe.title} from ${slotName}`}
                              className="shrink-0 rounded p-0.5 text-stone-600 hover:text-red-700 hover:bg-white"
                            >
                              <X size={16} aria-hidden="true" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openSlot(day, key, slotName)}
                            disabled={loading}
                            aria-label={`Add a recipe for ${slotName}`}
                            className="w-full inline-flex items-center gap-1 rounded-lg border border-dashed border-stone-300 px-2 py-1.5 text-sm text-stone-600 hover:border-emerald-500 hover:text-emerald-800 disabled:opacity-50"
                          >
                            <Plus size={14} aria-hidden="true" /> Add
                          </button>
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </li>
          );
        })}
      </ol>

      {slot && (
        <Dialog title={`Add a recipe for ${slot.label}`} onClose={closeSlot} className="max-w-md">
          <label htmlFor="meal-plan-search" className="block text-sm font-semibold text-stone-800 mb-1">
            Search recipes
          </label>
          <input
            id="meal-plan-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Lamb shanks, pancakes..."
            className="w-full rounded-xl border border-stone-300 px-3 py-2.5 focus:ring-2 focus:ring-tomato-600 focus:border-transparent bg-white"
          />
          <p className="sr-only" role="status">
            {searching ? 'Searching' : `${results.length} recipes found`}
          </p>
          {dialogError && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {dialogError}
            </p>
          )}
          <ul className="mt-3 max-h-72 overflow-y-auto divide-y divide-stone-100">
            {results.map((recipe) => (
              <li key={recipe.id}>
                <button
                  type="button"
                  onClick={() => addRecipe(recipe)}
                  disabled={saving}
                  className="w-full text-left px-2 py-2.5 text-stone-900 hover:bg-emerald-50 rounded-lg disabled:opacity-60"
                >
                  {recipe.title}
                </button>
              </li>
            ))}
          </ul>
          {!searching && results.length === 0 && (
            <p className="mt-3 text-sm text-stone-600">No recipes match. Try another word.</p>
          )}
          {(searching || saving) && (
            <p className="mt-3 text-sm text-stone-600 inline-flex items-center gap-2">
              <Loader2 size={16} className="animate-spin" aria-hidden="true" /> {saving ? 'Adding' : 'Searching'}
            </p>
          )}
        </Dialog>
      )}
    </section>
  );
}
