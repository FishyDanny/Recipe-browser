import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Plus, GitFork, ChefHat } from 'lucide-react';

import { RecipeCard, type RecipeWithDetails } from '@/components/RecipeCard';
import { getSession } from '@/lib/auth-utils';
import { RecipeService } from '@/services/recipe-service';
import { convertIngredient, convertStepText, type IngredientInput } from '@/lib/measures';

export const metadata = {
  title: { absolute: 'RecipeBrowser: family recipes in Australian measures' },
};

// A real run of the converter, rendered on the server, so the home page shows
// what the feature actually does rather than an illustration of it.
const SAMPLE_US_INGREDIENTS: IngredientInput[] = [
  { name: 'all-purpose flour', quantity: 2, unit: 'cup' },
  { name: 'buttermilk', quantity: 2, unit: 'cup' },
  { name: 'unsalted butter, melted', quantity: '1/2', unit: 'stick' },
  { name: 'granulated sugar', quantity: 2, unit: 'tbsp' },
];
const SAMPLE_US_STEP = 'Heat the oven to 350°F and grab a skillet.';

function describe(ingredient: IngredientInput, view: 'as-written' | 'australian') {
  const shown = convertIngredient(ingredient, { source: 'us', view });
  return [shown.quantity, shown.unit, shown.name].filter(Boolean).join(' ');
}

function ConversionSample() {
  return (
    <figure className="rounded-3xl bg-white border border-stone-200 shadow-sm overflow-hidden">
      <figcaption className="px-5 py-3 bg-stone-900 text-stone-50 flex items-center justify-between gap-3">
        <span className="font-display text-lg">Cook it the Aussie way</span>
        <span className="text-xs uppercase tracking-wider text-stone-300">Live output</span>
      </figcaption>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-stone-700 border-b border-stone-200">
            <th scope="col" className="px-5 py-2 font-semibold w-1/2">
              US recipe says
            </th>
            <th scope="col" className="px-5 py-2 font-semibold w-1/2 text-tomato-800">
              You measure
            </th>
          </tr>
        </thead>
        <tbody>
          {SAMPLE_US_INGREDIENTS.map((ingredient) => (
            <tr key={ingredient.name} className="border-b border-stone-100">
              <td className="px-5 py-2.5 text-stone-600">{describe(ingredient, 'as-written')}</td>
              <td className="px-5 py-2.5 font-semibold text-stone-900">{describe(ingredient, 'australian')}</td>
            </tr>
          ))}
          <tr>
            <td className="px-5 py-2.5 text-stone-600">{SAMPLE_US_STEP}</td>
            <td className="px-5 py-2.5 font-semibold text-stone-900">
              {convertStepText(SAMPLE_US_STEP, { source: 'us', view: 'australian' })}
            </td>
          </tr>
        </tbody>
      </table>
    </figure>
  );
}

function RecipeRow({
  title,
  link,
  recipes,
  priorityCount = 0,
}: {
  title: string;
  link: string;
  recipes: RecipeWithDetails[];
  priorityCount?: number;
}) {
  if (recipes.length === 0) return null;
  return (
    <section aria-labelledby={`${link}-heading`}>
      <div className="flex justify-between items-end mb-6 gap-4">
        <h2 id={`${link}-heading`} className="text-3xl font-bold text-stone-900">
          {title}
        </h2>
        <Link href={link} className="text-tomato-700 font-semibold flex items-center gap-1 hover:underline shrink-0">
          See all <span className="sr-only">{title.toLowerCase()}</span> <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
      <div className="recipe-grid">
        {recipes.slice(0, 4).map((recipe, index) => (
          <RecipeCard key={recipe.id} recipe={recipe} priority={index < priorityCount} />
        ))}
      </div>
    </section>
  );
}

