'use client';

import { ShoppingBag, ExternalLink } from 'lucide-react';

interface Ingredient {
  name: string;
  quantity: string | number;
  unit?: string;
}

interface OrderIngredientsCardProps {
  ingredients: Ingredient[];
  recipeTitle: string;
}

// Canonical ingredient names for matching to grocer product searches
function canonicaliseIngredientName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildAmazonSearchUrl(ingredients: Ingredient[]): string {
  const query = ingredients
    .slice(0, 10)
    .map((i) => canonicaliseIngredientName(i.name))
    .join(' ');
  return `https://www.amazon.com/s?k=${encodeURIComponent(query)}`;
}

function buildInstacartUrl(ingredients: Ingredient[]): string {
  // Instacart does not have a public deep-link API for pre-filled carts.
  // Use their search endpoint as a best-effort approach.
  const query = ingredients
    .slice(0, 10)
    .map((i) => canonicaliseIngredientName(i.name))
    .join(', ');
  return `https://www.instacart.com/store/search?search_term=${encodeURIComponent(query)}`;
}

function buildWalmartUrl(ingredients: Ingredient[]): string {
  const query = ingredients
    .slice(0, 10)
    .map((i) => canonicaliseIngredientName(i.name))
    .join(' ');
  return `https://www.walmart.com/search?q=${encodeURIComponent(query)}`;
}

interface GrocerLink {
  name: string;
  url: string;
}

function getGrocerLinks(ingredients: Ingredient[], recipeTitle: string): GrocerLink[] {
  return [
    { name: 'Amazon Fresh', url: buildAmazonSearchUrl(ingredients) },
    { name: 'Instacart', url: buildInstacartUrl(ingredients) },
    { name: 'Walmart', url: buildWalmartUrl(ingredients) },
  ];
}

export function OrderIngredientsCard({ ingredients, recipeTitle }: OrderIngredientsCardProps) {
  const grocerLinks = getGrocerLinks(ingredients, recipeTitle);

  return (
    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 mt-4">
      <div className="flex items-center gap-2 mb-3">
        <ShoppingBag size={20} className="text-emerald-700" />
        <h3 className="font-bold text-emerald-800 text-sm">Order Ingredients</h3>
      </div>
      <p className="text-emerald-700 text-xs mb-3">
        Get everything you need for {recipeTitle} delivered to your door.
      </p>
      <div className="flex flex-col gap-2">
        {grocerLinks.map((link) => (
          <a
            key={link.name}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="flex items-center justify-between bg-white hover:bg-emerald-100 transition-colors text-emerald-800 px-4 py-2.5 rounded-xl text-sm font-medium border border-emerald-200"
          >
            <span>{link.name}</span>
            <ExternalLink size={14} className="text-emerald-600" />
          </a>
        ))}
      </div>
      <p className="text-emerald-600/60 text-[10px] mt-2">
        Affiliate links. We may earn a commission at no extra cost to you.
      </p>
    </div>
  );
}