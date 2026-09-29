'use client';

import { useEffect, useState } from 'react';
import { ListPlus, Loader2, Plus, X } from 'lucide-react';
import { addDays, formatWeekLabel } from '@/lib/meal-plan';
import { groupByAisle, type ShoppingListEntry } from '@/lib/shopping-list';

interface ShoppingListProps {
  /** Monday of the week the "add this week's ingredients" button uses. */
  week: string;
  /** True when the meal plan changed since the list was last filled from it. */
  planChanged?: boolean;
  onFilledFromPlan?: () => void;
}

interface ListResponse {
  items: ShoppingListEntry[];
}

interface FromPlanResponse {
  plannedMeals: number;
  added: number;
  items: ShoppingListEntry[];
}

interface ApiError {
  error?: string;
}

export function ShoppingList({ week, planChanged = false, onFilledFromPlan }: ShoppingListProps) {
  const [items, setItems] = useState<ShoppingListEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [newItem, setNewItem] = useState('');
  const [filling, setFilling] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Loads the list once; state is set when the request finishes.
    fetch('/api/shopping-list')
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const data: ListResponse = await res.json();
        if (!cancelled) setItems(data.items);
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't load your shopping list. Refresh the page to try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const fillFromPlan = async () => {
    setFilling(true);
    setError(null);
    setStatus(null);
    try {
      const res = await fetch('/api/shopping-list/from-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ start: week, end: addDays(week, 6) }),
      });
      if (!res.ok) {
        const data: ApiError = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Couldn't build the list from your plan. Try again.");
      }
      const data: FromPlanResponse = await res.json();
      setItems(data.items);
      setStatus(
        data.plannedMeals === 0
          ? 'Nothing is planned for this week yet, so nothing was added.'
          : `Added ${data.added} ${data.added === 1 ? 'item' : 'items'} from ${data.plannedMeals} planned ${
              data.plannedMeals === 1 ? 'meal' : 'meals'
            }.`
      );
      onFilledFromPlan?.();
    } catch (fillError) {
      setError(fillError instanceof Error ? fillError.message : "Couldn't build the list from your plan. Try again.");
    } finally {
      setFilling(false);
    }
  };

  const addItem = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newItem.trim();
    if (!name) return;
    setError(null);
    try {
      const res = await fetch('/api/shopping-list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ingredientName: name }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const item: ShoppingListEntry = await res.json();
      setItems((current) => [...current, item]);
      setNewItem('');
    } catch {
      setError(`Couldn't add ${name}. Try again.`);
    }
  };

  const toggleItem = async (item: ShoppingListEntry) => {
    const isChecked = !item.isChecked;
    setItems((current) => current.map((entry) => (entry.id === item.id ? { ...entry, isChecked } : entry)));
    try {
      const res = await fetch(`/api/shopping-list/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isChecked }),
      });
      if (!res.ok) throw new Error(String(res.status));
    } catch {
      setItems((current) => current.map((entry) => (entry.id === item.id ? { ...entry, isChecked: !isChecked } : entry)));
      setError(`Couldn't update ${item.ingredientName}. Try again.`);
    }
  };

  const removeItem = async (item: ShoppingListEntry) => {
    const previous = items;
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    try {
      const res = await fetch(`/api/shopping-list/${item.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(String(res.status));
    } catch {
      setItems(previous);
      setError(`Couldn't remove ${item.ingredientName}. Try again.`);
    }
  };

  const groups = groupByAisle(items);
  const remaining = items.filter((item) => !item.isChecked).length;

  return (
    <section aria-labelledby="shopping-list-heading" aria-busy={loading} className="rounded-2xl border border-stone-200 bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="shopping-list-heading" className="text-2xl font-bold text-stone-900">
          Shopping list
        </h2>
        {items.length > 0 && (
          <p className="text-sm text-stone-600">
            {remaining} of {items.length} still to buy
          </p>
        )}
      </div>

      <div className="mt-4 rounded-xl bg-stone-50 border border-stone-200 p-4">
        <p className="text-sm text-stone-700">
          Adds the ingredients for {formatWeekLabel(week)}, with US recipes in Australian measures. Amounts are added
          together only when the ingredient and unit match. Pressing it again replaces what it added before; items you
          ticked or typed yourself stay.
        </p>
        {planChanged && <p className="text-sm font-semibold text-tomato-800 mt-2">Your plan has changed since the list was filled.</p>}
        <button
          type="button"
          onClick={fillFromPlan}
          disabled={filling || loading}
          className="mt-3 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-emerald-700 text-white font-semibold hover:bg-emerald-800 disabled:opacity-60"
        >
          {filling ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <ListPlus size={18} aria-hidden="true" />}
          Add this week&apos;s ingredients
        </button>
      </div>

      <p role="status" className="mt-3 text-sm text-stone-700 min-h-5">
        {status}
      </p>
      {error && (
        <p role="alert" className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={addItem} className="mt-3 flex gap-2">
        <label htmlFor="shopping-new-item" className="sr-only">
          Add an item
        </label>
        <input
          id="shopping-new-item"
          type="text"
          value={newItem}
          onChange={(event) => setNewItem(event.target.value)}
          placeholder="Add an item, e.g. dishwashing liquid"
          maxLength={200}
          className="flex-1 min-w-0 rounded-xl border border-stone-300 px-3 py-2.5 focus:ring-2 focus:ring-tomato-600 focus:border-transparent bg-white"
        />
        <button
          type="submit"
          disabled={!newItem.trim()}
          className="shrink-0 inline-flex items-center gap-1 px-4 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-900 font-semibold hover:bg-stone-100 disabled:opacity-50"
        >
          <Plus size={16} aria-hidden="true" /> Add
        </button>
      </form>

      {loading ? (
        <p className="mt-6 text-stone-600 inline-flex items-center gap-2">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Loading your list
        </p>
      ) : items.length === 0 ? (
        <p className="mt-6 text-stone-600">Your list is empty. Plan some meals, then add this week&apos;s ingredients.</p>
      ) : (
        <div className="mt-6 space-y-6">
          {groups.map((group) => (
            <div key={group.aisle}>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-600 border-b border-stone-200 pb-1">
                {group.aisle}
              </h3>
              <ul className="mt-2 space-y-1">
                {group.items.map((item) => {
                  const inputId = `shopping-item-${item.id}`;
                  return (
                    <li key={item.id} className="flex items-center gap-3 py-1">
                      <input
                        id={inputId}
                        type="checkbox"
                        checked={item.isChecked}
                        onChange={() => toggleItem(item)}
                        className="h-5 w-5 shrink-0 rounded border-stone-400 accent-emerald-700"
                      />
                      <label
                        htmlFor={inputId}
                        className={`flex-1 min-w-0 break-words ${item.isChecked ? 'text-stone-500 line-through' : 'text-stone-900'}`}
                      >
                        {item.ingredientName}
                        {item.quantity && <span className="text-stone-600"> ({item.quantity})</span>}
                      </label>
                      <button
                        type="button"
                        onClick={() => removeItem(item)}
                        aria-label={`Remove ${item.ingredientName}`}
                        className="shrink-0 rounded p-1 text-stone-600 hover:text-red-700 hover:bg-stone-100"
                      >
                        <X size={16} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          <p className="text-xs text-stone-600">Aisles are a best guess from the ingredient name.</p>
        </div>
      )}
    </section>
  );
}
