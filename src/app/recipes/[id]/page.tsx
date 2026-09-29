import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Clock, Flame, Users, GitFork } from 'lucide-react';
import { getSession } from '@/lib/auth-utils';
import { RecipeInteractions } from '@/components/RecipeInteractions';
import { CommentsSection } from '@/components/CommentsSection';
import { RecipeOwnerActions } from '@/components/RecipeOwnerActions';
import { RecipeCover } from '@/components/RecipeCover';
import { FAQViewer } from '@/components/FAQViewer';
import { RecipeIngredients } from '@/components/RecipeIngredients';
import { CookMode } from '@/components/CookMode';
import { SafeHTML } from '@/components/SafeHTML';
import { Avatar } from '@/components/Avatar';
import { FamilyTree } from '@/components/FamilyTree';
import { KitchenProvider } from '@/components/kitchen/KitchenContext';
import { RecipeSteps } from '@/components/kitchen/RecipeSteps';
import { AussieCallout } from '@/components/kitchen/AussieCallout';
import { buildFamilyTree } from '@/lib/family-tree';
import {
  getFamilyTreeRows,
  getRecipeDetail,
  getUserInteractions,
  resolveRecipeId,
} from '@/lib/server/recipe-detail';
import {
  coverImageFor,
  parseRecipeFaqs,
  parseRecipeIngredients,
  parseRecipeInstructions,
} from '@/lib/recipeDataSafety';

interface PageProps {
  params: Promise<{ id: string }>;
}

async function loadRecipe(idOrSlug: string) {
  const id = await resolveRecipeId(idOrSlug);
  return id ? getRecipeDetail(id) : null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const recipe = await loadRecipe(id);

  if (!recipe) {
    return { title: 'Recipe not found' };
  }

  const description = recipe.description?.slice(0, 200) || `${recipe.title} on RecipeBrowser`;
  const cover = coverImageFor(recipe.id, recipe.photos);

  return {
    title: recipe.title,
    description,
    alternates: { canonical: `/recipes/${recipe.slug}` },
    openGraph: {
      title: recipe.title,
      description,
      url: `/recipes/${recipe.slug}`,
      type: 'article',
      ...(cover ? { images: [{ url: cover, alt: recipe.title }] } : {}),
    },
  };
}

function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

