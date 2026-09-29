import prisma from '@/lib/prisma';
import { NextResponse } from 'next/server';

/**
 * API rate limits, kept in Postgres so they hold across server instances,
 * serverless invocations and restarts. Each key has a fixed window; the
 * counter is incremented with one atomic upsert, so parallel requests cannot
 * slip past the limit. If the database cannot be reached the check falls
 * back to a per-process counter rather than failing the request.
 */

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  /** Seconds until the window resets. */
  retryAfterSeconds: number;
}

interface MemoryRecord {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, MemoryRecord>();

/** Per-process fallback. Also what the limiter uses while the database is down. */
export function memoryRateLimit(key: string, limit: number, windowMs: number, now: number = Date.now()): RateLimitResult {
  const record = memoryBuckets.get(key);
  if (!record || now >= record.resetAt) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { success: true, remaining: limit - 1, retryAfterSeconds: Math.ceil(windowMs / 1000) };
  }
  record.count += 1;
  const retryAfterSeconds = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
  return { success: record.count <= limit, remaining: Math.max(0, limit - record.count), retryAfterSeconds };
}

/** Clears the per-process fallback. For tests. */
export function resetMemoryRateLimits(): void {
  memoryBuckets.clear();
}

interface BucketRow {
  count: number;
  resetAt: Date;
}

const CLEANUP_INTERVAL_MS = 10 * 60_000;
let lastCleanup = 0;

/** Deletes expired counters at most every 10 minutes per instance, without holding up the request. */
function cleanUpExpiredBuckets(now: number): void {
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
  lastCleanup = now;
  prisma.rateLimitBucket.deleteMany({ where: { resetAt: { lt: new Date(now) } } }).catch(() => undefined);
}

/**
 * Counts one request against `key` and says whether it is within `limit`
 * requests per `windowMs`.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  try {
    const rows = await prisma.$queryRaw<BucketRow[]>`
      INSERT INTO "rate_limit_bucket" ("key", "count", "resetAt")
      VALUES (${key}, 1, now() + ${windowMs} * interval '1 millisecond')
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "rate_limit_bucket"."resetAt" <= now() THEN 1 ELSE "rate_limit_bucket"."count" + 1 END,
        "resetAt" = CASE WHEN "rate_limit_bucket"."resetAt" <= now() THEN EXCLUDED."resetAt" ELSE "rate_limit_bucket"."resetAt" END
      RETURNING "count", "resetAt"
    `;
    const row = rows[0];
    if (!row) throw new Error('Rate limit upsert returned no row');
    const now = Date.now();
    cleanUpExpiredBuckets(now);
    const count = Number(row.count);
    return {
      success: count <= limit,
      remaining: Math.max(0, limit - count),
      retryAfterSeconds: Math.max(1, Math.ceil((new Date(row.resetAt).getTime() - now) / 1000)),
    };
  } catch (error) {
    console.warn('[rate-limit] database unavailable, using the in-memory limiter:', error instanceof Error ? error.message : error);
    return memoryRateLimit(key, limit, windowMs);
  }
}

/**
 * Who a request is counted against: the signed-in user, or else the client
 * IP. The IP is the last `x-forwarded-for` entry, the one added by the proxy
 * nearest the app (Vercel sets the header to the client address itself), so
 * a client cannot get a fresh bucket by sending its own entries.
 */
export function rateLimitSubject(req: Request, userId?: string | null): string {
  if (userId) return `user:${userId}`;
  const forwarded = req.headers.get('x-forwarded-for')?.split(',').map((entry) => entry.trim()).filter(Boolean);
  const ip = forwarded?.at(-1) || req.headers.get('x-real-ip')?.trim() || 'unknown';
  return `ip:${ip}`;
}

/** A 429 with a Retry-After header and a plain message. */
export function rateLimitedResponse(result: RateLimitResult, message: string): NextResponse {
  return NextResponse.json(
    { error: message },
    { status: 429, headers: { 'Retry-After': String(result.retryAfterSeconds) } }
  );
}
