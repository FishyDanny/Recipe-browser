import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import type Stripe from 'stripe';
import { getStripe, paymentsOffResponse } from '@/lib/stripe';
import prisma from '@/lib/prisma';
import { subscriptionChangeFor } from '@/lib/subscription';

type Outcome = 'applied' | 'ignored' | 'stale' | 'unknown-customer';

class DuplicateEvent extends Error {}

/**
 * Stripe webhook. Payments are off unless PAYMENTS_ENABLED=true and a key
 * and webhook secret are set; until then it answers 503.
 *
 * Each event is applied once (its id is stored in the same transaction as
 * the change), events older than the one behind the cook's current state are
 * ignored, and events for customers we do not know are acknowledged rather
 * than failed, so Stripe does not retry them for days.
 */
export async function POST(req: NextRequest) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !webhookSecret) {
    return paymentsOffResponse();
  }

  const body = await req.text();
  const sig = req.headers.get('stripe-signature');
  if (!sig) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  const change = subscriptionChangeFor(event);

  try {
    const outcome = await prisma.$transaction(async (tx): Promise<Outcome> => {
      try {
        await tx.stripeEvent.create({ data: { id: event.id, type: event.type } });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw new DuplicateEvent(event.id);
        }
        throw error;
      }

      if (!change) return 'ignored';

      const user = change.userId
        ? await tx.user.findUnique({ where: { id: change.userId }, select: { id: true } })
        : change.customerId
          ? await tx.user.findUnique({ where: { stripeCustomerId: change.customerId }, select: { id: true } })
          : null;
      if (!user) {
        console.warn(`[stripe] ${event.type} ${event.id} is for a customer we do not know; acknowledged without changes.`);
        return 'unknown-customer';
      }

      // Compare and set in one statement, so two events racing for the same
      // cook cannot let the older one win.
      const { count } = await tx.user.updateMany({
        where: {
          id: user.id,
          OR: [{ subscriptionUpdatedAt: null }, { subscriptionUpdatedAt: { lte: change.occurredAt } }],
        },
        data: { ...change.data, subscriptionUpdatedAt: change.occurredAt },
      });
      return count === 1 ? 'applied' : 'stale';
    });

    return NextResponse.json({ received: true, outcome });
  } catch (error) {
    if (error instanceof DuplicateEvent) {
      return NextResponse.json({ received: true, outcome: 'duplicate' });
    }
    console.error('Webhook handler error:', error);
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
  }
}
