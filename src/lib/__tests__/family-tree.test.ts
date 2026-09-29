import { buildFamilyTree, type FamilyTreeEntry } from '../family-tree';

const entry = (id: string, parentId: string | null, depth: number, createdAt: string): FamilyTreeEntry => ({
  id,
  parentId,
  depth,
  title: id,
  slug: id,
  remixNote: null,
  authorName: id,
  createdAt,
});

describe('buildFamilyTree', () => {
  const rows = [
    entry('nan', null, 0, '2026-01-01'),
    entry('tom', 'nan', 1, '2026-03-01'),
    entry('kate', 'nan', 1, '2026-02-01'),
    entry('sam', 'kate', 2, '2026-04-01'),
  ];

  it('nests remixes under their parent, oldest first', () => {
    const tree = buildFamilyTree(rows, 'sam');
    expect(tree?.root.id).toBe('nan');
    expect(tree?.root.children.map((child) => child.id)).toEqual(['kate', 'tom']);
    expect(tree?.root.children[0].children.map((child) => child.id)).toEqual(['sam']);
    expect(tree?.size).toBe(4);
  });

  it('gives the line from the original to the current recipe', () => {
    expect(buildFamilyTree(rows, 'sam')?.lineage).toEqual(['nan', 'kate', 'sam']);
    expect(buildFamilyTree(rows, 'nan')?.lineage).toEqual(['nan']);
  });

  it('returns null for an empty result', () => {
    expect(buildFamilyTree([], 'x')).toBeNull();
  });
});
