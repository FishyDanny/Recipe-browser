'use client';

import { useState, useSyncExternalStore } from 'react';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { MealPlanner } from './MealPlanner';
import { ShoppingList } from './ShoppingList';
import { addDays, formatWeekLabel, localDateKey, startOfWeek } from '@/lib/meal-plan';

const noSubscription = () => () => undefined;

/**
 * Today's date in the cook's own time zone. Read only in the browser, so the
 * server (which runs in UTC) never decides which day it is.
 */
function useToday(): string | null {
  return useSyncExternalStore(
    noSubscription,
    () => localDateKey(new Date()),
    () => null
  );
}

/** The meal plan and shopping list, sharing the week being planned. */
export function PlanWorkspace() {
  const today = useToday();
  const [weekOffset, setWeekOffset] = useState(0);
  const [planChanged, setPlanChanged] = useState(false);

  if (!today) {
    return (
      <p className="text-stone-600 inline-flex items-center gap-2">
        <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Loading your week
      </p>
    );
  }

  const week = addDays(startOfWeek(today), weekOffset * 7);

  return (
    <div className="space-y-10">
      <nav aria-label="Choose a week" className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setWeekOffset((offset) => offset - 1)}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-stone-300 bg-white text-stone-900 font-medium hover:bg-stone-100"
        >
          <ChevronLeft size={18} aria-hidden="true" /> Previous week
        </button>
        <p className="font-semibold text-stone-900" aria-live="polite">
          {formatWeekLabel(week)}
        </p>
        <button
          type="button"
          onClick={() => setWeekOffset((offset) => offset + 1)}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-stone-300 bg-white text-stone-900 font-medium hover:bg-stone-100"
        >
          Next week <ChevronRight size={18} aria-hidden="true" />
        </button>
        {weekOffset !== 0 && (
          <button
            type="button"
            onClick={() => setWeekOffset(0)}
            className="px-3 py-2 rounded-full text-tomato-800 font-medium underline hover:no-underline"
          >
            Back to this week
          </button>
        )}
      </nav>

      <MealPlanner key={week} week={week} today={today} onPlanChange={() => setPlanChanged(true)} />
      <ShoppingList week={week} planChanged={planChanged} onFilledFromPlan={() => setPlanChanged(false)} />
    </div>
  );
}
