import { test, expect } from '@playwright/test';

test.describe('Recipe Lifecycle', () => {
  test.beforeEach(async ({ page }) => {
    const uniqueId = Date.now().toString();
    await page.goto('/register');
    await page.fill('input[placeholder="Gordon Ramsay"]', 'Chef ' + uniqueId);
    await page.fill('input[placeholder="chef@kitchen.com"]', `chef${uniqueId}@test.com`);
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
    // Using nth-match or type for robustness
    await page.locator('input[type="text"]').first().fill(recipeTitle);
    await page.locator('textarea').first().fill('Delicious test pasta');
    
    // Ingredients
    await page.locator('input[placeholder="Item name"]').fill('Pasta');
    await page.locator('input[placeholder="Qty"]').fill('500');
    
    // Story
    await page.locator('.ProseMirror').fill('This is a story about pasta.');

    // Submit
    await page.click('button:has-text("Post Recipe")');
    
    // Verify redirect to detail
    await expect(page).toHaveURL(/\/recipes\/.+/);
    await expect(page.getByText(recipeTitle, { exact: true })).toBeVisible();

    // 2. Cook Mode
    const cookBtn = page.locator('button').filter({ hasText: /Cook Mode/i }).first();
    if (await cookBtn.isVisible()) {
        await cookBtn.click();
        // Verify overlay
        await expect(page.getByText('Ingredients')).toBeVisible();
        await expect(page.getByText('Bon Appétit!')).not.toBeVisible();
        
        // Close
        await page.locator('button:has(.lucide-x)').first().click();
    }
    
    // 3. Search
    await page.goto('/recipes');
    const searchInput = page.locator('input[placeholder*="Search"]');
    await searchInput.fill(recipeTitle);
    await searchInput.press('Enter');
    
    await expect(page.getByText(recipeTitle)).toBeVisible();
  });
});
