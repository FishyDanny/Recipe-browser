import { getSession } from '@/lib/auth-utils';
import { RecipeService } from '@/services/recipe-service';
import { NextResponse } from 'next/server';

interface Params {
  params: Promise<{ id: string }>;
}

export async function POST(_req: Request, { params }: Params) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const { id } = await params;

  try {
    const updated = await RecipeService.regenerateImportCode(id, session.user.id);
    return NextResponse.json({ importCode: updated.importCode });
  } catch (error) {
    if (error instanceof Error && error.message === 'Recipe not found') {
      return new NextResponse('Not Found', { status: 404 });
    }

    if (error instanceof Error && error.message === 'Forbidden') {
      return new NextResponse('Forbidden', { status: 403 });
    }

    return new NextResponse('Internal Error', { status: 500 });
  }
}
