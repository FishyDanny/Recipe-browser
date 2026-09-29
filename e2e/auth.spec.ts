import { test, expect } from '@playwright/test';
import { logIn, registerNewCook } from './helpers';

test.describe('Accounts', () => {
  test('a new cook registers with a labelled form and is signed straight in', async ({ page }) => {
    const { name } = await registerNewCook(page, 'newcook');
    await expect(page.getByRole('button', { name: `Account menu for ${name}` })).toBeVisible();
  });

  test('a seeded cook can log in and is sent back where they started', async ({ page }) => {
    await logIn(page, 'sam@example.com', undefined, '/recipes/nans-lamb-shanks');
    await expect(page).toHaveURL(/\/recipes\/nans-lamb-shanks/);
    await expect(page.getByRole('button', { name: 'Account menu for Sam' })).toBeVisible();
  });

  test('a wrong password shows an error people can act on', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('sam@example.com');
    await page.getByLabel('Password').fill('not-the-password');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
  });

  test('protected pages send visitors to log in, and /admin is a 404 for everyone but admins', async ({ page }) => {
    await page.goto('/recipes/create');
    await expect(page).toHaveURL(/login\?callbackUrl=%2Frecipes%2Fcreate/);

    const anonymous = await page.goto('/admin');
    expect(anonymous?.status()).toBe(404);
    await expect(page.getByText('Sponsors')).toHaveCount(0);

    await logIn(page, 'sam@example.com');
    const cook = await page.goto('/admin');
    expect(cook?.status()).toBe(404);
    await expect(page.getByText('Sponsors')).toHaveCount(0);
  });

  test('the admin can open /admin', async ({ page }) => {
    await logIn(page, 'admin@example.com');
    const res = await page.goto('/admin');
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: 'Admin Dashboard' })).toBeVisible();
  });
});
