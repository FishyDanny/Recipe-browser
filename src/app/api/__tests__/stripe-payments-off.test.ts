/**
 * @jest-environment node
 *
 * The Stripe client used to be created at import time, so a missing
 * STRIPE_SECRET_KEY crashed `next build` ("Neither apiKey nor
 * config.authenticator provided"). These tests load the library and the
 * three Stripe routes with no key and check they answer 503 without touching
 * auth or the database. Nothing here talks to Stripe.
 */
import { NextRequest } from 'next/server';

type StripeLib = typeof import('@/lib/stripe');
type RouteHandler = (req: NextRequest) => Promise<Response>;

interface RouteModule {
  POST: RouteHandler;
}

interface ErrorBody {
  error: string;
}

const mockGetSession = jest.fn();
const mockFindUnique = jest.fn();
const mockUpdate = jest.fn();

jest.mock('@/lib/auth-utils', () => ({
  getSession: () => mockGetSession(),
}));

jest.mock('@/lib/prisma', () => {
  const prismaMock = {
    user: {
      findUnique: (args: unknown) => mockFindUnique(args),
      update: (args: unknown) => mockUpdate(args),
    },
  };
  return { __esModule: true, default: prismaMock, prisma: prismaMock };
});

const STRIPE_ENV_NAMES = ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'] as const;
const savedEnv: Partial<Record<(typeof STRIPE_ENV_NAMES)[number], string>> = {};

beforeAll(() => {
  for (const name of STRIPE_ENV_NAMES) {
    savedEnv[name] = process.env[name];
  }
});

afterAll(() => {
  for (const name of STRIPE_ENV_NAMES) {
    if (savedEnv[name] === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = savedEnv[name];
    }
  }
});

beforeEach(() => {
  for (const name of STRIPE_ENV_NAMES) {
    delete process.env[name];
  }
  // A fresh module registry per test, so the cached client never leaks
  // between the "no key" and "fake key" cases.
  jest.resetModules();
  mockGetSession.mockReset();
  mockFindUnique.mockReset();
  mockUpdate.mockReset();
});

async function loadStripeLib(): Promise<StripeLib> {
  return import('@/lib/stripe');
}

async function loadRoute(name: 'checkout' | 'portal' | 'webhook'): Promise<RouteModule> {
  switch (name) {
    case 'checkout':
      return import('@/app/api/stripe/checkout/route');
    case 'portal':
      return import('@/app/api/stripe/portal/route');
    case 'webhook':
      return import('@/app/api/stripe/webhook/route');
  }
}

function postRequest(path: string): NextRequest {
  return new NextRequest(`http://localhost${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'stripe-signature': 't=1,v1=fake' },
    body: JSON.stringify({ planKey: 'pro', billing: 'monthly' }),
  });
}

describe('Stripe library without a key', () => {
  it('loads, reports payments off and hands out no client', async () => {
    const lib = await loadStripeLib();

    expect(lib.paymentsEnabled()).toBe(false);
    expect(lib.getStripe()).toBeNull();
  });

  it('builds a 503 response with a plain message and nothing else', async () => {
    const lib = await loadStripeLib();
    const res = lib.paymentsOffResponse();

    expect(res.status).toBe(503);
    expect((await res.json()) as ErrorBody).toEqual({ error: lib.PAYMENTS_OFF_MESSAGE });
  });
});

describe.each(['checkout', 'portal', 'webhook'] as const)('POST /api/stripe/%s without a key', (name) => {
  it('answers 503 before reaching auth or the database', async () => {
    const { PAYMENTS_OFF_MESSAGE } = await loadStripeLib();
    const { POST } = await loadRoute(name);

    const res = await POST(postRequest(`/api/stripe/${name}`));

    expect(res.status).toBe(503);
    expect((await res.json()) as ErrorBody).toEqual({ error: PAYMENTS_OFF_MESSAGE });
    expect(mockGetSession).not.toHaveBeenCalled();
    expect(mockFindUnique).not.toHaveBeenCalled();
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});

describe('POST /api/stripe/webhook with a key but no webhook secret', () => {
  it('answers 503 instead of rejecting the event as a bad signature', async () => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_not_a_real_key';
    const { PAYMENTS_OFF_MESSAGE } = await loadStripeLib();
    const { POST } = await loadRoute('webhook');

    const res = await POST(postRequest('/api/stripe/webhook'));

    expect(res.status).toBe(503);
    expect((await res.json()) as ErrorBody).toEqual({ error: PAYMENTS_OFF_MESSAGE });
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});

describe('Stripe library with a key', () => {
  it('creates the client on first use and reuses it', async () => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_not_a_real_key';
    const lib = await loadStripeLib();

    const first = lib.getStripe();
    const second = lib.getStripe();

    expect(lib.paymentsEnabled()).toBe(true);
    expect(first).not.toBeNull();
    expect(typeof first?.checkout.sessions.create).toBe('function');
    expect(second).toBe(first);
  });
});
