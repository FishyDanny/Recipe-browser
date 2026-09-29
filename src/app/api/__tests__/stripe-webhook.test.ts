/**
 * @jest-environment node
 *
 * Posts signed events through the real webhook route. Payments are switched
 * on only inside this file, with a made-up key and secret; nothing talks to
 * Stripe (signature checks are local).
 */
import { NextRequest } from 'next/server';
import Stripe from 'stripe';

interface FakeUser {
  id: string;
  stripeCustomerId: string | null;
  subscriptionStatus: string;
  subscriptionTier: string | null;
  currentPeriodEnd: Date | null;
  subscriptionUpdatedAt: Date | null;
}

interface UpdateManyArgs {
  where: { id: string; OR: Array<{ subscriptionUpdatedAt: null | { lte: Date } }> };
  data: Partial<FakeUser>;
}

// A small in-memory stand-in for the two tables the route touches, with
// Postgres-like behaviour for duplicates and rolled-back transactions.
const store: { users: FakeUser[]; events: Set<string>; failNextUpdate: boolean } = {
  users: [],
  events: new Set(),
  failNextUpdate: false,
};

jest.mock('@/lib/prisma', () => {
  const makeTx = (pendingEvents: string[]) => ({
    stripeEvent: {
      create: jest.fn(async ({ data }: { data: { id: string } }) => {
        if (store.events.has(data.id) || pendingEvents.includes(data.id)) {
          const { Prisma: RealPrisma } = jest.requireActual<typeof import('@prisma/client')>('@prisma/client');
          throw new RealPrisma.PrismaClientKnownRequestError('Unique constraint failed', { code: 'P2002', clientVersion: 'test' });
        }
        pendingEvents.push(data.id);
        return data;
      }),
    },
    user: {
      findUnique: jest.fn(async ({ where }: { where: { id?: string; stripeCustomerId?: string } }) => {
        const user = store.users.find((u) => (where.id ? u.id === where.id : u.stripeCustomerId === where.stripeCustomerId));
        return user ? { id: user.id } : null;
      }),
      updateMany: jest.fn(async ({ where, data }: UpdateManyArgs) => {
        if (store.failNextUpdate) {
          store.failNextUpdate = false;
          throw new Error('database went away');
        }
        const user = store.users.find((u) => u.id === where.id);
        const allowed =
          user &&
          (user.subscriptionUpdatedAt === null ||
            where.OR.some((c) => c.subscriptionUpdatedAt !== null && user.subscriptionUpdatedAt !== null && user.subscriptionUpdatedAt <= c.subscriptionUpdatedAt.lte));
        if (!user || !allowed) return { count: 0 };
        Object.assign(user, data);
        return { count: 1 };
      }),
    },
  });
  const prismaMock = {
    $transaction: jest.fn(async (fn: (tx: ReturnType<typeof makeTx>) => Promise<unknown>) => {
      const pending: string[] = [];
      const snapshot = store.users.map((u) => ({ ...u }));
      try {
        const result = await fn(makeTx(pending));
        pending.forEach((id) => store.events.add(id));
        return result;
      } catch (error) {
        store.users = snapshot;
        throw error;
      }
    }),
  };
  return { __esModule: true, default: prismaMock, prisma: prismaMock };
});

import { POST as webhook } from '../stripe/webhook/route';

const SECRET = 'whsec_test_only_not_a_real_secret';
const stripe = new Stripe('sk_test_fake_key_for_signature_helpers_only');
const savedEnv = { ...process.env };

let eventCounter = 0;
function signedRequest(type: string, object: Record<string, unknown>, created: number, id?: string, secret = SECRET) {
  eventCounter += 1;
  const payload = JSON.stringify({ id: id ?? `evt_test_${eventCounter}`, object: 'event', type, created, data: { object } });
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret });
  return new NextRequest('http://localhost/api/stripe/webhook', {
    method: 'POST',
    body: payload,
    headers: { 'stripe-signature': header, 'content-type': 'application/json' },
  });
}

const sam = () => store.users.find((u) => u.id === 'sam') as FakeUser;
const T0 = 1_790_000_000;

