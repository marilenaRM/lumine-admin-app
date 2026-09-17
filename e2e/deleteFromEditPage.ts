import { expect, type Page } from '@playwright/test';

/**
 * Deletes the record whose edit page is open and waits for the list it lands on.
 *
 * The Delete button is scoped to the edit page's own delete form: a page-wide
 * /delete/i query first matches the sidebar's "Notes (deletedAt fallback)" link.
 * DeleteAction always asks for confirmation (ConfirmDeleteModal).
 */
export async function deleteFromEditPage(page: Page, listPath: string): Promise<void> {
    const deleteBtn = page.locator('#delete-form-edit').getByRole('button', { name: /delete/i });
    await expect(deleteBtn).toBeVisible();
    await deleteBtn.click();

    const dialog = page.getByRole('dialog', { name: /confirm deletion/i });
    await expect(dialog).toBeVisible({ timeout: 5000 });
    await dialog.getByRole('button', { name: /delete/i }).click();

    await expect(page).toHaveURL((url) => url.pathname === listPath);
    await expect(page.locator('table tbody tr').first()).toBeVisible();
}
