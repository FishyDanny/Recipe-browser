// In-memory token bucket rate limiting for Vercel Edge/Serverless environments
// * Note: In a heavily scaled multi-region environment, Upstash Redis would replace this.

type RateLimitRecord = {
  count: number;
  resetAt: number;
};

const rateLimitMap = new Map<string, RateLimitRecord>();

export function rateLimit(
  ip: string,
  limit: number = 20, // max requests
  windowMs: number = 60000 // default 1 minute
): { success: boolean; remaining: number } {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
    return { success: true, remaining: limit - 1 };
  }

  if (record.count >= limit) {
    return { success: false, remaining: 0 };
  }

  record.count += 1;
  return { success: true, remaining: limit - record.count };
}