export default async function HomePage() {
  const session = await getSession();
  const isAuthenticated = !!session;

  const { trending, popular, recent } = await RecipeService.getHomepageData();
  const savedRecipes =
    isAuthenticated && session?.user?.id ? await RecipeService.getSavedRecipes(session.user.id) : [];

  return (
    <div className="bg-stone-50">
      {!isAuthenticated ? (
        <section className="border-b border-stone-200">
          <div className="container mx-auto px-4 py-12 md:py-20 grid lg:grid-cols-[1.1fr_1fr] gap-10 items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-tomato-700 mb-4">
                For whoever keeps the family recipes
              </p>
              <h1 className="text-4xl md:text-6xl font-bold text-stone-900 leading-[1.05]">
                Nan&apos;s recipe, your sister&apos;s version and that US blog, all in Australian measures.
              </h1>
              <p className="mt-6 text-lg md:text-xl text-stone-700 max-w-xl">
                Keep every family recipe in one place. Convert US cups, sticks and °F with one tap, scale for how many
                you are feeding, and see exactly what changed when someone makes it their own.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Link
                  href="/recipes"
                  className="inline-flex justify-center items-center gap-2 px-6 py-3.5 rounded-full bg-tomato-600 text-white font-semibold text-lg hover:bg-tomato-700"
                >
                  Browse recipes <ArrowRight size={20} aria-hidden="true" />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex justify-center items-center px-6 py-3.5 rounded-full border border-stone-300 bg-white text-stone-900 font-semibold text-lg hover:bg-stone-100"
                >
                  Create a free account
                </Link>
              </div>
              <p className="mt-4 text-sm text-stone-600">Free during the beta. No card needed.</p>
            </div>
            <ConversionSample />
          </div>
        </section>
      ) : (
        <section className="border-b border-stone-200">
          <div className="container mx-auto px-4 py-10 md:py-14">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
              <div>
                <h1 className="text-4xl font-bold text-stone-900 mb-1">Welcome back, {session.user?.name}</h1>
                <p className="text-stone-700 text-lg">What are we cooking?</p>
              </div>
              <Link
                href="/recipes/create"
                className="bg-tomato-600 hover:bg-tomato-700 text-white px-6 py-3 rounded-full font-semibold flex items-center gap-2"
              >
                <Plus size={20} aria-hidden="true" /> Add a recipe
              </Link>
            </div>

            <h2 className="text-2xl font-bold text-stone-900 mb-5">Your saved recipes</h2>
            {savedRecipes.length > 0 ? (
              <div className="recipe-grid">
                {savedRecipes.map((recipe) => (
                  <RecipeCard key={recipe.id} recipe={recipe} />
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-8 text-center">
                <ChefHat size={32} className="mx-auto text-stone-500 mb-3" aria-hidden="true" />
                <p className="text-xl font-semibold text-stone-900">Your cookbook is empty</p>
                <p className="text-stone-700 mt-1 mb-4">Tap Save on any recipe and it lands here.</p>
                <Link href="/recipes" className="inline-flex items-center gap-2 text-tomato-700 font-semibold hover:underline">
                  Find something to cook <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </section>
      )}

      {!isAuthenticated && (
        <section aria-labelledby="tree-intro" className="container mx-auto px-4 py-16 grid md:grid-cols-2 gap-10 items-center">
          <div className="order-2 md:order-1 rounded-3xl overflow-hidden border border-stone-200 shadow-sm bg-white">
            <Image
              src="/screenshots/family-tree.png"
              alt="The family recipe tree on Kate's slow-cooker lamb shanks: Nan's original, Kate's and Tom's versions, with a link to what changed."
              width={1200}
              height={760}
              sizes="(min-width: 768px) 50vw, 100vw"
              className="w-full h-auto"
            />
          </div>
          <div className="order-1 md:order-2">
            <p className="text-sm font-semibold uppercase tracking-wider text-emerald-800 mb-3 flex items-center gap-2">
              <GitFork size={16} aria-hidden="true" /> Family recipe tree
            </p>
            <h2 className="text-3xl md:text-4xl font-bold text-stone-900 mb-4">See how everyone makes it</h2>
            <p className="text-lg text-stone-700">
              Remix a recipe and your version stays linked to the original. Everyone can follow the tree from Nan&apos;s
              card to Mum&apos;s slow-cooker shortcut, and compare any two versions ingredient by ingredient.
            </p>
            <Link href="/recipes/kates-slow-cooker-lamb-shanks" className="mt-5 inline-flex items-center gap-2 text-tomato-700 font-semibold hover:underline">
              See an example <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      <div className="container mx-auto px-4 space-y-16 py-12 md:py-16">
        <RecipeRow title="Fresh from the kitchen" link="/recipes?sort=recent" recipes={recent} priorityCount={0} />
        <RecipeRow title="Family favourites" link="/recipes?sort=popular" recipes={popular} />
        <RecipeRow title="Liked this week" link="/recipes?sort=trending" recipes={trending} />
      </div>
    </div>
  );
}
