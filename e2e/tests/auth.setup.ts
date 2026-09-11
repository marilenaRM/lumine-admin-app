import { test as setup, expect } from '@playwright/test';
import { authStateFile } from '../paths';

setup('authenticate', async ({ page }) => {
    await page.goto('/login');
    await page.locator('input[name="_email"]').fill('admin@example.com');
    await page.locator('input[name="_password"]').fill('admin');
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/admin/);
    await page.context().storageState({ path: authStateFile });
});
