import { test, expect } from '@playwright/test';
import { logIn } from './helpers';

test.describe('Family recipe tree', () => {
  test('the tree is visible and the comparison lines up what changed', async ({ page }) => {
    await page.goto('/recipes/kates-slow-cooker-lamb-shanks');
    const tree = page.getByRole('region', { name: 'Family recipe tree' });
    await expect(tree).toBeVisible();
    await expect(tree.getByRole('link', { name: "Nan's Lamb Shanks", exact: true })).toBeVisible();
    await expect(tree.getByText("Kate's Slow-Cooker Lamb Shanks", { exact: true })).toHaveAttribute('aria-current', 'page');

    await tree.getByRole('link', { name: /What changed from Nan's Lamb Shanks/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Kate’s version compared with Nan Pearl’s');
    const beefStock = page.getByRole('row', { name: /beef stock/ });
    await expect(beefStock).toContainText('500 ml');
    await expect(beefStock).toContainText('250 ml');
    await expect(beefStock).toContainText('Changed');
    await expect(page.getByRole('row', { name: /washed potatoes/ })).toContainText('Added');
  });

  test('a remix keeps its link to the original and shows up in the tree', async ({ page }) => {
    await logIn(page, 'sam@example.com');
    await page.goto('/recipes/nans-lamb-shanks');
    await page.getByRole('button', { name: 'Remix' }).click();
    const dialog = page.getByRole('dialog', { name: 'Make your own version' });
    await dialog.getByLabel(/What will you change/).fill('Extra rosemary and a splash of balsamic.');
    await dialog.getByRole('button', { name: 'Create my version' }).click();

    await expect(page).toHaveURL(/\/edit$/, { timeout: 30_000 });
    await expect(page.getByLabel('What did you change?')).toHaveValue('Extra rosemary and a splash of balsamic.');
    await page.getByLabel('Recipe name').fill("Sam's Balsamic Lamb Shanks");
    await page.getByRole('button', { name: 'Save changes' }).click();

    await expect(page.getByRole('heading', { level: 1, name: "Sam's Balsamic Lamb Shanks" })).toBeVisible({ timeout: 30_000 });
    const tree = page.getByRole('region', { name: 'Family recipe tree' });
    await expect(tree.getByText("Sam's Balsamic Lamb Shanks", { exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(tree.getByText('Extra rosemary and a splash of balsamic.')).toBeVisible();
    await expect(page.getByText('Remixed from')).toBeVisible();
  });
});
