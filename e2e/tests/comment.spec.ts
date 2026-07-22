import { test, expect } from '@playwright/test';

test.describe('Comment resource', () => {
    // --- List ---

    test('list renders table with author and createdAt columns', async ({ page }) => {
        await page.goto('/admin/comment');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await expect(page.locator('table thead').getByText(/author/i).first()).toBeVisible();
        await expect(page.locator('table thead').getByText(/created/i).first()).toBeVisible();
    });

    test('content column is not visible on list', async ({ page }) => {
        await page.goto('/admin/comment');
        await expect(page.locator('table thead').getByText(/content/i)).toHaveCount(0);
    });

    // --- No New / Edit / Delete ---

    test('list page has no New button', async ({ page }) => {
        await page.goto('/admin/comment');
        await expect(page.locator('a[href*="/admin/comment/new"]')).toHaveCount(0);
    });

    test('list page has no Edit button', async ({ page }) => {
        await page.goto('/admin/comment');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await expect(
            page.locator('table tbody tr').first().getByRole('link', { name: /^edit$/i }),
        ).toHaveCount(0);
    });

    test('list page has no Delete button', async ({ page }) => {
        await page.goto('/admin/comment');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await expect(
            page.locator('table tbody tr').first().getByRole('button', { name: /delete/i }),
        ).toHaveCount(0);
    });

    // --- Sorting ---

    test('createdAt column is sortable', async ({ page }) => {
        await page.goto('/admin/comment');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const sortLink = page.locator('table thead').getByRole('link').filter({ hasText: /created/i }).first();
        await expect(sortLink).toBeVisible();
    });

    test('default sort is createdAt DESC (most recent first)', async ({ page }) => {
        await page.goto('/admin/comment');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        const cells = page.locator('table tbody tr td').filter({ hasText: /\d{2} \w{3} \d{4} \d{2}:\d{2}/ });
        const count = await cells.count();
        if (count >= 2) {
            const first = await cells.nth(0).textContent();
            const last = await cells.nth(count - 1).textContent();
            // Most recent first: first date >= last date when parsed
            const parseDate = (s: string) => new Date(s?.trim() ?? '');
            expect(parseDate(first ?? '').getTime()).toBeGreaterThanOrEqual(parseDate(last ?? '').getTime());
        }
    });

    // --- Show ---

    test('show page displays author, content and createdAt', async ({ page }) => {
        await page.goto('/admin/comment');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        await page.locator('table tbody tr').first().getByRole('link', { name: /view|show/i }).first().click();
        await page.waitForURL(/\/admin\/comment\//);

        await expect(page.locator('main').getByText(/author/i).first()).toBeVisible();
        await expect(page.locator('main').getByText(/content/i).first()).toBeVisible();
        await expect(page.locator('main').getByText(/created/i).first()).toBeVisible();
    });

    test('show page has no Edit action', async ({ page }) => {
        await page.goto('/admin/comment');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        await page.locator('table tbody tr').first().getByRole('link', { name: /view|show/i }).first().click();
        await page.waitForURL(/\/admin\/comment\//);

        await expect(
            page.getByRole('link', { name: /^edit$/i }).or(page.getByRole('button', { name: /^edit$/i })),
        ).toHaveCount(0);
    });

    test('show page has no Delete action', async ({ page }) => {
        await page.goto('/admin/comment');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        await page.locator('table tbody tr').first().getByRole('link', { name: /view|show/i }).first().click();
        await page.waitForURL(/\/admin\/comment\//);

        await expect(page.getByRole('button', { name: /delete/i })).toHaveCount(0);
    });

    // --- Row link ---

    test('clicking a plain data cell navigates to Show page', async ({ page }) => {
        await page.goto('/admin/comment');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
        expect(showUrl).toBeTruthy();

        const cell = firstRow.locator('td:not(:has(a, button, input, select, textarea, label))').first();
        await cell.click();
        await page.waitForURL(showUrl!);
        expect(page.url()).toContain(showUrl!);
    });
});
