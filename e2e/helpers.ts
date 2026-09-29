import { expect, type Page } from '@playwright/test';

/** Demo password for the fictional seed users in prisma/seed.ts. */
export const SEED_PASSWORD = 'kitchen-demo-2026';

export function uniqueEmail(prefix: string): string {
  return `${prefix}${Date.now()}${Math.floor(Math.random() * 1000)}@example.com`;
}

/** Registers a new cook through the form. Registration signs them straight in. */
export async function registerNewCook(page: Page, prefix = 'cook'): Promise<{ email: string; name: string }> {
  const email = uniqueEmail(prefix);
  const name = `${prefix} ${Date.now() % 100000}`.slice(0, 30);
  await page.goto('/register');
  await page.getByLabel('Your name').fill(name);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('a-long-test-password');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/recipes/, { timeout: 30_000 });
  return { email, name };
}

/**
 * Logs in through the form. Better Auth rate limits sign-ins per IP (a few
 * every 10 seconds), so when the suite trips it we wait and try again.
 */
export async function logIn(page: Page, email: string, password = SEED_PASSWORD, callbackUrl?: string): Promise<void> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.goto(callbackUrl ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : '/login');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Log in' }).click();
    const outcome = await Promise.race([
      page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 30_000 }).then(() => 'ok' as const),
      page
        .getByRole('alert')
        .filter({ hasText: 'Too many requests' })
        .waitFor({ timeout: 30_000 })
        .then(() => 'limited' as const),
    ]);
    if (outcome === 'ok') return;
    await page.waitForTimeout(11_000);
  }
  await expect(page).not.toHaveURL(/\/login/);
}
