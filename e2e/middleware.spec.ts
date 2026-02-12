import { test, expect } from '@playwright/test';

test.describe('Middleware Protection', () => {
  test('should redirect unauthenticated user to login when accessing protected route', async ({
    page,
  }) => {
    await page.goto('/recipes/create');

    await expect(page).toHaveURL(/login\?callbackUrl=%2Frecipes%2Fcreate/);

    await page.goto('/profile');
    await expect(page).toHaveURL(/login\?callbackUrl=%2Fprofile/);
  });

  test('should allow authenticated user to access protected route', async ({
    page,
  }) => {
    const uniqueId = Date.now().toString();
    await page.goto('/register');
    await page.fill('input[placeholder="Gordon Ramsay"]', 'Chef ' + uniqueId);
    await page.fill(
      'input[placeholder="chef@kitchen.com"]',
      `chef${uniqueId}@test.com`
    );
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    await page.waitForURL(/login/);

    await page.fill('input[type="email"]', `chef${uniqueId}@test.com`);
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL(/recipes/);

    await page.goto('/recipes/create');
    await expect(page).toHaveURL(/\/recipes\/create/);
  });
});
