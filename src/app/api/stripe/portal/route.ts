import { NextRequest, NextResponse } from 'next/server';
import { getStripe, paymentsOffResponse } from '@/lib/stripe';
import { getSession } from '@/lib/auth-utils';
import prisma from '@/lib/prisma';

export async function POST(req: NextRequest) {
  const stripe = getStripe();
  if (!stripe) {
    return paymentsOffResponse();
  }

  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { stripeCustomerId: true },
    });

    if (!user?.stripeCustomerId) {
      return NextResponse.json({ error: 'No Stripe customer found' }, { status: 400 });
    }

    const origin = req.headers.get('origin') || process.env.BETTER_AUTH_URL || 'http://localhost:3000';

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${origin}/pricing`,
    });

    return NextResponse.json({ url: portalSession.url });
  } catch (error) {
    console.error('Stripe portal error:', error);
    return NextResponse.json({ error: 'Failed to create portal session' }, { status: 500 });
  }
}