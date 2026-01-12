import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth-utils'
import { NextResponse } from 'next/server'
import { randomBytes } from 'crypto'

interface Params {
  params: Promise<{ id: string }>
}

export async function POST(req: Request, { params }: Params) {
  const session = await getSession()
  if (!session) return new NextResponse('Unauthorized', { status: 401 })

  const { id } = await params
  
  const recipe = await prisma.recipe.findUnique({
    where: { id },
  })

  if (!recipe) return new NextResponse('Not Found', { status: 404 })
  if (recipe.authorId !== session.user.id) return new NextResponse('Forbidden', { status: 403 })

  const newCode = randomBytes(4).toString('hex').toUpperCase()

  const updated = await prisma.recipe.update({
    where: { id },
    data: { importCode: newCode }
  })

  return NextResponse.json({ importCode: updated.importCode })
}
