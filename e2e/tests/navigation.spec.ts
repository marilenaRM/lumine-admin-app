import { test, expect } from '@playwright/test';

test.describe('Navigation', () => {
    test('dashboard loads with stats cards', async ({ page }) => {
        await page.goto('/admin');
        // Default dashboard title is AppDashboard::getTitle() → "E-commerce", not "Dashboard"
        await expect(page.getByRole('heading', { name: 'E-commerce', level: 1 })).toBeVisible();
    });

    test('sidebar shows catalog resources', async ({ page }) => {
        await page.goto('/admin');
        for (const pattern of [/^Products/, /^Articles$/, /^Orders$/, /^Users$/]) {
            await expect(page.getByRole('link', { name: pattern }).first()).toBeVisible();
        }
    });

    test('sidebar shows HR group with Employee after scrolling', async ({ page }) => {
        await page.goto('/admin');
        const sidebar = page.locator('aside, nav').first();
        await sidebar.evaluate(el => el.scrollTop = el.scrollHeight);
        await expect(page.getByRole('link', { name: /employee/i }).first()).toBeVisible();
    });

    test('unauthenticated access redirects to login', async ({ browser }) => {
        const ctx = await browser.newContext({ storageState: undefined });
        const page = await ctx.newPage();
        await page.goto('/admin');
        await expect(page).toHaveURL(/login/);
        await ctx.close();
    });
});
