import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { prisma } from '@/lib/prisma';

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'sqlite',
  }),
  emailAndPassword: {
    enabled: true,
  },
  trustedOrigins: [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:3007', // Add 3007
    'http://127.0.0.1:3007',
    // Keep old ones
    'http://localhost:3005',
    'http://127.0.0.1:3005',
    'http://localhost:3006',
    'http://127.0.0.1:3006',
    'http://localhost:3001',
    'http://127.0.0.1:3001',
    'http://localhost:3002',
    'http://127.0.0.1:3002',
    'http://localhost:3003',
    'http://127.0.0.1:3003',
    'http://localhost:3004',
    'http://127.0.0.1:3004',
    'http://172.29.112.1:3000',
    'http://192.168.0.179:3000',
    'http://192.168.0.171:3000',
  ],
});
