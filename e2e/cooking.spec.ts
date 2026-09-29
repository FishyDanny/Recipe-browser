import { test, expect } from '@playwright/test';
import { logIn, registerNewCook } from './helpers';

test.describe('Cooking a recipe', () => {
  test('a US recipe converts the Aussie way, scales, and Cook Mode follows along', async ({ page }) => {
    await page.goto('/recipes/buttermilk-pancakes');
    const ingredients = page.getByRole('region', { name: 'Ingredients' }).getByTestId('ingredient-list');
    await expect(ingredients).toContainText('2 cups all-purpose flour');

    await page.getByRole('button', { name: 'Cook it the Aussie way' }).first().click();
    await expect(ingredients).toContainText('250 g plain flour');
    await expect(ingredients).toContainText('475 ml buttermilk');
    await expect(ingredients).toContainText('55 g unsalted butter, melted');
    await expect(page.getByText('Heat the oven to 90°C so you can keep the first batches warm.')).toBeVisible();

    await page.getByRole('button', { name: 'More servings' }).click();
    await page.getByRole('button', { name: 'More servings' }).click();
    await page.getByRole('button', { name: 'More servings' }).click();
    await page.getByRole('button', { name: 'More servings' }).click();
    await expect(page.getByLabel('Servings', { exact: true })).toHaveValue('8');
    await expect(ingredients).toContainText('500 g plain flour');

    await page.getByRole('button', { name: 'Cook Mode' }).click();
    const dialog = page.getByRole('dialog', { name: /Cook Mode: Buttermilk Pancakes/ });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('checkbox', { name: '500 g plain flour' })).toBeVisible();
    await dialog.getByRole('button', { name: /Next step/ }).click();
    await expect(dialog.getByText('Step 2 of 7')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('a cook creates a recipe, finds it by search and opens it by share code', async ({ page, browser }) => {
    await registerNewCook(page, 'creator');
    const title = `Test Damper ${Date.now()}`;
    await page.goto('/recipes/create');
    await page.getByLabel('Recipe name').fill(title);
    await page.getByLabel('Short description').fill('Campfire bread for testing.');
    await page.getByLabel('Ingredient 1 amount').fill('3');
    await page.getByLabel('Ingredient 1 unit').selectOption('cup');
    await page.getByLabel('Ingredient 1 name').fill('self-raising flour');
    await page.getByLabel('Step 1', { exact: true }).fill('Mix, shape and bake at 200°C for 25 minutes.');
    await page.getByRole('button', { name: 'Post recipe' }).click();

    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible({ timeout: 30_000 });

    await page.getByRole('button', { name: 'Share' }).click();
    const code = (await page.getByTestId('import-code').textContent())?.trim() ?? '';
    expect(code).toMatch(/^[A-Z0-9]{8}$/);
    await page.keyboard.press('Escape');

    await page.goto(`/recipes?search=${encodeURIComponent('damper')}`);
    await expect(page.getByRole('link', { name: title })).toBeVisible();

    const friend = await browser.newPage();
    await friend.goto('/import');
    await friend.getByPlaceholder('e.g. A1B2C3D4').fill(code);
    await friend.getByRole('button', { name: 'Open recipe' }).click();
    await expect(friend.getByRole('heading', { level: 1, name: title })).toBeVisible({ timeout: 30_000 });
    await friend.close();
  });

  test('an unknown recipe is a real 404', async ({ page }) => {
    const res = await page.goto('/recipes/no-such-recipe');
    expect(res?.status()).toBe(404);
    const compare = await page.goto('/recipes/no-such-recipe/compare');
    expect(compare?.status()).toBe(404);
  });

  test('seeded share codes open their recipes', async ({ page }) => {
    const res = await page.request.get('/api/import/PANCAKE5');
    expect(res.status()).toBe(200);
    expect((await res.json()).slug).toBe('buttermilk-pancakes');
  });

  test('likes, saves and ratings survive a reload on the slug URL', async ({ page }) => {
    await logIn(page, 'tom@example.com');
    await page.goto('/recipes/one-bowl-banana-bread');

    // Wait for each write to finish, so the reload below cannot cancel one in flight.
    await Promise.all([
      page.waitForResponse((res) => res.url().endsWith('/like') && res.ok()),
      page.getByRole('button', { name: /^Like this recipe/ }).click(),
    ]);
    await expect(page.getByRole('button', { name: /^Unlike this recipe/ })).toHaveAttribute('aria-pressed', 'true');
    await Promise.all([
      page.waitForResponse((res) => res.url().endsWith('/favorite') && res.ok()),
      page.getByRole('button', { name: 'Save to your cookbook' }).click(),
    ]);
    await expect(page.getByRole('button', { name: /Saved to your cookbook/ })).toBeVisible();
    await page.getByRole('button', { name: '4 out of 5' }).click();
    await expect(page.getByText('Saved: 4 out of 5')).toBeVisible();

    await page.reload();
    await expect(page.getByRole('button', { name: /^Unlike this recipe, 2 likes/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: /Saved to your cookbook/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: /4 out of 5, selected/ })).toBeVisible();

    // Liking again from a stale page must not remove the like.
    const recipeId = await page.evaluate(() =>
      fetch('/api/import/BANANA12').then((r) => r.json()).then((d: { id: string }) => d.id)
    );
    const again = await page.request.post(`/api/recipes/${recipeId}/like`, { data: { active: true } });
    expect(await again.json()).toEqual({ active: true, count: 2 });
  });

  test('comments post with a rating, and a rating of 99 is refused', async ({ page }) => {
    await logIn(page, 'casey@example.com');
    await page.goto('/recipes/lemon-delicious-pudding');
    await page.getByLabel('Add a comment').fill('Lovely with cream.');
    await page.getByRole('button', { name: 'Post comment' }).click();
    await expect(page.getByText('Lovely with cream.')).toBeVisible();

    const recipeId = await page.evaluate(() =>
      fetch('/api/import/LEMOND10').then((r) => r.json()).then((d: { id: string }) => d.id)
    );
    const res = await page.request.post(`/api/recipes/${recipeId}/comments`, { data: { content: 'x', rating: 99 } });
    expect(res.status()).toBe(400);
  });
});
