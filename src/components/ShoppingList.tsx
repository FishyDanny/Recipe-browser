'use client';

import { useState, useEffect } from 'react';
import { ShoppingCart, Plus, X, Check, Loader2 } from 'lucide-react';

interface ShoppingListItem {
  id: string;
  ingredientName: string;
  quantity: string | null;
  isChecked: boolean;
  sourceRecipeId: string | null;
}

interface ShoppingListProps {
  isPro: boolean;
}

export function ShoppingList({ isPro }: ShoppingListProps) {
  const [items, setItems] = useState<ShoppingListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newItem, setNewItem] = useState('');

  useEffect(() => {
    fetchItems();
  }, []);

  async function fetchItems() {
    try {
      const res = await fetch('/api/shopping-list');
      if (res.ok) {
        const data = await res.json();
        setItems(data.items ?? []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  async function addItem() {
    if (!newItem.trim()) return;
    try {
      const res = await fetch('/api/shopping-list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ingredientName: newItem.trim(), quantity: null }),
      });
      if (res.ok) {
        const data = await res.json();
        setItems((prev) => [...prev, data]);
        setNewItem('');
      }
    } catch {
      // ignore
    }
  }

  async function toggleItem(itemId: string, checked: boolean) {
    setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, isChecked: checked } : i)));
    try {
      await fetch(`/api/shopping-list/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isChecked: checked }),
      });
    } catch {
      // revert on error
      setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, isChecked: !checked } : i)));
    }
  }

  async function removeItem(itemId: string) {
    setItems((prev) => prev.filter((i) => i.id !== itemId));
    try {
      await fetch(`/api/shopping-list/${itemId}`, { method: 'DELETE' });
    } catch {
      // ignore
    }
  }

  if (!isPro) {
    return (
      <div className="bg-stone-50 rounded-2xl border border-stone-200 p-8 text-center">
        <ShoppingCart size={32} className="text-stone-400 mx-auto mb-3" />
        <h3 className="font-bold text-stone-800 mb-1">Shopping List</h3>
        <p className="text-stone-500 text-sm mb-4">
          Auto-generate shopping lists from your meal plan.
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

  const unchecked = items.filter((i) => !i.isChecked);
  const checked = items.filter((i) => i.isChecked);

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-6">
      <div className="flex items-center gap-2 mb-6">
        <ShoppingCart size={24} className="text-emerald-600" />
        <h2 className="text-xl font-bold text-stone-800">Shopping List</h2>
      </div>

      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addItem()}
          placeholder="Add an item..."
          className="flex-1 rounded-xl border border-stone-200 px-4 py-2 text-sm focus:ring-emerald-500 focus:border-emerald-500"
        />
        <button
          onClick={addItem}
          disabled={!newItem.trim()}
          className="bg-emerald-600 text-white px-4 py-2 rounded-xl hover:bg-emerald-700 transition-colors disabled:opacity-50"
        >
          <Plus size={16} />
        </button>
      </div>

      {unchecked.length === 0 && checked.length === 0 && (
        <p className="text-stone-400 text-sm text-center py-8">
          Your shopping list is empty. Add items above or generate from your meal plan.
        </p>
      )}

      {unchecked.length > 0 && (
        <ul className="space-y-1 mb-4">
          {unchecked.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-2 border-b border-stone-50">
              <button
                onClick={() => toggleItem(item.id, true)}
                className="w-5 h-5 rounded border border-stone-300 hover:border-emerald-500 transition-colors flex items-center justify-center"
              >
                <Check size={12} className="opacity-0" />
              </button>
              <span className="flex-1 text-sm text-stone-700">
                {item.ingredientName}
                {item.quantity && <span className="text-stone-400 ml-1">({item.quantity})</span>}
              </span>
              <button onClick={() => removeItem(item.id)} className="text-stone-300 hover:text-red-500 transition-colors">
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {checked.length > 0 && (
        <div>
          <p className="text-xs text-stone-400 uppercase font-semibold mb-2">Completed</p>
          <ul className="space-y-1">
            {checked.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-2">
                <button
                  onClick={() => toggleItem(item.id, false)}
                  className="w-5 h-5 rounded bg-emerald-500 text-white flex items-center justify-center"
                >
                  <Check size={12} />
                </button>
                <span className="flex-1 text-sm text-stone-400 line-through">
                  {item.ingredientName}
                </span>
                <button onClick={() => removeItem(item.id)} className="text-stone-300 hover:text-red-500 transition-colors">
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}