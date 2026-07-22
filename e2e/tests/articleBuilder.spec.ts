import { test, expect } from '@playwright/test';

test.describe('ArticleBuilder resource', () => {
    test('list renders with title column and no New button', async ({ page }) => {
        await page.goto('/admin/article-builder');
        // Table with at least one row
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // Title column header
        await expect(page.getByRole('columnheader', { name: /title/i }).first()).toBeVisible();
        // No "New" button — only EditAction is configured
        await expect(page.getByRole('link', { name: /new/i })).toHaveCount(0);
        await expect(page.getByRole('button', { name: /new/i })).toHaveCount(0);
    });

    test('list rows have Edit action link', async ({ page }) => {
        await page.goto('/admin/article-builder');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await expect(page.locator('table tbody tr').first().getByRole('link', { name: /edit/i })).toBeVisible();
    });

    test('edit form renders title field and BuilderField', async ({ page }) => {
        await page.goto('/admin/article-builder');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).click();
        // Title field
        await expect(page.locator('input[name*="[title]"]')).toBeVisible();
        // BuilderField wrapper rendered by lumine-builder Stimulus controller
        await expect(page.locator('[data-controller="lumine-builder"]')).toBeVisible();
    });

    test('add a text block, fill body, submit → returns to list', async ({ page }) => {
        await page.goto('/admin/article-builder');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).click();

        // Since there is exactly 1 block type ("text"), the "Add" button shows the block label directly
        const addBlockBtn = page.getByRole('button', { name: /text block/i });
        await expect(addBlockBtn).toBeVisible();
        await addBlockBtn.click();

        // A new block item should appear
        const blockItem = page.locator('[data-lumine-builder-target="item"]').first();
        await expect(blockItem).toBeVisible();

        // Fill the "body" textarea inside the block
        const bodyTextarea = blockItem.locator('textarea');
        await expect(bodyTextarea).toBeVisible();
        await bodyTextarea.fill('E2E test block content');

        // Submit the form
        await page.getByRole('button', { name: /save|update|edit/i }).first().click();

        // After save, should redirect back to the list
        await expect(page).toHaveURL(/\/admin\/article-builder(?!\/.*\/edit)/);
        await expect(page.locator('table tbody tr').first()).toBeVisible();
    });

    test('remove second block → block count decreases by one after submit', async ({ page }) => {
        await page.goto('/admin/article-builder');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).click();

        const addBlockBtn = page.getByRole('button', { name: /text block/i });
        await expect(addBlockBtn).toBeVisible();

        const blockLocator = page.locator('[data-lumine-builder-target="item"]');

        // Record baseline count (may already have blocks from a previous test)
        const initialCount = await blockLocator.count();

        // Add two blocks
        await addBlockBtn.click();
        await expect(blockLocator).toHaveCount(initialCount + 1);
        await addBlockBtn.click();
        await expect(blockLocator).toHaveCount(initialCount + 2);

        // Fill the newly added blocks
        await blockLocator.nth(initialCount).locator('textarea').fill('Block A');
        await blockLocator.nth(initialCount + 1).locator('textarea').fill('Block B');

        // Remove the last added block
        const removeBtns = blockLocator.nth(initialCount + 1).getByRole('button', { name: /remove/i });
        await removeBtns.click();

        // One block removed — count back to initial + 1
        await expect(blockLocator).toHaveCount(initialCount + 1);

        // Submit
        await page.getByRole('button', { name: /save|update|edit/i }).first().click();

        // After save, should redirect to list
        await expect(page).toHaveURL(/\/admin\/article-builder(?!\/.*\/edit)/);

        // Re-open and verify persisted count
        await page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).click();
        await expect(blockLocator).toHaveCount(initialCount + 1);
    });

    test.skip('reorder blocks via move-up/move-down buttons persists order', async ({ page }) => {
        // Drag-and-drop / reorder tests are skipped — allow_reorder is not enabled
        // on ArticleBuilderResource (BuilderField has no .allowReorder() call).
        // This test is kept as a placeholder for future coverage if reordering is enabled.
    });
});
