import { test, expect } from '@playwright/test';

test.describe('Department resource', () => {
    // --- List ---

    test('list renders table with code and name columns', async ({ page }) => {
        await page.goto('/admin/department');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await expect(page.locator('table thead').getByText(/code/i).first()).toBeVisible();
        await expect(page.locator('table thead').getByText(/name/i).first()).toBeVisible();
    });

    test('description column is not visible on list', async ({ page }) => {
        await page.goto('/admin/department');
        await expect(page.locator('table thead').getByText(/description/i)).toHaveCount(0);
    });

    // --- TextFilter ---

    test('TextFilter on name filters results', async ({ page }) => {
        await page.goto('/admin/department');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        const nameFilter = page.locator('[data-lumine-filter-bar]')
            .locator('input[name*="[name]"], input[placeholder*="name"], input[placeholder*="Name"]')
            .first();
        await expect(nameFilter).toBeVisible();

        const liveUpdate = page.waitForResponse(
            (response) => response.url().includes('/_components/') && response.url().includes('ResourceList'),
            { timeout: 10_000 },
        );
        await nameFilter.fill('Eng');
        await page.keyboard.press('Enter');
        await liveUpdate;

        // Fixtures guarantee the Engineering department: the filtered list must
        // keep at least one row, and every remaining row must match the term.
        await expect(async () => {
            const rows = page.locator('table tbody tr');
            const count = await rows.count();
            expect(count).toBeGreaterThan(0);
            for (let i = 0; i < count; i++) {
                await expect(rows.nth(i)).toContainText(/eng/i);
            }
        }).toPass({ timeout: 8000 });
    });

    // --- Create ---

    test('create department with code, name, description → visible in list', async ({ page }) => {
        const suffix = Date.now();
        const code = 'E' + String(suffix).slice(-7); // max 8 chars, stays ≤ VARCHAR(10)
        const name = `E2E Dept ${suffix}`;
        const description = `Description for ${name}`;

        await page.goto('/admin/department/new');
        await page.locator('input[name*="[code]"]').fill(code);
        await page.locator('input[name*="[name]"]').fill(name);
        await page.locator('textarea[name*="[description]"]').fill(description);
        await page.getByRole('button', { name: 'Create', exact: true }).click();

        // After create, app redirects to show or list — verify name is present
        await expect(page.locator('main').getByText(name).first()).toBeVisible({ timeout: 8000 });
    });

    test('create form shows error when required fields are empty', async ({ page }) => {
        await page.goto('/admin/department/new');
        await page.getByRole('button', { name: 'Create', exact: true }).click();
        await expect(
            page.locator('.form-error, [class*="error"], [class*="invalid"], [role="alert"]').first(),
        ).toBeVisible();
    });

    // --- Show ---

    test('show page renders infolist with description visible', async ({ page }) => {
        await page.goto('/admin/department');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/department\//);

        // description is shown in the infolist (hideOnIndex only hides it from the table)
        await expect(page.locator('main').getByText(/description/i).first()).toBeVisible();
    });

    test('show page has Edit action link', async ({ page }) => {
        await page.goto('/admin/department');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/department\//);
        await expect(
            page.getByRole('link', { name: /edit/i }).or(page.getByRole('button', { name: /edit/i })).first(),
        ).toBeVisible();
    });

    // --- Edit ---

    test('edit department name is reflected in list', async ({ page }) => {
        await page.goto('/admin/department');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        const editLink = page.locator('table tbody tr').first().getByRole('link', { name: /^edit$/i });
        await editLink.first().click();
        await page.waitForURL(/\/admin\/department\/[^/]+\/edit/);
        // Type only once lumine-dirty-form has snapshotted the form: it is lazily
        // fetched, and an edit landing first would be baked into its baseline,
        // leaving the form pristine and Save disabled.
        await expect(
            page.locator('form[data-lumine-dirty-form-ready][data-lumine-form-guard-ready]'),
        ).toBeAttached();

        const updatedName = `E2E Edited ${Date.now()}`;
        const nameInput = page.locator('input[name*="[name]"]');
        await expect(nameInput).toBeVisible({ timeout: 5000 });
        await nameInput.fill(updatedName);

        await page.getByRole('button', { name: /^save$/i }).click();
        await expect(page.locator('main').getByText(updatedName).first()).toBeVisible({ timeout: 8000 });
    });

    // --- Delete ---

    test('delete department removes it from the list', async ({ page }) => {
        // Create a dedicated department to delete
        const suffix = Date.now();
        const code = 'D' + String(suffix).slice(-7); // max 8 chars, stays ≤ VARCHAR(10)
        const name = `E2E Del ${suffix}`;

        await page.goto('/admin/department/new');
        await page.locator('input[name*="[code]"]').fill(code);
        await page.locator('input[name*="[name]"]').fill(name);
        // Wait for the post-create redirect (show or list, depending on configuration)
        // before navigating away: a bare goto() right after click() can beat the create
        // form's own navigation to the list, landing before the row exists there.
        await Promise.all([
            page.waitForURL((url) => !url.pathname.endsWith('/new')),
            page.getByRole('button', { name: 'Create', exact: true }).click(),
        ]);

        await page.goto('/admin/department');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        const row = page.locator('table tbody tr').filter({ hasText: name }).first();
        await expect(row).toBeVisible({ timeout: 8000 });

        await row.getByRole('button', { name: /delete/i }).click();

        const dialog = page.getByRole('dialog', { name: /confirm deletion/i });
        await expect(dialog).toBeVisible({ timeout: 5000 });
        await dialog.getByRole('button', { name: /delete/i }).click();

        await expect(page.locator('table tbody tr').filter({ hasText: name })).toHaveCount(0, { timeout: 8000 });
    });

    // --- Row link ---

    test('clicking a plain data cell navigates to Show page', async ({ page }) => {
        await page.goto('/admin/department');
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
