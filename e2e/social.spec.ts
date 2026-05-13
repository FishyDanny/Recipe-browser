import { test, expect } from '@playwright/test';

test.describe('Social Features', () => {
  test.beforeEach(async ({ page }) => {
    const uniqueId = Date.now().toString();
    await page.goto('/register');
    await page.fill(
      'input[placeholder="Gordon Ramsay"]',
      'Social User ' + uniqueId
    );
    await page.fill(
      'input[placeholder="chef@kitchen.com"]',
      `social${uniqueId}@test.com`
    );
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL(/login/);

    // Login
    await page.fill('input[type="email"]', `social${uniqueId}@test.com`);
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL(/recipes/);
  });

  test('share and import flow', async ({ page }) => {
    // 1. Create a recipe to share
    const recipeTitle = `Shareable Dish ${Date.now()}`;
    await page.goto('/recipes/create');
    await page.locator('label:has-text("Title") + input').fill(recipeTitle);
    await page
      .locator('label:has-text("Description") + textarea')
      .fill('Share me');
    await page.locator('textarea').nth(1).fill('Step 1'); // Instructions
    await page.locator('.ProseMirror').fill('Story');
    await page.click('button:has-text("Post Recipe")');

    // 2. Get Import Code
    // Open menu
    // Wait for hydration
    await page.waitForTimeout(1000);
    const moreBtn = page
      .locator('button')
      .filter({ has: page.locator('.lucide-more-vertical') })
      .first();
    await moreBtn.waitFor();
    await moreBtn.click();
    await page.getByText('Share Code').click();

    // Extract code
    const codeElement = page.locator('.font-mono.tracking-widest');
    await codeElement.waitFor({ state: 'visible' });
    const importCode = await codeElement.textContent();
    expect(importCode).toBeTruthy();

    // Close modal
    await page.locator('button:has(.lucide-x)').last().click();

    // 3. Import (Simulate friend)
    await page.request.post('/api/auth/sign-out');
    await page.goto('/');
    await page.context().clearCookies();

    // New user
    const friendEmail = `friend${Date.now()}@test.com`;
    await page.goto('/register');
    await page.fill('input[placeholder="Gordon Ramsay"]', 'Friend');
    await page.fill('input[placeholder="chef@kitchen.com"]', friendEmail);
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL(/login/);

    // Login friend
    await page.fill('input[type="email"]', friendEmail);
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL(/recipes/);

    // Go to import
    await page.goto('/import');
    await page.fill('input[placeholder="e.g. A1B2C3D4"]', importCode!.trim());
    await page.click('button:has(.lucide-arrow-right)'); // Submit button

    // Verify redirect to recipe
    await expect(page.getByText(recipeTitle)).toBeVisible();
  });
});
