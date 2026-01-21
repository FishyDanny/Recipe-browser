import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET(req: Request) {
  try {
    const count = await prisma.recipe.count()
    
    if (count === 0) {
      return NextResponse.redirect(new URL('/recipes', req.url))
    }
    
    const skip = Math.floor(Math.random() * count)
    const randomRecipes = await prisma.recipe.findMany({
      take: 1,
      skip: skip,
      select: { id: true }
    })
    
    if (randomRecipes.length > 0) {
      return NextResponse.redirect(new URL(`/recipes/${randomRecipes[0].id}`, req.url))
    }
    
    return NextResponse.redirect(new URL('/recipes', req.url))
  } catch (error) {
    console.error('Error fetching random recipe:', error)
    return NextResponse.redirect(new URL('/recipes', req.url))
  }
}
