import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test('should allow a user to register and login', async ({ page }) => {
    // Debugging
    page.on('console', msg => console.log(`BROWSER LOG: ${msg.text()}`));
    
    const uniqueId = Date.now().toString();
    const email = `user${uniqueId}@example.com`;
    const name = `Test User ${uniqueId}`;
    
    await page.goto('/register');
    
    await page.fill('input[placeholder="Gordon Ramsay"]', name);
    await page.fill('input[placeholder="chef@kitchen.com"]', email);
    await page.fill('input[type="password"]', 'password123');
    
    await page.click('button[type="submit"]');
    
    // Increased timeout for cold start
    await expect(page).toHaveURL(/login/, { timeout: 30000 });
    
    // Login
    await page.fill('input[placeholder="chef@kitchen.com"]', email);
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/recipes/, { timeout: 30000 });
    await expect(page.locator('.lucide-user, .lucide-log-out, button:has-text("Sign Out")').first()).toBeVisible();
  });
});
