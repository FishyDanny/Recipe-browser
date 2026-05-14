import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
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
    baseURL: 'http://localhost:3007',
    trace: 'on-first-retry',
    actionTimeout: 15000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npx prisma db push --force-reset && npx tsx prisma/seed.ts && npm run dev -- -p 3007',
    url: 'http://localhost:3007',
    reuseExistingServer: false,
    timeout: 120 * 1000,
    env: {
      DATABASE_URL: 'postgresql://recipe_browser:recipe_browser@localhost:5432/recipe_browser_test',
      DIRECT_URL: 'postgresql://recipe_browser:recipe_browser@localhost:5432/recipe_browser_test',
      BETTER_AUTH_URL: 'http://localhost:3007',
      PORT: '3007',
      TEST_DIST_DIR: '.artifacts/next-test-3007',
    },
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