export default async function RecipeDetailPage({ params }: PageProps) {
  const { id: idOrSlug } = await params;
  const [session, recipe] = await Promise.all([getSession(), loadRecipe(idOrSlug)]);

  if (!recipe) notFound();

  const [{ liked, favorited, userRating }, treeRows] = await Promise.all([
    getUserInteractions(recipe.id, session?.user?.id),
    getFamilyTreeRows(recipe.id),
  ]);

  const ingredients = parseRecipeIngredients(recipe.ingredients);
  const instructions = parseRecipeInstructions(recipe.instructions);
  const faqs = parseRecipeFaqs(recipe.faqs);
  const tree = buildFamilyTree(treeRows, recipe.id);
  const baseServings = recipe.servings || 4;
  const isOwner = session?.user?.id === recipe.authorId;

  return (
    <div className="container mx-auto px-4 py-6 md:py-10 max-w-5xl pb-24">
      <KitchenProvider source={recipe.measureSystem} baseServings={baseServings}>
        <article className="bg-white rounded-3xl overflow-hidden shadow-sm border border-stone-200">
          <RecipeCover
            title={recipe.title}
            src={coverImageFor(recipe.id, recipe.photos)}
            caption={recipe.author.name ? `From ${recipe.author.name}'s kitchen` : undefined}
            size="hero"
            priority
          />

          <div className="p-5 md:p-10 space-y-8">
            <header className="space-y-4">
              {recipe.tags.length > 0 && (
                <ul className="flex flex-wrap gap-2" aria-label="Tags">
                  {recipe.tags.map((tag) => (
                    <li key={tag.id}>
                      <Link
                        href={`/recipes?tag=${encodeURIComponent(tag.name)}`}
                        className="px-3 py-1 bg-stone-100 text-stone-700 rounded-full text-xs font-semibold hover:bg-stone-200"
                      >
                        {tag.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              <h1 className="text-4xl md:text-5xl font-bold text-stone-900 leading-tight">{recipe.title}</h1>
              {recipe.description && <p className="text-lg text-stone-700 max-w-3xl">{recipe.description}</p>}

              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-stone-700">
                <Link href={`/user/${recipe.author.id}`} className="flex items-center gap-2 hover:text-tomato-700">
                  <Avatar name={recipe.author.name} image={recipe.author.image} size={32} />
                  <span className="font-semibold text-stone-900">{recipe.author.name || 'A home cook'}</span>
                </Link>
                {recipe.parentRecipe && (
                  <span className="flex items-center gap-1.5 text-sm">
                    <GitFork size={16} aria-hidden="true" className="text-emerald-700" />
                    Remixed from{' '}
                    <Link href={`/recipes/${recipe.parentRecipe.slug}`} className="underline hover:text-tomato-700">
                      {recipe.parentRecipe.title}
                    </Link>
                  </span>
                )}
              </div>

              <dl className="flex flex-wrap gap-2 text-sm">
                {recipe.prepTime ? (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-100">
                    <Clock size={16} aria-hidden="true" />
                    <dt>Prep</dt>
                    <dd className="font-semibold">{formatMinutes(recipe.prepTime)}</dd>
                  </div>
                ) : null}
                {recipe.cookTime ? (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-100">
                    <Flame size={16} aria-hidden="true" />
                    <dt>Cook</dt>
                    <dd className="font-semibold">{formatMinutes(recipe.cookTime)}</dd>
                  </div>
                ) : null}
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-100">
                  <Users size={16} aria-hidden="true" />
                  <dt>Serves</dt>
                  <dd className="font-semibold">{baseServings}</dd>
                </div>
                {recipe.difficulty && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-100">
                    <dt>Difficulty</dt>
                    <dd className="font-semibold">{recipe.difficulty}</dd>
                  </div>
                )}
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-100">
                  <dt>Measures</dt>
                  <dd className="font-semibold">{recipe.measureSystem === 'us' ? 'US cups' : 'Australian'}</dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <RecipeInteractions
                  recipeId={recipe.id}
                  recipeTitle={recipe.title}
                  initialLikes={recipe._count.likes}
                  initialFavorites={recipe._count.favorites}
                  isLiked={liked}
                  isFavorited={favorited}
                  isAuthenticated={!!session}
                />
                <RecipeOwnerActions
                  recipeId={recipe.id}
                  recipeSlug={recipe.slug}
                  recipeTitle={recipe.title}
                  isOwner={isOwner}
                  initialImportCode={recipe.importCode}
                />
                <CookMode
                  recipe={{
                    title: recipe.title,
                    ingredients,
                    instructions,
                    baseServings,
                    measureSystem: recipe.measureSystem,
                  }}
                />
              </div>
            </header>

            <AussieCallout />

            {tree && tree.size > 1 && (
              <FamilyTree
                tree={tree}
                currentId={recipe.id}
                currentSlug={recipe.slug}
                parent={recipe.parentRecipe ? { slug: recipe.parentRecipe.slug, title: recipe.parentRecipe.title } : null}
              />
            )}

            {recipe.remixNote && recipe.parentRecipe && (
              <aside className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
                <p className="text-sm font-semibold text-emerald-900">What {recipe.author.name ?? 'the cook'} changed</p>
                <p className="text-stone-800">{recipe.remixNote}</p>
              </aside>
            )}

            <div id="recipe-content" className="grid md:grid-cols-[2fr_3fr] gap-10 scroll-mt-24">
              <RecipeIngredients initialIngredients={ingredients} baseServings={baseServings} source={recipe.measureSystem} />
              <RecipeSteps steps={instructions} baseServings={baseServings} />
            </div>

            {recipe.story && (
              <section aria-labelledby="story-heading" className="border-t border-stone-200 pt-8">
                <h2 id="story-heading" className="text-2xl font-bold text-stone-900 mb-3">
                  The story behind it
                </h2>
                <div className="prose prose-stone max-w-none text-stone-700 leading-relaxed space-y-4">
                  <SafeHTML html={recipe.story} />
                </div>
              </section>
            )}

            <FAQViewer faqs={faqs} />

            <CommentsSection
              recipeId={recipe.id}
              initialComments={recipe.comments}
              isAuthenticated={!!session}
              currentUserRating={userRating}
              currentUserId={session?.user?.id}
            />
          </div>
        </article>
      </KitchenProvider>
    </div>
  );
}
