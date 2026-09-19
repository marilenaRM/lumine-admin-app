import { test, expect } from '@playwright/test';

test.describe('Note resource', () => {
    // --- List ---

    test('list renders with title column', async ({ page }) => {
        await page.goto('/admin/note');
        await expect(page.locator('table thead').getByText(/title/i).first()).toBeVisible();
    });

    test('"Show deleted" checkbox is visible (soft-delete duck-typing)', async ({ page }) => {
        await page.goto('/admin/note');
        // Soft-delete is detected by duck-typing: Note.deletedAt exists → checkbox appears
        await expect(page.locator('[data-lumine-show-deleted]')).toBeVisible();
    });

    test('list shows at least one note row from fixtures', async ({ page }) => {
        await page.goto('/admin/note');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
    });

    // --- Create ---

    test('create form renders title and content fields', async ({ page }) => {
        await page.goto('/admin/note/new');
        await expect(page.locator('input[name*="[title]"]')).toBeVisible();
        // content is hideOnIndex but visible on the create form
        await expect(page.locator('textarea[name*="[content]"], input[name*="[content]"]').first()).toBeVisible();
    });

    test('create note appears in the list', async ({ page }) => {
        const title = `E2E Note ${Date.now()}`;
        await page.goto('/admin/note/new');
        await page.locator('input[name*="[title]"]').fill(title);
        await page.locator('textarea[name*="[content]"], input[name*="[content]"]').first().fill('E2E content');
        await page.getByRole('button', { name: 'Create', exact: true }).click();
        await expect(page.locator('main').getByText(title).first()).toBeVisible({ timeout: 8000 });
    });

    // --- Show ---

    test('show page renders title and content entries', async ({ page }) => {
        await page.goto('/admin/note');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/note\//);
        await expect(page.locator('main').getByText(/title/i).first()).toBeVisible();
        await expect(page.locator('main').getByText(/content/i).first()).toBeVisible();
    });

    test('show page has an Edit action link', async ({ page }) => {
        await page.goto('/admin/note');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/note\//);
        await expect(page.getByRole('link', { name: /edit/i }).or(page.getByRole('button', { name: /edit/i })).first()).toBeVisible();
    });

    // --- Edit ---

    test('edit note updates title reflected after save', async ({ page }) => {
        await page.goto('/admin/note');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        const editLink = page.locator('table tbody tr').first().getByRole('link', { name: /^edit$/i });
        await editLink.first().click();
        await page.waitForURL(/\/admin\/note\/[^/]+\/edit/);
        // Type only once lumine-dirty-form has snapshotted the form: it is lazily
        // fetched, and an edit landing first would be baked into its baseline,
        // leaving the form pristine and Save disabled.
        await expect(
            page.locator('form[data-lumine-dirty-form-ready][data-lumine-form-guard-ready]'),
        ).toBeAttached();

        const titleInput = page.locator('input[name*="[title]"]');
        await expect(titleInput).toBeVisible({ timeout: 5000 });
        const updatedTitle = `E2E Edited ${Date.now()}`;
        await titleInput.fill(updatedTitle);

        await page.getByRole('button', { name: /^save$/i }).click();
        await expect(page.locator('main').getByText(updatedTitle).first()).toBeVisible({ timeout: 8000 });
    });

    // --- Soft delete ---

    test('delete note moves it to "Show deleted" view and removes it from main list', async ({ page }) => {
        const title = `E2E SoftDel ${Date.now()}`;

        // Create
        await page.goto('/admin/note/new');
        await page.locator('input[name*="[title]"]').fill(title);
        await page.getByRole('button', { name: 'Create', exact: true }).click();
        await expect(page.locator('main').getByText(title).first()).toBeVisible({ timeout: 8000 });

        // Go to list and find the row
        await page.goto('/admin/note');
        const noteRow = page.locator('table tbody tr').filter({ hasText: title }).first();
        await expect(noteRow).toBeVisible({ timeout: 8000 });

        // Click Delete and confirm
        await noteRow.getByRole('button', { name: /delete/i }).click();
        const dialog = page.getByRole('dialog', { name: /confirm deletion/i });
        await expect(dialog).toBeVisible({ timeout: 5000 });
        await dialog.getByRole('button', { name: /delete/i }).click();

        // Note must no longer appear in the main list (showDeleted unchecked)
        await expect(page.locator('table tbody tr').filter({ hasText: title })).toHaveCount(0, { timeout: 8000 });

        // Note must appear when "Show deleted" is checked
        await page.locator('[data-lumine-show-deleted] input[type="checkbox"]').check();
        await expect(page.locator('table tbody tr').filter({ hasText: title }).first()).toBeVisible({ timeout: 8000 });
    });

    // --- Restore ---

    test('restore note from "Show deleted" view brings it back to main list', async ({ page }) => {
        const title = `E2E Restore ${Date.now()}`;

        // Create
        await page.goto('/admin/note/new');
        await page.locator('input[name*="[title]"]').fill(title);
        await page.getByRole('button', { name: 'Create', exact: true }).click();
        await expect(page.locator('main').getByText(title).first()).toBeVisible({ timeout: 8000 });

        // Soft-delete
        await page.goto('/admin/note');
        const noteRow = page.locator('table tbody tr').filter({ hasText: title }).first();
        await expect(noteRow).toBeVisible({ timeout: 8000 });
        await noteRow.getByRole('button', { name: /delete/i }).click();
        const dialog = page.getByRole('dialog', { name: /confirm deletion/i });
        await expect(dialog).toBeVisible({ timeout: 5000 });
        await dialog.getByRole('button', { name: /delete/i }).click();
        await expect(page.locator('table tbody tr').filter({ hasText: title })).toHaveCount(0, { timeout: 8000 });

        // Enable "Show deleted" and restore
        await page.locator('[data-lumine-show-deleted] input[type="checkbox"]').check();
        const trashedRow = page.locator('table tbody tr').filter({ hasText: title }).first();
        await expect(trashedRow).toBeVisible({ timeout: 8000 });
        await trashedRow.getByRole('button', { name: /restore/i }).click();

        // Restore is a LiveAction: the row still carries the Restore button
        // until the response morphs the DOM, whether or not the restore
        // actually happened. "Show deleted" is inclusive of active rows too, so
        // wait for the row to lose that button before leaving the view.
        await expect(trashedRow.getByRole('button', { name: /restore/i })).toHaveCount(0, { timeout: 8000 });

        // After restore: uncheck "Show deleted" and note must be in main list
        await page.locator('[data-lumine-show-deleted] input[type="checkbox"]').uncheck();
        await expect(page.locator('table tbody tr').filter({ hasText: title }).first()).toBeVisible({ timeout: 8000 });
    });
});
