import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth-utils'
import { notFound, redirect } from 'next/navigation'
import EditRecipeForm from './EditRecipeForm'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function EditRecipePage({ params }: PageProps) {
  const session = await getSession()
  if (!session) redirect('/login')

  const { id } = await params
  // Try slug first, then fall back to ID for backward compatibility
  let recipe = await prisma.recipe.findUnique({
    where: { slug: id },
    include: { tags: true }
  })

  if (!recipe) {
    recipe = await prisma.recipe.findUnique({
      where: { id },
      include: { tags: true }
    })
  }

  if (!recipe) notFound()
  if (recipe.authorId !== session.user.id) redirect('/')

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <h1 className="text-3xl font-bold text-stone-800 mb-8">Edit Recipe</h1>
      <EditRecipeForm recipe={recipe} />
    </div>
  )
}
