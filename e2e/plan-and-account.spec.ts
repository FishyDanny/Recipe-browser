import { test, expect } from '@playwright/test';
import { registerNewCook } from './helpers';

test.describe('Meal plan, shopping list and your data', () => {
  test('a cook plans a dinner, fills the shopping list, downloads their data and deletes the account', async ({ page }) => {
    const { email } = await registerNewCook(page, 'planner');

    await page.goto('/plan');
    await expect(page.getByRole('heading', { name: "This week's cooking" })).toBeVisible();

    await page.getByRole('button', { name: /Add a recipe for .* dinner/ }).first().click();
    await page.getByLabel('Search recipes', { exact: true }).fill('shanks');
    await page.getByRole('dialog').getByRole('button', { name: "Nan's Lamb Shanks" }).click();
    await expect(page.getByRole('link', { name: "Nan's Lamb Shanks" })).toBeVisible();

    await page.getByRole('button', { name: "Add this week's ingredients" }).click();
    await expect(page.getByText(/Added \d+ items from 1 planned meal\./)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Meat and seafood' })).toBeVisible();
    await expect(page.getByRole('checkbox', { name: /lamb shanks/ })).toBeVisible();

    // The plan survives a reload.
    await page.reload();
    await expect(page.getByRole('link', { name: "Nan's Lamb Shanks" })).toBeVisible();

    await page.goto('/profile');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: /Download my data/ }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^recipebrowser-data-\d{4}-\d{2}-\d{2}\.json$/);
    const exported = await page.request.get('/api/account/export');
    const data = await exported.json();
    expect(data.profile.email).toBe(email);
    expect(data.mealPlan).toHaveLength(1);
    expect(JSON.stringify({ ...data, notes: '' })).not.toMatch(/password|token/i);

    await page.getByRole('button', { name: 'Delete my account' }).click();
    const dialog = page.getByRole('dialog', { name: 'Delete your account?' });
    await dialog.getByLabel('Your password').fill('not-my-password');
    await dialog.getByRole('button', { name: 'Delete my account' }).click();
    await expect(dialog.getByRole('alert')).toHaveText("That password isn't right.");

    await dialog.getByLabel('Your password').fill('a-long-test-password');
    await dialog.getByRole('button', { name: 'Delete my account' }).click();
    await expect(page).toHaveURL(/\/account-deleted/);
    await expect(page.getByRole('heading', { name: 'Your account is deleted' })).toBeVisible();

    const afterwards = await page.request.get('/api/account/export');
    expect(afterwards.status()).toBe(401);
  });
});
