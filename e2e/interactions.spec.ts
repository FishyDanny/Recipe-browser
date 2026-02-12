import { test, expect } from '@playwright/test';

test.describe.skip('Recipe Interactions', () => {
  test.beforeEach(async ({ page }) => {
    const uniqueId = Date.now().toString();
    await page.goto('/register');
    await page.fill('input[placeholder="Gordon Ramsay"]', 'Fan ' + uniqueId);
    await page.fill(
      'input[placeholder="chef@kitchen.com"]',
      `fan${uniqueId}@test.com`
    );
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL(/login/);

    // Login
    await page.fill('input[type="email"]', `fan${uniqueId}@test.com`);
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL(/recipes/);
  });

  test('like, favorite, and comment on a recipe', async ({ page }) => {
    // 1. First, create a recipe to interact with
    await page.goto('/recipes/create');
    await page
      .locator('label:has-text("Title") + input')
      .fill('Interactivity Test');
    await page
      .locator('label:has-text("Description") + textarea')
      .fill('Test Description');
    await page.locator('textarea').nth(1).fill('Step 1'); // Instructions

    // Fill Story (RichText)
    const editor = page.locator('.ProseMirror');
    await editor.click();
    await editor.type('This is a story.');

    await page.click('button:has-text("Post Recipe")');

    // Verify on detail page
    await expect(page).toHaveURL(/\/recipes\/.+/);

    // 2. Like - Look for button with Heart icon
    // We use a broader selector then filter
    const likeBtn = page.locator('button:has(.lucide-heart)').first();
    await likeBtn.waitFor();
    await likeBtn.click();

    // 3. Favorite
    const favBtn = page.locator('button:has(.lucide-star)').first();
    await favBtn.waitFor();
    await favBtn.click();

    // 4. Comment
    // Use regex for partial match since placeholder might include extra text
    const commentBox = page.getByPlaceholder(/Share your thoughts/i);
    await commentBox.scrollIntoViewIfNeeded();
    await commentBox.fill('This is a test comment.');

    // Click 5 star rating
    await page.locator('button').filter({ hasText: '5' }).click();

    // Submit
    await page.locator('button:has(.lucide-send)').click();

    // Verify comment appears
    await expect(page.getByText('This is a test comment.')).toBeVisible();
  });
});
