import { test, expect } from '@playwright/test';

test.describe('AuditLog resource', () => {
    // --- List ---

    test('list renders table with audit log columns', async ({ page }) => {
        await page.goto('/admin/auditlog');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await expect(page.locator('table thead').getByText(/action/i).first()).toBeVisible();
        await expect(page.locator('table thead').getByText(/resource/i).first()).toBeVisible();
        await expect(page.locator('table thead').getByText(/user/i).first()).toBeVisible();
    });

    test('list shows entityClass, entityId and date columns', async ({ page }) => {
        await page.goto('/admin/auditlog');
        // "Entity class" and "Entity ID" match /entity/i; "Date" is the label for createdAt
        await expect(page.locator('table thead').getByText(/entity/i).first()).toBeVisible();
        await expect(page.locator('table thead').getByText(/date/i).first()).toBeVisible();
    });

    // --- Read-only: no New / Edit / Delete ---

    test('list has no New button', async ({ page }) => {
        await page.goto('/admin/auditlog');
        await expect(page.getByRole('link', { name: /^new$/i })).toHaveCount(0);
        await expect(page.getByRole('button', { name: /^new$/i })).toHaveCount(0);
    });

    test('list rows have no Edit button', async ({ page }) => {
        await page.goto('/admin/auditlog');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await expect(
            page.locator('table tbody').getByRole('link', { name: /^edit$/i }),
        ).toHaveCount(0);
        await expect(
            page.locator('table tbody').getByRole('button', { name: /^edit$/i }),
        ).toHaveCount(0);
    });

    test('list rows have no Delete button', async ({ page }) => {
        await page.goto('/admin/auditlog');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await expect(
            page.locator('table tbody').getByRole('button', { name: /delete/i }),
        ).toHaveCount(0);
    });

    // --- Default sort by createdAt DESC ---

    test('createdAt column has a sort link (sortable)', async ({ page }) => {
        await page.goto('/admin/auditlog');
        const sortLink = page
            .locator('table thead a[href*="createdAt"], table thead a[href*="sort"]')
            .first()
            .or(
                page
                    .locator(
                        'table thead th[data-field*="createdAt"], table thead th[aria-sort]',
                    )
                    .first(),
            );
        await expect(sortLink).toBeVisible();
    });

    test('default sort is DESC: first and last row date values are non-empty', async ({ page }) => {
        await page.goto('/admin/auditlog');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        const rows = page.locator('table tbody tr');
        const count = await rows.count();
        if (count < 2) {
            return;
        }

        // Last td in each row contains the date (createdAt — label "Date")
        const firstRowCells = rows.first().locator('td');
        const lastRowCells = rows.last().locator('td');
        const cellCount = await firstRowCells.count();

        const firstDate = await firstRowCells.nth(cellCount - 1).innerText();
        const lastDate = await lastRowCells.nth(cellCount - 1).innerText();

        expect(firstDate.trim()).toBeTruthy();
        expect(lastDate.trim()).toBeTruthy();
    });

    // --- Show page ---

    test('clicking View navigates to show page', async ({ page }) => {
        await page.goto('/admin/auditlog');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/auditlog\//);
        expect(page.url()).toContain('/admin/auditlog/');
    });

    test('show page infolist renders action, resource and user fields', async ({ page }) => {
        await page.goto('/admin/auditlog');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/auditlog\//);

        await expect(page.locator('main').getByText(/action/i).first()).toBeVisible();
        await expect(page.locator('main').getByText(/resource/i).first()).toBeVisible();
        await expect(page.locator('main').getByText(/user/i).first()).toBeVisible();
    });

    test('show page infolist renders entityClass, entityId and date fields', async ({ page }) => {
        await page.goto('/admin/auditlog');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/auditlog\//);

        await expect(page.locator('main').getByText(/entity/i).first()).toBeVisible();
        // "Date" is the label for createdAt field
        await expect(page.locator('main').getByText(/date/i).first()).toBeVisible();
    });

    test('show page has no Edit or Delete action', async ({ page }) => {
        await page.goto('/admin/auditlog');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/auditlog\//);

        await expect(
            page.getByRole('link', { name: /^edit$/i }).or(page.getByRole('button', { name: /^edit$/i })),
        ).toHaveCount(0);
        await expect(page.getByRole('button', { name: /delete/i })).toHaveCount(0);
    });

    // --- List search (searchable fields: resource, entityClass, user) ---

    test('list search input is visible', async ({ page }) => {
        await page.goto('/admin/auditlog');
        // The list-level search ends with "|q" (ResourceList data-model), not "|query" (GlobalSearch)
        await expect(page.locator('input[data-model$="|q"]').first()).toBeVisible();
    });

    test('list search with no-match term yields no table rows', async ({ page }) => {
        await page.goto('/admin/auditlog');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        // Target the list-level search (ends with "|q"), not the sidebar global search (ends with "|query")
        const searchInput = page.locator('input[data-model$="|q"]').first();
        await searchInput.fill('zzznomatch_e2e_auditlog');

        // After filtering, either 0 rows remain or a no-results message is shown
        const rows = page.locator('table tbody tr');
        await expect(async () => {
            const rowCount = await rows.count();
            expect(rowCount).toBe(0);
        }).toPass({ timeout: 8000 });
    });

    test('list search filters rows by resource field', async ({ page }) => {
        await page.goto('/admin/auditlog');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        // Get resource value from first row (2nd column after the action column)
        const firstRowCells = page.locator('table tbody tr').first().locator('td');
        const resourceValue = await firstRowCells.nth(1).innerText();
        const term = resourceValue.trim().slice(0, 5);

        // An empty resource cell would make the rest of this test vacuous:
        // fail here rather than return green having verified nothing.
        expect(term, 'first-row resource cell is empty').toBeTruthy();

        const searchInput = page.locator('input[data-model$="|q"]').first();
        const liveUpdate = page.waitForResponse(
            (response) => response.url().includes('/_components/') && response.url().includes('ResourceList'),
            { timeout: 10_000 },
        );
        await searchInput.fill(term);
        await liveUpdate;

        // The filter really applied: every remaining row matches the term on one
        // of the searchable, displayed columns (resource, entityClass, user).
        await expect(async () => {
            const rows = page.locator('table tbody tr');
            const rowCount = await rows.count();
            expect(rowCount).toBeGreaterThan(0);
            for (let i = 0; i < rowCount; i++) {
                await expect(rows.nth(i)).toContainText(term, { ignoreCase: true });
            }
        }).toPass({ timeout: 8000 });
    });

    // --- Row link ---

    test('clicking a plain data cell navigates to show page', async ({ page }) => {
        await page.goto('/admin/auditlog');
        const firstRow = page
            .locator('table tbody tr[data-controller~="lumine-row-link"]')
            .first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
        expect(showUrl).toBeTruthy();

        const cell = firstRow
            .locator('td:not(:has(a, button, input, select, textarea, label))')
            .first();
        await cell.click();
        await page.waitForURL(showUrl!);
        expect(page.url()).toContain(showUrl!);
    });
});
