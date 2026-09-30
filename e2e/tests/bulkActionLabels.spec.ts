import { test, expect, type Page } from '@playwright/test';
import { signIn } from '../signIn';
import { switchToFrench } from '../switchToFrench';

// BKL-381. The bundle's built-in bulk actions (BulkDeleteAction,
// BulkForceDeleteAction) carry a translation key as their label and implement
// BuiltInBulkActionInterface, so the bar and the confirmation modal translate it
// in the LumineAdminBundle domain (DEC-044). BKL-376 rendered the raw keys
// "bulk.delete_selection" / "bulk.force_delete_selection" and no spec noticed.
// This spec reads the exact rendered labels in both locales, on the bar and on the
// confirm button of the modal that a confirming bulk action opens.
//
// Article is the one resource with both built-in actions, and its force-delete is
// only rendered with "Show deleted" on: the page loads with ?showDeleted=1 (a URL
// LiveProp) instead of toggling it, which articleBulkBar.spec.ts already proves.
const EN = {
    delete: 'Delete selection',
    forceDelete: 'Force delete selection',
    modalTitle: 'Confirm action',
    cancel: 'Cancel',
};
const FR = {
    delete: 'Supprimer la sélection',
    forceDelete: 'Suppression définitive de la sélection',
    modalTitle: "Confirmer l'action",
    cancel: 'Annuler',
};

// 'Delete selection' is a substring of 'Force delete selection': every name match
// is exact, and scoped to its action's form so a label is tied to its action.
async function expectBuiltInBulkLabels(page: Page, labels: typeof EN): Promise<void> {
    await page.goto('/admin/article?showDeleted=1');

    const bar = page.locator('[data-lumine-bulk-target="bar"]');
    const count = bar.locator('[data-lumine-bulk-target="count"]');
    await expect(bar).toBeHidden();
    // Retrying proof that showDeleted=1 took effect: the force-delete form is only
    // rendered then.
    await expect(page.locator('#bulk-form-article-bulk_force_delete')).toHaveCount(1);

    const firstRow = page.locator('table tbody tr[id^="row-"]').first();
    await expect(firstRow).toBeVisible();
    await firstRow.locator('input[type="checkbox"]').check();
    await expect(bar).toBeVisible();
    await expect(count).toHaveText('1');

    await expect(
        page.locator('#bulk-form-article-bulk_delete').getByRole('button', { name: labels.delete, exact: true }),
    ).toBeVisible();
    const forceDeleteButton = page
        .locator('#bulk-form-article-bulk_force_delete')
        .getByRole('button', { name: labels.forceDelete, exact: true });
    await expect(forceDeleteButton).toBeVisible();

    // Asserted before any click: ArticleResource's BulkForceDeleteAction requires
    // confirmation, so its button opens the modal instead of submitting. Without
    // it, the click below would submit the bulk force delete of the selected row.
    await expect(forceDeleteButton).toHaveAttribute('type', 'button');

    const dialog = page.getByRole('dialog', { name: labels.modalTitle, exact: true });
    await expect(dialog).toBeHidden();
    await forceDeleteButton.click();
    await expect(dialog).toBeVisible();
    // The closed modal's confirm button reads 'Delete': only the opened modal
    // carries the translated action label.
    await expect(dialog.getByRole('button', { name: labels.forceDelete, exact: true })).toBeVisible();

    // Never confirm: cancel, and check the selection survives (the modal closed
    // without resetting the list).
    await dialog.getByRole('button', { name: labels.cancel, exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(bar).toBeVisible();
    await expect(count).toHaveText('1');
}

test.describe('Built-in bulk action labels', () => {
    test('article bulk bar and confirmation modal render the English labels', async ({ page }) => {
        await expectBuiltInBulkLabels(page, EN);
    });

    // Own context: the locale lives in the server-side session shared by every
    // chromium spec through the stored auth cookie (pattern of weather.spec.ts).
    test('article bulk bar and confirmation modal render the French labels', async ({ browser }) => {
        const ctx = await browser.newContext({ storageState: undefined });
        try {
            const page = await ctx.newPage();
            await signIn(page, 'admin@example.com', 'admin');
            await switchToFrench(page);

            await expectBuiltInBulkLabels(page, FR);
        } finally {
            await ctx.close();
        }
    });
});
