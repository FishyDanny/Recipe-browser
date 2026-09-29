'use client';

import { useState, useEffect, useCallback } from 'react';
import { Calendar, Plus, X, Loader2 } from 'lucide-react';
import type { MealType } from '@prisma/client';

interface MealPlanEntry {
  id: string;
  date: string;
  mealType: MealType;
  recipe: { id: string; title: string; slug: string; photos: string | null };
}

interface MealPlannerProps {
  isPro: boolean;
}

const MEAL_TYPES: { key: MealType; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snack', label: 'Snack' },
];

function getWeekDays(): Date[] {
  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(startOfWeek);
    day.setDate(startOfWeek.getDate() + i);
    return day;
  });
}

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

function formatDayLabel(date: Date): string {
  return date.toLocaleDateString('en-AU', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function MealPlanner({ isPro }: MealPlannerProps) {
  const [plans, setPlans] = useState<MealPlanEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState<string | null>(null); // key: "date-mealType"
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ id: string; title: string; slug: string }[]>([]);

  const [weekDays] = useState(getWeekDays);

  const fetchWeekPlans = useCallback(async () => {
    try {
      const start = formatDate(weekDays[0]);
      const end = formatDate(weekDays[6]);
      const res = await fetch(`/api/meal-plans?start=${start}&end=${end}`);
      if (res.ok) {
        const data = await res.json();
        setPlans(data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [weekDays]);

  useEffect(() => {
    // Load this week's plan once on mount; state updates happen after the fetch resolves.
    fetchWeekPlans().catch(() => undefined);
  }, [fetchWeekPlans]);

  async function searchRecipes(query: string) {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await fetch(`/api/recipes?search=${encodeURIComponent(query)}&limit=5`);
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data);
      }
    } catch {
      // ignore
    }
  }

  async function addPlan(date: string, mealType: MealType, recipeId: string) {
    setAdding(`${date}-${mealType}`);
    try {
      const res = await fetch('/api/meal-plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, mealType, recipeId }),
      });
      if (res.ok) {
        await fetchWeekPlans();
      }
    } catch {
      // ignore
    } finally {
      setAdding(null);
      setSearchQuery('');
      setSearchResults([]);
    }
  }

  async function removePlan(planId: string) {
    try {
      const res = await fetch(`/api/meal-plans/${planId}`, { method: 'DELETE' });
      if (res.ok) {
        setPlans((prev) => prev.filter((p) => p.id !== planId));
      }
    } catch {
      // ignore
    }
  }

  if (!isPro) {
    return (
      <div className="bg-stone-50 rounded-2xl border border-stone-200 p-8 text-center">
        <Calendar size={32} className="text-stone-400 mx-auto mb-3" />
        <h3 className="font-bold text-stone-800 mb-1">Meal Planner</h3>
        <p className="text-stone-500 text-sm mb-4">
          Plan your week with drag-and-drop recipe scheduling.
        </p>
        <a
          href="/pro"
          className="inline-block bg-emerald-600 text-white px-6 py-2 rounded-full font-bold text-sm hover:bg-emerald-700 transition-colors"
        >
          Upgrade to Pro
        </a>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="animate-spin text-stone-400" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-6">
      <div className="flex items-center gap-2 mb-6">
        <Calendar size={24} className="text-emerald-600" />
        <h2 className="text-xl font-bold text-stone-800">Meal Planner</h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="p-2 text-left text-xs font-semibold text-stone-500 uppercase w-24">Meal</th>
              {weekDays.map((day) => (
                <th key={formatDate(day)} className="p-2 text-center text-xs font-semibold text-stone-500">
                  {formatDayLabel(day)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MEAL_TYPES.map(({ key, label }) => (
              <tr key={key} className="border-t border-stone-100">
                <td className="p-2 text-sm font-medium text-stone-600 align-top">{label}</td>
                {weekDays.map((day) => {
                  const date = formatDate(day);
                  const cellKey = `${date}-${key}`;
                  const plan = plans.find((p) => p.date === date && p.mealType === key);
                  const isAddingToCell = adding === cellKey;

                  return (
                    <td key={cellKey} className="p-1 align-top min-w-[120px]">
                      {plan ? (
                        <div className="bg-emerald-50 rounded-lg p-2 text-xs">
                          <div className="font-medium text-emerald-800 truncate">{plan.recipe.title}</div>
                          <button
                            onClick={() => removePlan(plan.id)}
                            className="mt-1 text-stone-400 hover:text-red-500 transition-colors"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ) : (
                        <div className="relative">
                          {isAddingToCell ? (
                            <div className="bg-stone-50 rounded-lg p-2">
                              <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => {
                                  setSearchQuery(e.target.value);
                                  searchRecipes(e.target.value);
                                }}
                                placeholder="Search recipes..."
                                className="w-full text-xs border border-stone-200 rounded px-2 py-1 mb-1"
                                autoFocus
                              />
                              {searchResults.length > 0 && (
                                <div className="absolute z-10 left-0 right-0 bg-white border border-stone-200 rounded-lg shadow-lg mt-1">
                                  {searchResults.map((recipe) => (
                                    <button
                                      key={recipe.id}
                                      onClick={() => addPlan(date, key, recipe.id)}
                                      className="w-full text-left px-3 py-2 text-xs hover:bg-emerald-50 transition-colors truncate"
                                    >
                                      {recipe.title}
                                    </button>
                                  ))}
                                </div>
                              )}
                              <button
                                onClick={() => {
                                  setAdding(null);
                                  setSearchQuery('');
                                  setSearchResults([]);
                                }}
                                className="text-xs text-stone-400 hover:text-stone-600"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setAdding(cellKey)}
                              className="w-full h-12 flex items-center justify-center text-stone-300 hover:text-emerald-500 hover:bg-emerald-50 rounded-lg transition-colors"
                            >
                              <Plus size={16} />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}