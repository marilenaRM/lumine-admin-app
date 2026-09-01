import { test, expect } from '@playwright/test';

test.describe('Row link — lumine-row-link controller', () => {
    // --- Navigation via row click ---

    test('clicking a data cell on /admin/product navigates to Show page', async ({ page }) => {
        await page.goto('/admin/product');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
        expect(showUrl).toBeTruthy();

        // Click on a plain data cell (not the checkbox cell or the action cell)
        const cell = firstRow.locator('td:not(:has(a, button, input, select, textarea, label))').first();
        await cell.click();
        await page.waitForURL(showUrl!);
        expect(page.url()).toContain(showUrl!);
    });

    test('clicking a data cell on /admin/article navigates to Show page', async ({ page }) => {
        await page.goto('/admin/article');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
        expect(showUrl).toBeTruthy();

        const cell = firstRow.locator('td:not(:has(a, button, input, select, textarea, label))').first();
        await cell.click();
        await page.waitForURL(showUrl!);
        expect(page.url()).toContain(showUrl!);
    });

    test('clicking a data cell on /admin/order navigates to Show page', async ({ page }) => {
        await page.goto('/admin/order');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
        expect(showUrl).toBeTruthy();

        const cell = firstRow.locator('td:not(:has(a, button, input, select, textarea, label))').first();
        await cell.click();
        await page.waitForURL(showUrl!);
        expect(page.url()).toContain(showUrl!);
    });

    // --- Guard: click on an action button must not trigger navigation ---

    test('clicking an action link/button in the actions column does not navigate to Show', async ({ page }) => {
        await page.goto('/admin/product');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
        expect(showUrl).toBeTruthy();

        // The action column contains links/buttons (Edit, Show, etc.) — clicking them must NOT navigate to showUrl
        const actionLink = firstRow.locator('td').last().getByRole('link').first();
        if (await actionLink.isVisible()) {
            const href = await actionLink.getAttribute('href');
            await actionLink.click();
            // If the action link has its own href it should navigate there, not to showUrl
            // We verify we did NOT land on showUrl (unless href == showUrl which is the Show link itself)
            if (href && href !== showUrl) {
                await page.waitForURL(href);
                // Compare paths: the host is whatever stack this checkout is running on.
                expect(new URL(page.url()).pathname).not.toBe(showUrl);
            }
        }
    });

    // --- Guard: click on a checkbox must not trigger navigation ---

    test('clicking the row checkbox does not navigate to Show page', async ({ page }) => {
        await page.goto('/admin/product');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');

        const checkbox = firstRow.locator('input[type="checkbox"]').first();
        if (await checkbox.isVisible()) {
            const currentUrl = page.url();
            await checkbox.check();
            // Give time to detect accidental navigation
            await page.waitForTimeout(300);
            expect(page.url()).toBe(currentUrl);
            expect(page.url()).not.toContain(showUrl!);
        }
    });

    // --- Keyboard navigation: Tab + Enter ---

    test('pressing Enter on a focused row navigates to Show page', async ({ page }) => {
        await page.goto('/admin/product');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
        expect(showUrl).toBeTruthy();

        // Focus the row directly and press Enter
        await firstRow.focus();
        await firstRow.press('Enter');
        await page.waitForURL(showUrl!);
        expect(page.url()).toContain(showUrl!);
    });

    // --- Resource without Show: no lumine-row-link on rows ---

    test('/admin/tag rows do not have lumine-row-link controller', async ({ page }) => {
        await page.goto('/admin/tag');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // TagResource has no ShowAction — rows must not carry the row-link controller
        const rowLinkRows = page.locator('table tbody tr[data-controller~="lumine-row-link"]');
        await expect(rowLinkRows).toHaveCount(0);
    });

    // --- Structural checks ---

    test('clickable rows have tabindex=0 and role=link', async ({ page }) => {
        await page.goto('/admin/product');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        await expect(firstRow).toHaveAttribute('tabindex', '0');
        await expect(firstRow).toHaveAttribute('role', 'link');
    });

    test('clickable rows have data-action wired to navigate and handleKeydown', async ({ page }) => {
        await page.goto('/admin/product');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const action = await firstRow.getAttribute('data-action');
        expect(action).toContain('click->lumine-row-link#navigate');
        expect(action).toContain('keydown->lumine-row-link#handleKeydown');
    });
});
