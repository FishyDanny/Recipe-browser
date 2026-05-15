// Generate a URL-safe slug from a recipe title
export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

// Generate a unique slug by appending a short suffix if needed
export async function generateUniqueSlug(
  title: string,
  existsFn: (slug: string) => Promise<boolean>
): Promise<string> {
  const baseSlug = generateSlug(title);

  if (!(await existsFn(baseSlug))) {
    return baseSlug;
  }

  // Append a random suffix to make it unique
  const suffix = Math.random().toString(36).slice(2, 6);
  const slug = `${baseSlug}-${suffix}`;

  if (!(await existsFn(slug))) {
    return slug;
  }

  // Extremely unlikely collision - try again with a longer suffix
  const longerSuffix = Math.random().toString(36).slice(2, 8);
  return `${baseSlug}-${longerSuffix}`;
}