beforeEach(() => {
  process.env = { ...savedEnv, PAYMENTS_ENABLED: 'true', STRIPE_SECRET_KEY: 'sk_test_fake', STRIPE_WEBHOOK_SECRET: SECRET };
  store.users = [
    { id: 'sam', stripeCustomerId: 'cus_sam', subscriptionStatus: 'free', subscriptionTier: null, currentPeriodEnd: null, subscriptionUpdatedAt: null },
  ];
  store.events = new Set();
  store.failNextUpdate = false;
});

afterAll(() => {
  process.env = savedEnv;
});

describe('Stripe webhook', () => {
  it('stays off (503) without the switch, key and secret', async () => {
    process.env = { ...savedEnv, PAYMENTS_ENABLED: 'false' };
    const res = await webhook(signedRequest('customer.subscription.updated', { status: 'active', customer: 'cus_sam' }, T0));
    expect(res.status).toBe(503);
  });

  it('rejects a bad signature', async () => {
    const res = await webhook(signedRequest('customer.subscription.updated', { status: 'active', customer: 'cus_sam' }, T0, undefined, 'whsec_wrong'));
    expect(res.status).toBe(400);
    expect(sam().subscriptionStatus).toBe('free');
  });

  it('activates on checkout and records the time of the event', async () => {
    const res = await webhook(
      signedRequest('checkout.session.completed', {
        mode: 'subscription',
        customer: 'cus_sam',
        payment_status: 'paid',
        metadata: { userId: 'sam', planKey: 'family' },
      }, T0)
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ received: true, outcome: 'applied' });
    expect(sam()).toMatchObject({ subscriptionStatus: 'active', subscriptionTier: 'family', subscriptionUpdatedAt: new Date(T0 * 1000) });
  });

  it.each([
    ['incomplete', 'free'],
    ['incomplete_expired', 'free'],
    ['unpaid', 'past_due'],
    ['paused', 'past_due'],
    ['trialing', 'active'],
  ])('handles a %s subscription without a 500 (stored as %s)', async (status, expected) => {
    const res = await webhook(signedRequest('customer.subscription.updated', { status, customer: 'cus_sam', items: { data: [] } }, T0));
    expect(res.status).toBe(200);
    expect(sam().subscriptionStatus).toBe(expected);
  });

  it('acknowledges events for unknown customers instead of failing', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const res = await webhook(signedRequest('customer.subscription.deleted', { customer: 'cus_nobody' }, T0));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ received: true, outcome: 'unknown-customer' });
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('applies a replayed event only once', async () => {
    const first = await webhook(signedRequest('invoice.payment_failed', { customer: 'cus_sam' }, T0, 'evt_same'));
    expect((await first.json()).outcome).toBe('applied');
    sam().subscriptionStatus = 'active'; // something later changed it
    const replay = await webhook(signedRequest('invoice.payment_failed', { customer: 'cus_sam' }, T0, 'evt_same'));
    expect(replay.status).toBe(200);
    expect((await replay.json()).outcome).toBe('duplicate');
    expect(sam().subscriptionStatus).toBe('active');
  });

  it('ignores an event older than the one already applied', async () => {
    await webhook(signedRequest('customer.subscription.deleted', { customer: 'cus_sam' }, T0 + 60));
    expect(sam().subscriptionStatus).toBe('canceled');

    const late = await webhook(signedRequest('customer.subscription.updated', { status: 'active', customer: 'cus_sam', items: { data: [] } }, T0));
    expect(late.status).toBe(200);
    expect((await late.json()).outcome).toBe('stale');
    expect(sam().subscriptionStatus).toBe('canceled');
  });

  it('answers 500 and keeps no record when applying fails, so Stripe retries it', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    store.failNextUpdate = true;
    const failed = await webhook(signedRequest('invoice.payment_failed', { customer: 'cus_sam' }, T0, 'evt_retry'));
    expect(failed.status).toBe(500);
    expect(store.events.has('evt_retry')).toBe(false);

    const retried = await webhook(signedRequest('invoice.payment_failed', { customer: 'cus_sam' }, T0, 'evt_retry'));
    expect((await retried.json()).outcome).toBe('applied');
    expect(sam().subscriptionStatus).toBe('past_due');
    error.mockRestore();
  });

  it('keeps unknown event types as a no-op', async () => {
    const res = await webhook(signedRequest('customer.created', { id: 'cus_new' }, T0));
    expect(await res.json()).toEqual({ received: true, outcome: 'ignored' });
  });
});

