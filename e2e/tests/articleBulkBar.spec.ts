import { test, expect } from '@playwright/test';

// Article has both BulkDeleteAction and BulkForceDeleteAction (BKL-355): force-delete is
// only exposed once "Show deleted" is on. The bar itself is re-rendered by a LiveComponent
// morph keyed on the wrapper id ("lumine-bulk-bar-article-active" / "...-deleted"), while the
// Stimulus controller instance (and its in-memory selection) survives the morph because it
// lives on the ancestor #lumine-tab-panel, whose id never changes.
test.describe('Article bulk actions bar', () => {
    test('bar refreshes to expose "Force delete selection" when "Show deleted" toggles with a selection active', async ({ page }) => {
        await page.goto('/admin/article');

        const liveRow = page.locator('table tbody tr').filter({ hasText: 'Promo : -20% sur les périphériques' });
        await expect(liveRow).toBeVisible();
        const liveRowCheckbox = liveRow.locator('input[type="checkbox"]');

        const bar = page.locator('[data-lumine-bulk-target="bar"]');
        const count = bar.locator('[data-lumine-bulk-target="count"]');
        // Scoped by the bulk action's form id (bulk-form-<resourceSlug>-<actionName>) rather
        // than by button label: the label is untranslated raw-key text in this app
        // ("bulk.delete_selection"), which is unrelated to what this spec proves.
        const deleteButton = bar.locator('#bulk-form-article-bulk_delete button');
        const forceDeleteButton = bar.locator('#bulk-form-article-bulk_force_delete button');

        // Before any selection: the bar is hidden and force-delete isn't rendered at all
        // ("Show deleted" is off, so ResourceListComponent filters BulkForceDeleteAction out).
        await expect(bar).toBeHidden();
        await expect(forceDeleteButton).toHaveCount(0);

        // Select the live row.
        await liveRowCheckbox.check();

        // The bar appears with the selection, but force-delete is still absent: "Show
        // deleted" hasn't been toggled yet.
        await expect(bar).toBeVisible();
        await expect(count).toHaveText('1');
        await expect(deleteButton).toBeVisible();
        await expect(forceDeleteButton).toHaveCount(0);

        // Toggle "Show deleted" with the selection still active.
        await page.locator('[data-lumine-show-deleted] input[type="checkbox"]').check();

        // The bar refreshed (BKL-355) and now exposes the action that was unavailable
        // before; this wait is what actually confirms the re-render has landed, so the
        // checks below run against the post-morph DOM rather than the pre-toggle one.
        await expect(forceDeleteButton).toBeVisible();

        // The selected article is live, so it stays in the list (showDeleted only adds
        // trashed rows, it doesn't replace the set) and its checkbox is never disconnected:
        // the selection survives the bar's morph.
        await expect(liveRowCheckbox).toBeChecked();
        await expect(bar).toBeVisible();
        await expect(count).toHaveText('1');
        await expect(deleteButton).toBeVisible();
    });
});
