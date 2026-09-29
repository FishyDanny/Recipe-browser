/** Turns the flat family-tree rows from the database into a nested tree. */

export interface FamilyTreeEntry {
  id: string;
  parentId: string | null;
  depth: number;
  title: string;
  slug: string;
  remixNote: string | null;
  authorName: string;
  createdAt: string;
}

export interface FamilyTreeBranch extends FamilyTreeEntry {
  children: FamilyTreeBranch[];
}

export interface FamilyTree {
  root: FamilyTreeBranch;
  size: number;
  /** Ids from the original down to the current recipe. */
  lineage: string[];
}

export function buildFamilyTree(entries: FamilyTreeEntry[], currentId: string): FamilyTree | null {
  if (entries.length === 0) return null;

  const branches = new Map<string, FamilyTreeBranch>();
  for (const entry of entries) {
    branches.set(entry.id, { ...entry, children: [] });
  }

  let root: FamilyTreeBranch | null = null;
  for (const branch of branches.values()) {
    const parent = branch.parentId ? branches.get(branch.parentId) : undefined;
    if (parent) {
      parent.children.push(branch);
    } else if (!root || branch.depth < root.depth) {
      root = branch;
    }
  }
  if (!root) return null;

  for (const branch of branches.values()) {
    branch.children.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  const lineage: string[] = [];
  let cursor = branches.get(currentId);
  while (cursor) {
    lineage.unshift(cursor.id);
    cursor = cursor.parentId ? branches.get(cursor.parentId) : undefined;
  }

  return { root, size: branches.size, lineage };
}
