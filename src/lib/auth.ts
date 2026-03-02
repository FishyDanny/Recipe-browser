import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { prisma } from '@/lib/prisma';

function collectTrustedOrigins() {
  const originSet = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);

  if (process.env.BETTER_AUTH_URL) {
    originSet.add(process.env.BETTER_AUTH_URL);
  }

  if (process.env.VERCEL_URL) {
    originSet.add(`https://${process.env.VERCEL_URL}`);
  }

  const extraOrigins = process.env.BETTER_AUTH_TRUSTED_ORIGINS
    ?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  extraOrigins?.forEach((origin) => originSet.add(origin));

  return Array.from(originSet);
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  emailAndPassword: {
    enabled: true,
  },
  trustedOrigins: collectTrustedOrigins(),
});
