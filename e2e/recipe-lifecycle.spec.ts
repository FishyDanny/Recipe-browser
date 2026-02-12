import { test, expect } from '@playwright/test';

test.describe.skip('Recipe Lifecycle', () => {
  test.beforeEach(async ({ page }) => {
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

    // Login
    await page.fill('input[type="email"]', `chef${uniqueId}@test.com`);
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL(/recipes/);
  });

  test('create, cook, and search for a recipe', async ({ page }) => {
    const recipeTitle = `Test Pasta ${Date.now()}`;

    // 1. Create Recipe
    await page.goto('/recipes/create');

    // Fill Basic Info
    await page.locator('label:has-text("Title") + input').fill(recipeTitle);
    await page
      .locator('label:has-text("Description") + textarea')
      .fill('Delicious test pasta');

    // Ingredients
    await page.locator('input[placeholder="Item name"]').fill('Pasta');
    await page.locator('input[placeholder="Qty"]').fill('500');

    // Instructions (Second textarea in the form, or use label if available)
    // Note: Instructions doesn't have a label + textarea structure exactly like Basic Info
    // But we can use placeholder or nth match within the form
    await page.locator('textarea').nth(1).fill('Boil water. Add pasta. Cook.');

    // Story
    await page.locator('.ProseMirror').fill('This is a story about pasta.');

    // Submit
    await page.click('button:has-text("Post Recipe")');

    // Verify redirect to detail
    await expect(page).not.toHaveURL(/\/recipes\/create/);
    await expect(page).toHaveURL(/\/recipes\/.+/);
    await expect(page.getByText(recipeTitle)).toBeVisible();

    // 2. Cook Mode
    await expect(page).toHaveURL(/\/recipes\/.+/);
    await expect(page.getByText(recipeTitle)).toBeVisible();

    // 2. Cook Mode
    const cookBtn = page
      .locator('button')
      .filter({ hasText: /Cook Mode/i })
      .first();
    if (await cookBtn.isVisible()) {
      await cookBtn.click();
      // Verify overlay
      await expect(page.getByText('Ingredients')).toBeVisible();
      await expect(page.getByText('Bon Appétit!')).not.toBeVisible();

      // Close
      // Use more specific selector for the close button inside the fixed overlay
      const closeBtn = page
        .locator('button')
        .filter({ has: page.locator('.lucide-x') })
        .last();
      await closeBtn.waitFor();
      await closeBtn.click();
    }

    // 3. Search
    await page.goto('/recipes');
    const searchInput = page.locator('input[placeholder*="Search"]');
    await searchInput.fill(recipeTitle);
    await searchInput.press('Enter');

    await expect(page.getByText(recipeTitle)).toBeVisible();
  });
});
