import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';

const PROTECTED_ROUTES = ['/recipes/create', '/profile', '/share', '/plan'];

function hasSessionCookie(request: NextRequest): boolean {
  return Boolean(
    request.cookies.get('better-auth.session_token') || request.cookies.get('__Secure-better-auth.session_token')
  );
}

/** Anyone who is not an admin gets a real 404 for /admin, before any page code runs. */
async function isAdmin(request: NextRequest): Promise<boolean> {
  if (!hasSessionCookie(request)) return false;
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user?.id) return false;
    const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true } });
    return user?.role === 'admin';
  } catch {
    return false;
  }
}

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    if (!(await isAdmin(request))) {
      // Rewrite to a path with no route so Next serves its 404 page with a 404 status.
      return NextResponse.rewrite(new URL('/404-not-found', request.url), { status: 404 });
    }
    return NextResponse.next();
  }

  const isProtectedRoute = PROTECTED_ROUTES.some((route) => pathname.startsWith(route));
  if (isProtectedRoute && !hasSessionCookie(request)) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/recipes/create/:path*', '/profile/:path*', '/share/:path*', '/plan', '/plan/:path*', '/admin', '/admin/:path*'],
};
