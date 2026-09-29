import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Minus, Plus, Equal, PencilLine } from 'lucide-react';
import prisma from '@/lib/prisma';
import { diffRecipes, summariseDiff, type ChangeKind } from '@/lib/recipe-diff';
import { getRecipeDetail, resolveRecipeId, toDiffable } from '@/lib/server/recipe-detail';

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ with?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  // Checked here so an unknown recipe gets a real 404 status before streaming starts.
  if (!(await resolveRecipeId(id))) notFound();
  return { title: 'What changed', robots: { index: false } };
}

const KIND_STYLES: Record<ChangeKind, { row: string; label: string; icon: React.ReactNode }> = {
  same: { row: '', label: 'Same', icon: <Equal size={14} aria-hidden="true" /> },
  changed: { row: 'bg-amber-50', label: 'Changed', icon: <PencilLine size={14} aria-hidden="true" /> },
  added: { row: 'bg-emerald-50', label: 'Added', icon: <Plus size={14} aria-hidden="true" /> },
  removed: { row: 'bg-tomato-50', label: 'Removed', icon: <Minus size={14} aria-hidden="true" /> },
};

function KindBadge({ kind }: { kind: ChangeKind }) {
  const style = KIND_STYLES[kind];
  const tone =
    kind === 'added'
      ? 'text-emerald-800'
      : kind === 'removed'
        ? 'text-tomato-800'
        : kind === 'changed'
          ? 'text-amber-900'
          : 'text-stone-600';
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide ${tone}`}>
      {style.icon}
      {style.label}
    </span>
  );
}

export default async function CompareRecipePage({ params, searchParams }: PageProps) {
  const { id: idOrSlug } = await params;
  const { with: withSlug } = await searchParams;

  const id = await resolveRecipeId(idOrSlug);
  const recipe = id ? await getRecipeDetail(id) : null;
  if (!recipe) notFound();

  const baseId = withSlug ? await resolveRecipeId(withSlug) : recipe.parentRecipeId;
  const base = baseId
    ? await prisma.recipe.findUnique({ where: { id: baseId }, include: { author: { select: { name: true } } } })
    : null;

  if (!base) {
    return (
      <div className="container mx-auto px-4 py-10 max-w-3xl">
        <h1 className="text-3xl font-bold text-stone-900 mb-3">Nothing to compare yet</h1>
        <p className="text-stone-700 mb-6">
          {recipe.title} is an original recipe. Open one of its remixes to see what that cook changed.
        </p>
        <Link href={`/recipes/${recipe.slug}`} className="text-tomato-700 font-semibold underline">
          Back to {recipe.title}
        </Link>
      </div>
    );
  }

  const diff = diffRecipes(toDiffable(base), toDiffable(recipe));
  const beforeLabel = `${base.title}`;
  const afterLabel = `${recipe.title}`;

  return (
    <div className="container mx-auto px-4 py-8 md:py-12 max-w-5xl">
      <Link href={`/recipes/${recipe.slug}`} className="inline-flex items-center gap-2 text-stone-700 hover:text-tomato-700 mb-6">
        <ArrowLeft size={18} aria-hidden="true" /> Back to the recipe
      </Link>

      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-emerald-800 mb-2">What changed</p>
        <h1 className="text-3xl md:text-4xl font-bold text-stone-900 leading-tight">
          {recipe.author.name ?? 'This cook'}&rsquo;s version compared with {base.author.name ?? 'the original'}&rsquo;s
        </h1>
        <p className="mt-3 text-lg text-stone-700">{summariseDiff(diff)}.</p>
        {recipe.remixNote && (
          <blockquote className="mt-4 border-l-4 border-emerald-600 pl-4 text-stone-800 italic">
            &ldquo;{recipe.remixNote}&rdquo;
          </blockquote>
        )}
      </header>

      {diff.details.length > 0 && (
        <section aria-labelledby="details-heading" className="mb-10">
          <h2 id="details-heading" className="text-2xl font-bold text-stone-900 mb-3">
            Details
          </h2>
          <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-100 text-stone-800">
                <tr>
                  <th scope="col" className="p-3 font-semibold">&nbsp;</th>
                  <th scope="col" className="p-3 font-semibold">{beforeLabel}</th>
                  <th scope="col" className="p-3 font-semibold">{afterLabel}</th>
                </tr>
              </thead>
              <tbody>
                {diff.details.map((detail) => (
                  <tr key={detail.label} className="border-t border-stone-200">
                    <th scope="row" className="p-3 font-semibold text-stone-800">
                      {detail.label}
                    </th>
                    <td className="p-3 text-stone-700">{detail.before}</td>
                    <td className="p-3 text-stone-900 font-medium">{detail.after}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section aria-labelledby="ingredient-diff-heading" className="mb-10">
        <h2 id="ingredient-diff-heading" className="text-2xl font-bold text-stone-900 mb-3">
          Ingredients
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-100 text-stone-800">
              <tr>
                <th scope="col" className="p-3 font-semibold">Ingredient</th>
                <th scope="col" className="p-3 font-semibold">{beforeLabel}</th>
                <th scope="col" className="p-3 font-semibold">{afterLabel}</th>
                <th scope="col" className="p-3 font-semibold">Change</th>
              </tr>
            </thead>
            <tbody>
              {diff.ingredients.map((change, index) => (
                <tr key={`${change.name}-${index}`} className={`border-t border-stone-200 ${KIND_STYLES[change.kind].row}`}>
                  <th scope="row" className="p-3 font-medium text-stone-900">
                    {change.kind === 'removed' ? <s>{change.name}</s> : change.name}
                  </th>
                  <td className="p-3 text-stone-700">{change.before ?? '-'}</td>
                  <td className="p-3 text-stone-900">{change.after ?? '-'}</td>
                  <td className="p-3">
                    <KindBadge kind={change.kind} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="step-diff-heading">
        <h2 id="step-diff-heading" className="text-2xl font-bold text-stone-900 mb-3">
          Method
        </h2>
        <ol className="space-y-2">
          {diff.steps.map((change, index) => (
            <li
              key={index}
              className={`rounded-xl border border-stone-200 p-3 flex gap-3 ${KIND_STYLES[change.kind].row || 'bg-white'}`}
            >
              <span className="shrink-0 w-24">
                <KindBadge kind={change.kind} />
              </span>
              <span className="flex-1">
                {change.before && (
                  <span className="block line-through text-stone-600 mb-1">
                    <span className="sr-only">Was: </span>
                    {change.before}
                  </span>
                )}
                <span className={change.kind === 'removed' ? 'line-through text-stone-600' : 'text-stone-900'}>
                  {change.before && <span className="sr-only">Now: </span>}
                  {change.text}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-10 text-sm text-stone-600">
        Compare with a different version:{' '}
        <Link href={`/recipes/${base.slug}`} className="underline text-tomato-700">
          {base.title}
        </Link>{' '}
        has its own family tree on its page.
      </p>
    </div>
  );
}
