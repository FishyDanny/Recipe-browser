import { defineConfig, devices } from '@playwright/test';

/**
 * E2E runs against its own database. It applies the migrations and reseeds
 * (the seed clears its tables first), so point E2E_DATABASE_URL at a scratch
 * database, never one with data you want to keep. There is no
 * `db push --force-reset`: migrations are what production uses.
 */
const port = Number(process.env.E2E_PORT ?? 3007);
const databaseUrl =
  process.env.E2E_DATABASE_URL ??
  'postgresql://recipe_browser:recipe_browser@localhost:5432/recipe_browser_test';
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: process.env.CI
    ? [
        ['github'],
        ['html', { outputFolder: '.artifacts/playwright-report', open: 'never' }],
      ]
    : [['html', { outputFolder: '.artifacts/playwright-report', open: 'never' }]],
  outputDir: '.artifacts/test-results',
  timeout: 60000,
  use: {
    baseURL,
    trace: 'on-first-retry',
    actionTimeout: 15000,
    locale: 'en-AU',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Optional: reuse an already-installed Chromium instead of downloading one.
        ...(process.env.E2E_CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.E2E_CHROMIUM_PATH } } : {}),
      },
    },
  ],
  webServer: process.env.E2E_SKIP_WEBSERVER
    ? undefined
    : {
        command: `npx prisma migrate deploy && npx tsx prisma/seed.ts && npm run dev -- -p ${port}`,
        url: baseURL,
        reuseExistingServer: false,
        timeout: 180 * 1000,
        env: {
          DATABASE_URL: databaseUrl,
          DIRECT_URL: databaseUrl,
          BETTER_AUTH_URL: baseURL,
          BETTER_AUTH_TRUSTED_ORIGINS: baseURL,
          PORT: String(port),
          TEST_DIST_DIR: `.artifacts/next-test-${port}`,
        },
        stdout: 'pipe',
        stderr: 'pipe',
      },
});
