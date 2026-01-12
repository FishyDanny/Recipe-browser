import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth-utils'
import { redirect } from 'next/navigation'
import { RecipeCard } from '@/components/RecipeCard'
import { User } from 'lucide-react'
import { SignOutButton } from '@/components/SignOutButton'

async function getUserRecipes(userId: string) {
  return await prisma.recipe.findMany({
    where: { authorId: userId },
    orderBy: { createdAt: 'desc' },
    include: {
      author: { select: { name: true, image: true } },
      tags: true,
      _count: { select: { likes: true, favorites: true, comments: true } },
    },
  })
}

export default async function ProfilePage() {
  const session = await getSession()
  
  if (!session) {
    redirect('/login')
  }

  const recipes = await getUserRecipes(session.user.id)

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-white rounded-3xl p-8 mb-8 shadow-sm border border-stone-100 flex flex-col md:flex-row items-center gap-6">
        <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-700 text-4xl font-bold">
          {session.user.image ? (
            <img src={session.user.image} alt={session.user.name} className="w-full h-full rounded-full object-cover" />
          ) : (
            session.user.name?.charAt(0).toUpperCase() || <User />
          )}
        </div>
        
        <div className="text-center md:text-left flex-1">
          <h1 className="text-3xl font-bold text-stone-800">{session.user.name}</h1>
          <p className="text-stone-500">{session.user.email}</p>
          <p className="text-sm text-stone-400 mt-2">Member since {new Date(session.user.createdAt).toLocaleDateString()}</p>
        </div>

        <SignOutButton />
      </div>

      <h2 className="text-2xl font-bold text-stone-800 mb-6">My Recipes</h2>
      {recipes.length > 0 ? (
        <div className="recipe-grid">
          {recipes.map(recipe => (
            <div key={recipe.id} className="h-full">
              <RecipeCard recipe={recipe as any} />
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-stone-50 rounded-2xl">
          <p className="text-stone-500">You haven't posted any recipes yet.</p>
        </div>
      )}
    </div>
  )
}