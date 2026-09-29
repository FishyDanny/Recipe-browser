import Link from 'next/link';
import { GitFork, GitCompare } from 'lucide-react';
import type { FamilyTree as FamilyTreeData, FamilyTreeBranch } from '@/lib/family-tree';

interface FamilyTreeProps {
  tree: FamilyTreeData;
  currentId: string;
  /** The recipe this one was remixed from, for the "what changed" link. */
  parent: { slug: string; title: string } | null;
  currentSlug: string;
}

function Branch({ branch, currentId, lineage }: { branch: FamilyTreeBranch; currentId: string; lineage: string[] }) {
  const isCurrent = branch.id === currentId;
  const onPath = lineage.includes(branch.id);

  return (
    <li className="relative">
      <div
        className={`rounded-xl px-3 py-2 ${
          isCurrent ? 'bg-tomato-50 border border-tomato-200' : onPath ? 'bg-stone-50' : ''
        }`}
      >
        <div className="flex flex-wrap items-baseline gap-x-2">
          {isCurrent ? (
            <span className="font-semibold text-stone-900" aria-current="page">
              {branch.title}
            </span>
          ) : (
            <Link href={`/recipes/${branch.slug}`} className="font-semibold text-stone-900 underline decoration-stone-300 underline-offset-4 hover:text-tomato-700 hover:decoration-tomato-600">
              {branch.title}
            </Link>
          )}
          <span className="text-sm text-stone-600">
            {branch.depth === 0 ? 'original by' : 'by'} {branch.authorName}
          </span>
          {isCurrent && (
            <span className="text-xs font-semibold uppercase tracking-wider text-tomato-700">You are here</span>
          )}
        </div>
        {branch.remixNote && <p className="text-sm text-stone-700 mt-1 italic">&ldquo;{branch.remixNote}&rdquo;</p>}
      </div>
      {branch.children.length > 0 && (
        <ul className="mt-2 ml-4 pl-4 border-l-2 border-stone-200 space-y-2">
          {branch.children.map((child) => (
            <Branch key={child.id} branch={child} currentId={currentId} lineage={lineage} />
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * Every version of a recipe, from the original down through each remix,
 * with the current one marked and a link to compare it with its parent.
 */
export function FamilyTree({ tree, currentId, parent, currentSlug }: FamilyTreeProps) {
  return (
    <section aria-labelledby="family-tree-heading" className="rounded-2xl border border-stone-200 bg-white p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
        <h2 id="family-tree-heading" className="text-2xl font-bold text-stone-900 flex items-center gap-2">
          <GitFork size={22} className="text-emerald-700" aria-hidden="true" /> Family recipe tree
        </h2>
        <span className="text-sm text-stone-600">{tree.size} versions</span>
      </div>
      <p className="text-stone-600 text-sm mb-4">
        Every version of this recipe, from the original down. Each remix keeps a link to the one it came from.
      </p>
      <ul className="space-y-2">
        <Branch branch={tree.root} currentId={currentId} lineage={tree.lineage} />
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {parent ? (
          <Link
            href={`/recipes/${currentSlug}/compare`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
          >
            <GitCompare size={18} aria-hidden="true" /> What changed from {parent.title}
          </Link>
        ) : (
          <p className="text-sm text-stone-600">Open any remix to compare it with this original.</p>
        )}
      </div>
      <p className="mt-4 text-xs text-stone-600">
        Trees are public during the free beta. Private family trees are part of the planned{' '}
        <Link href="/pricing" className="underline text-tomato-700">
          Family plan
        </Link>
        .
      </p>
    </section>
  );
}
