import { setInteraction } from '@/lib/server/toggle-interaction';

interface Params {
  params: Promise<{ id: string }>;
}

/** Body: { "active": boolean }. Defaults to liking when the body is empty. */
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  return setInteraction(req, id, 'like');
}
