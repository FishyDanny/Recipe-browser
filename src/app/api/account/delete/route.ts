import { auth } from '@/lib/auth';
import { getSession } from '@/lib/auth-utils';
import { deleteAccount } from '@/lib/server/account';
import { rateLimit, rateLimitedResponse } from '@/lib/rate-limit';
import { revalidateTag } from 'next/cache';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const deleteBodySchema = z.object({ password: z.string().min(1).max(200) });

const SESSION_COOKIES = [
  'better-auth.session_token',
  '__Secure-better-auth.session_token',
  'better-auth.session_data',
  '__Secure-better-auth.session_data',
];

/**
 * Deletes the signed-in cook's account after they confirm their password.
 * Body: { "password": string }.
 */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Log in to delete your account.' }, { status: 401 });

  const limit = await rateLimit(`account-delete:user:${session.user.id}`, 5, 15 * 60_000);
  if (!limit.success) return rateLimitedResponse(limit, 'Too many attempts. Wait 15 minutes and try again.');

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be JSON.' }, { status: 400 });
  }
  const parsed = deleteBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter your password to confirm.' }, { status: 400 });
  }

  try {
    await auth.api.verifyPassword({ body: { password: parsed.data.password }, headers: await headers() });
  } catch {
    return NextResponse.json({ error: "That password isn't right." }, { status: 403 });
  }

  try {
    const summary = await deleteAccount(session.user.id, session.user.email);
    revalidateTag('recipes', 'max');
    revalidateTag('homepage', 'max');

    const res = NextResponse.json({ deleted: true, recipes: summary.recipes });
    for (const name of SESSION_COOKIES) {
      res.cookies.set(name, '', { path: '/', maxAge: 0, secure: name.startsWith('__Secure-') });
    }
    return res;
  } catch (error) {
    console.error('Account deletion failed:', error);
    return NextResponse.json({ error: 'Something went wrong deleting your account. Nothing was deleted.' }, { status: 500 });
  }
}
