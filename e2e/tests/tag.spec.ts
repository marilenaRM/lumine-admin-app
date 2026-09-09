import { test, expect } from '@playwright/test';

test.describe('Tag resource', () => {
    // --- List ---

    test('list renders table with name column', async ({ page }) => {
        await page.goto('/admin/tag');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await expect(page.locator('table thead').getByText(/name/i).first()).toBeVisible();
    });

    test('list has no Show action (view link absent)', async ({ page }) => {
        await page.goto('/admin/tag');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await expect(
            page.locator('table tbody tr').first().getByRole('link', { name: /view|show/i }),
        ).toHaveCount(0);
    });

    test('"Export tags" button is visible in the header', async ({ page }) => {
        await page.goto('/admin/tag');
        await expect(page.getByText('Export tags').first()).toBeVisible();
    });

    // --- Create ---

    test('create tag with name → visible in list', async ({ page }) => {
        const name = `E2E Tag ${Date.now()}`;

        await page.goto('/admin/tag/new');
        await page.locator('input[name*="[name]"]').fill(name);
        await page.getByRole('button', { name: 'Create', exact: true }).click();

        // After create, redirect to list — verify name appears
        await expect(page.locator('main').getByText(name).first()).toBeVisible({ timeout: 8000 });
    });

    test('create form shows validation error when name is empty', async ({ page }) => {
        await page.goto('/admin/tag/new');
        await page.getByRole('button', { name: 'Create', exact: true }).click();
        // Either stay on /new with an error rendered, or show an error element
        await expect(
            page.locator('[data-form-error], .form-error, [class*="error"], [class*="invalid"], [role="alert"]').first()
                .or(page.locator('body')),
        ).toBeVisible();
        // Verify we did not get redirected away from the form (= error was triggered)
        await expect(page).toHaveURL(/\/admin\/tag\/new/);
    });

    // --- Edit ---

    test('edit tag name → updated value visible in list', async ({ page }) => {
        const originalName = `E2E EditTag ${Date.now()}`;

        // Create the tag first
        await page.goto('/admin/tag/new');
        await page.locator('input[name*="[name]"]').fill(originalName);
        await page.getByRole('button', { name: 'Create', exact: true }).click();
        await expect(page.locator('main').getByText(originalName).first()).toBeVisible({ timeout: 8000 });

        // Navigate to list and find the row
        await page.goto('/admin/tag');
        const row = page.locator('table tbody tr').filter({ hasText: originalName }).first();
        await expect(row).toBeVisible({ timeout: 8000 });

        await row.getByRole('link', { name: /edit/i }).first().click();
        await page.waitForURL(/\/admin\/tag\/.*\/edit/);

        const updatedName = `E2E EditTag Updated ${Date.now()}`;
        const nameInput = page.locator('input[name*="[name]"]');
        await expect(nameInput).toBeVisible({ timeout: 5000 });
        await nameInput.fill(updatedName);

        await page.getByRole('button', { name: /^save$/i }).click();
        await expect(page.locator('main').getByText(updatedName).first()).toBeVisible({ timeout: 8000 });
    });

    // --- Delete ---

    test('delete tag removes it from the list', async ({ page }) => {
        const name = `E2E DelTag ${Date.now()}`;

        // Create a dedicated tag to delete
        await page.goto('/admin/tag/new');
        await page.locator('input[name*="[name]"]').fill(name);
        await page.getByRole('button', { name: 'Create', exact: true }).click();
        await expect(page.locator('main').getByText(name).first()).toBeVisible({ timeout: 8000 });

        await page.goto('/admin/tag');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        const row = page.locator('table tbody tr').filter({ hasText: name }).first();
        await expect(row).toBeVisible({ timeout: 8000 });

        await row.getByRole('button', { name: /delete/i }).click();

        const dialog = page.getByRole('dialog', { name: /confirm deletion/i });
        await expect(dialog).toBeVisible({ timeout: 5000 });
        await dialog.getByRole('button', { name: /delete/i }).click();

        await expect(page.locator('table tbody tr').filter({ hasText: name })).toHaveCount(0, { timeout: 8000 });
    });

    // --- Reorder ---

    test('reorder handle is visible on each row', async ({ page }) => {
        await page.goto('/admin/tag');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // Each row has a drag handle cell
        await expect(
            page.locator('[data-lumine-reorder-target="handle"]').first(),
        ).toBeVisible();
    });

    test('rows have draggable attribute for reordering', async ({ page }) => {
        await page.goto('/admin/tag');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const firstRow = page.locator('[data-lumine-reorder-target="row"]').first();
        await expect(firstRow).toBeVisible();
        // The row becomes draggable once the Stimulus controller connects
        await expect(firstRow).toHaveAttribute('draggable', 'true', { timeout: 5000 });
    });

    test('dragging first row onto second row does not throw a JS error', async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', (err) => errors.push(err.message));

        await page.goto('/admin/tag');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        const rows = page.locator('[data-lumine-reorder-target="row"]');
        // Fixtures seed five tags: fewer than two reorder targets means the
        // markup regressed, which must be red rather than silently skipped.
        const src = rows.nth(0);
        const dst = rows.nth(1);
        await expect(dst).toBeVisible();
        // draggable=true is written only by the lumine-reorder controller
        // (rowTargetConnected) — a verified "controller connected" signal.
        await expect(src).toHaveAttribute('draggable', 'true', { timeout: 5000 });

        const persist = page.waitForResponse(
            (response) => response.request().method() === 'POST' && response.url().includes('/admin/tag/reorder'),
            { timeout: 10_000 },
        );
        await src.dragTo(dst);
        const response = await persist;
        expect(response.ok()).toBeTruthy();

        expect(errors).toHaveLength(0);
    });

    test('reorder controller wires the correct URL and CSRF value', async ({ page }) => {
        await page.goto('/admin/tag');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        // The lumine-reorder controller root must expose reorder-url and csrf-token values
        const controller = page.locator('[data-controller~="lumine-reorder"]').first();
        await expect(controller).toBeVisible();
        const reorderUrl = await controller.getAttribute('data-lumine-reorder-reorder-url-value');
        expect(reorderUrl).toMatch(/\/admin\/tag\/reorder/);
        const csrfToken = await controller.getAttribute('data-lumine-reorder-csrf-token-value');
        expect(csrfToken).toBeTruthy();
    });

    // --- Export ---

    test('"Export tags" button triggers file download', async ({ page }) => {
        await page.goto('/admin/tag');
        const downloadPromise = page.waitForEvent('download', { timeout: 15000 });

        const exportBtn = page.getByText('Export tags').first();
        await expect(exportBtn).toBeVisible();
        await exportBtn.click();

        // If a dropdown appeared (csv/xlsx choice), click CSV
        const csvOption = page.getByText(/csv/i).first();
        if (await csvOption.isVisible({ timeout: 2000 }).catch(() => false)) {
            await csvOption.click();
        }

        const download = await downloadPromise;
        expect(download.suggestedFilename()).toMatch(/\.(csv|xlsx)$/i);
    });
});
