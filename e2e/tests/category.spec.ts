import { test, expect } from '@playwright/test';

test.describe('Category resource', () => {
    // --- List ---

    test('list renders table with name column', async ({ page }) => {
        await page.goto('/admin/category');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await expect(page.locator('table thead').getByText(/name/i).first()).toBeVisible();
        // OneToManyField (products) is only shown on the Show page, not on the list
    });

    test('list has no filter panel', async ({ page }) => {
        await page.goto('/admin/category');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // CategoryResource declares no filters
        await expect(page.locator('[data-lumine-filter-bar]')).toHaveCount(0);
    });

    test('inline actions Show, Edit, Delete are present on each row', async ({ page }) => {
        await page.goto('/admin/category');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const firstRow = page.locator('table tbody tr').first();
        await expect(firstRow.getByRole('link', { name: /view/i }).first()).toBeVisible();
        await expect(firstRow.getByRole('link', { name: /edit/i }).first()).toBeVisible();
        await expect(firstRow.getByRole('button', { name: /delete/i }).first()).toBeVisible();
    });

    // --- Create ---

    test('create category with name → visible in list', async ({ page }) => {
        const name = `E2E Cat ${Date.now()}`;

        await page.goto('/admin/category/new');
        await page.locator('input[name*="[name]"]').fill(name);
        await page.getByRole('button', { name: 'Create', exact: true }).click();

        await expect(page.locator('main').getByText(name).first()).toBeVisible({ timeout: 8000 });
    });

    test('create form shows validation error when name is empty', async ({ page }) => {
        await page.goto('/admin/category/new');
        await page.getByRole('button', { name: 'Create', exact: true }).click();
        // Lumine renders validation errors inside <ul data-form-error>
        await expect(page.locator('[data-form-error]').first()).toBeVisible();
    });

    // --- Show ---

    test('show page displays name and products infolist', async ({ page }) => {
        await page.goto('/admin/category');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/category\//);

        await expect(page.locator('main').getByText(/name/i).first()).toBeVisible();
        await expect(page.locator('main').getByText(/products/i).first()).toBeVisible();
    });

    test('show page renders products OneToMany infolist entry', async ({ page }) => {
        await page.goto('/admin/category');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        // Navigate to the fixture category that carries products (Informatique):
        // AppFixtures gives it five products. The list is sorted id DESC, 15 per page,
        // and every run on the same fixture load adds categories, so narrow it first;
        // the single remaining row is the search's arrival signal.
        await page.locator('main input[data-model$="|q"]').fill('Informatique');
        await expect(page.locator('table tbody tr')).toHaveCount(1);
        const informatique = page.locator('table tbody tr').filter({ hasText: /informatique/i });
        await expect(informatique).toBeVisible();
        await informatique.getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/category\//);

        // OneToManyField renders as <dt>Products</dt> in the infolist
        await expect(page.locator('dt').filter({ hasText: /products/i }).first()).toBeVisible();

        // The category has products, so a nested table with name and price columns is displayed
        const productTable = page.locator('dd table').first();
        await expect(productTable).toBeVisible();
        await expect(productTable.locator('th').filter({ hasText: /name/i }).first()).toBeVisible();
        await expect(productTable.locator('th').filter({ hasText: /price/i }).first()).toBeVisible();
    });

    test('show page has Edit action link', async ({ page }) => {
        await page.goto('/admin/category');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/category\//);

        await expect(
            page.getByRole('link', { name: /edit/i }).or(page.getByRole('button', { name: /edit/i })).first(),
        ).toBeVisible();
    });

    // --- Edit ---

    test('edit category name is reflected in list', async ({ page }) => {
        await page.goto('/admin/category');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        const editLink = page.locator('table tbody tr').first().getByRole('link', { name: /^edit$/i });
        await editLink.first().click();
        await page.waitForURL(/\/admin\/category\/[^/]+\/edit/);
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

    test('delete category removes it from the list', async ({ page }) => {
        const name = `E2E Del ${Date.now()}`;

        await page.goto('/admin/category/new');
        await page.locator('input[name*="[name]"]').fill(name);
        // The Create click and the navigation away from /new race (BKL-327): a
        // goto fired before the request settles can land on the list before the
        // record exists there.
        await Promise.all([
            page.waitForURL((url) => !url.pathname.endsWith('/new')),
            page.getByRole('button', { name: 'Create', exact: true }).click(),
        ]);

        await page.goto('/admin/category');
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
        await page.goto('/admin/category');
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
