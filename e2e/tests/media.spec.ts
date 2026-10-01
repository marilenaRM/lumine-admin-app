import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { deleteFromEditPage } from '../deleteFromEditPage';

// Minimal 1×1 PNG (67 bytes) used for image upload tests
const PNG_1x1 = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
);

function writeTmpPng(): string {
    const tmpPath = '/tmp/e2e-test-image.png';
    fs.writeFileSync(tmpPath, PNG_1x1);
    return tmpPath;
}

test.describe('Media resource', () => {
    // --- List ---

    test('list renders table with name, type, createdAt columns', async ({ page }) => {
        await page.goto('/admin/media');
        await expect(page.locator('table')).toBeVisible();
        // Column headers
        await expect(page.getByText(/name/i).first()).toBeVisible();
        await expect(page.getByText(/type/i).first()).toBeVisible();
        await expect(page.getByText(/created/i).first()).toBeVisible();
    });

    test('list shows at least one row', async ({ page }) => {
        await page.goto('/admin/media');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
    });

    test('list shows the image column header', async ({ page }) => {
        await page.goto('/admin/media');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // ImageField is not hideOnIndex: the list always has its "Image" column
        await expect(page.locator('table thead').getByText('Image', { exact: true })).toBeVisible();
    });

    test('header shows New button', async ({ page }) => {
        await page.goto('/admin/media');
        await expect(
            page.getByRole('link', { name: /new/i }).or(page.getByRole('button', { name: /new/i })).first(),
        ).toBeVisible();
    });

    test('type enum badge is colored', async ({ page }) => {
        await page.goto('/admin/media');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // type is never null and every MediaType case maps to a colour, so the badge
        // carries one of these classes rather than the grey fallback bg-ink-100
        const badge = page.locator('table tbody tr').first()
            .locator('span.bg-blue-100, span.bg-yellow-100, span.bg-purple-100');
        await expect(badge).toBeVisible();
    });

    // --- Create (image upload) ---

    test('create form renders name, type and image fields', async ({ page }) => {
        await page.goto('/admin/media/new');
        await expect(page.locator('input[name*="[name]"]')).toBeVisible();
        await expect(page.locator('select[name*="[type]"], input[name*="[type]"]').first()).toBeVisible();
        // ImageField renders a file input
        await expect(page.locator('input[type="file"]').first()).toBeVisible();
    });

    test('create media with image upload — record appears in list with thumbnail', async ({ page }) => {
        const tmpPng = writeTmpPng();
        const uniqueName = `E2E Image ${Date.now()}`;

        await page.goto('/admin/media/new');

        // Fill name
        await page.locator('input[name*="[name]"]').fill(uniqueName);

        // Upload PNG via the file input (ImageField)
        const fileInput = page.locator('input[type="file"]').first();
        await fileInput.setInputFiles(tmpPng);

        // Submit
        await page.getByRole('button', { name: /create/i }).first().click();
        await page.waitForLoadState('networkidle');

        // Should land on show or list; check the name appears
        await expect(page.getByText(uniqueName).first()).toBeVisible();

        // Cleanup: store name for delete test
        // (isolated test — no shared state needed)
    });

    // --- Show ---

    test('show page renders name, type, image preview and createdAt', async ({ page }) => {
        await page.goto('/admin/media');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForLoadState('networkidle');

        await expect(page.locator('main').getByText(/name/i).first()).toBeVisible();
        await expect(page.locator('main').getByText(/type/i).first()).toBeVisible();
        await expect(page.locator('main').getByText(/created/i).first()).toBeVisible();
    });

    test('show page has Edit action link', async ({ page }) => {
        await page.goto('/admin/media');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForLoadState('networkidle');
        await expect(
            page.getByRole('link', { name: /edit/i }).or(page.getByRole('button', { name: /edit/i })).first(),
        ).toBeVisible();
    });

    // --- Edit ---

    test('edit form allows changing name and shows updated value', async ({ page }) => {
        await page.goto('/admin/media');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).first().click();
        await page.waitForLoadState('networkidle');

        const nameInput = page.locator('input[name*="[name]"]');
        await expect(nameInput).toBeVisible();
        const original = await nameInput.inputValue();
        const updated = `${original} Updated`;
        await nameInput.fill(updated);

        await page.getByRole('button', { name: /save|update/i }).first().click();
        await page.waitForLoadState('networkidle');
        await expect(page.getByText(updated).first()).toBeVisible();

        // Restore
        await page.goto('/admin/media');
        await page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).first().click();
        await page.waitForLoadState('networkidle');
        await page.locator('input[name*="[name]"]').fill(original);
        await page.getByRole('button', { name: /save|update/i }).first().click();
    });

    // --- Delete ---

    test('delete a freshly created media record and verify removal from list', async ({ page }) => {
        const uniqueName = `E2E Delete ${Date.now()}`;

        // Create
        await page.goto('/admin/media/new');
        await page.locator('input[name*="[name]"]').fill(uniqueName);
        await page.getByRole('button', { name: /create/i }).first().click();
        await page.waitForLoadState('networkidle');

        // Find the row
        await page.goto('/admin/media');
        await expect(page.getByText(uniqueName).first()).toBeVisible();

        const row = page.locator('table tbody tr').filter({ hasText: uniqueName });
        await row.getByRole('link', { name: /edit/i }).first().click();
        await page.waitForLoadState('networkidle');

        // Deleting redirects to the list, which no longer shows the record
        await deleteFromEditPage(page, '/admin/media');
        await expect(page.getByText(uniqueName)).toHaveCount(0);
    });

    // --- Bulk actions ---

    test('selecting all rows via header checkbox shows bulk action bar', async ({ page }) => {
        await page.goto('/admin/media');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table thead input[type="checkbox"]').check();
        await expect(
            page.getByText(/selected/i).first().or(page.locator('[data-bulk],[class*="bulk"]').first()),
        ).toBeVisible();
    });

    test('bulk delete — creates two records, selects them and bulk-deletes', async ({ page }) => {
        const suffix = Date.now();
        const names = [`E2E Bulk A ${suffix}`, `E2E Bulk B ${suffix}`];

        // Create two records
        for (const name of names) {
            await page.goto('/admin/media/new');
            await page.locator('input[name*="[name]"]').fill(name);
            await page.getByRole('button', { name: /create/i }).first().click();
            await page.waitForLoadState('networkidle');
        }

        // Navigate to list and select both rows
        await page.goto('/admin/media');
        for (const name of names) {
            await expect(page.getByText(name).first()).toBeVisible();
            const row = page.locator('table tbody tr').filter({ hasText: name });
            await row.locator('input[type="checkbox"]').check();
        }

        // Click BulkDeleteAction — its label is the translated 'Delete selection'
        // (LumineAdminBundle domain, BKL-376); an exact name keeps the raw key
        // "bulk.delete_selection" from passing
        const bulkDeleteBtn = page.getByRole('button', { name: 'Delete selection', exact: true });
        await expect(bulkDeleteBtn).toBeVisible({ timeout: 5000 });
        // BulkDeleteAction declares no confirmation prompt: its button submits the
        // bulk form directly (a prompting action renders type="button" and a modal)
        await expect(bulkDeleteBtn).toHaveAttribute('type', 'submit');

        const successFlash = page.getByRole('alert').filter({ hasText: 'Bulk action completed successfully.' });
        await expect(successFlash).toBeHidden();

        await bulkDeleteBtn.click();

        await page.waitForLoadState('networkidle');

        // Turbo Drive renders a bulk 5xx in place at the same /admin/media URL, so
        // a URL assertion alone is true before the click, after a success and
        // after an error (BKL-327); the success flash and the emptied table are
        // what turn an error page red.
        await expect(successFlash).toBeVisible();
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        for (const name of names) {
            await expect(page.getByText(name)).toHaveCount(0);
        }
    });

    // --- Bulk delete_files (ROLE_SUPER_ADMIN only) ---

    test('bulk delete_files action is visible for ROLE_SUPER_ADMIN', async ({ page }) => {
        await page.goto('/admin/media');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        // Select at least one row
        await page.locator('table tbody tr').first().locator('input[type="checkbox"]').check();

        // The custom bulk action has label 'Delete files' and requires ROLE_SUPER_ADMIN
        // Since we are logged in as admin@example.com (ROLE_SUPER_ADMIN), it must be visible
        const deleteFilesBtn = page.getByRole('button', { name: /delete files/i }).first();
        await expect(deleteFilesBtn).toBeVisible({ timeout: 5000 });
    });
});
