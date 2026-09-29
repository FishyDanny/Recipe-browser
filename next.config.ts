import { withSentryConfig } from '@sentry/nextjs/config';
import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  output: 'standalone',
  distDir: process.env.TEST_DIST_DIR || '.next',
  turbopack: {
    root: path.resolve(__dirname),
  },
  async redirects() {
    return [{ source: '/pro', destination: '/pricing', permanent: true }];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(), geolocation=()', // Allow camera for QR scanning
          },
        ],
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  silent: true,
  org: 'recipe-browser',
  project: 'recipe-browser',
});
