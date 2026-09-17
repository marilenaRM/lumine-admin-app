import { test, expect } from '@playwright/test';

test.describe('User resource', () => {
    test('list renders with users', async ({ page }) => {
        await page.goto('/admin/user');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
    });

    test('create form has name/email flat fields and tabbed sections', async ({ page }) => {
        await page.goto('/admin/user/new');
        await expect(page.locator('input[name*="[name]"]')).toBeVisible();
        await expect(page.locator('input[name*="[email]"]')).toBeVisible();
        await expect(page.getByRole('tab', { name: /security/i })).toBeVisible();
    });

    test('security tab renders password field with confirmation', async ({ page }) => {
        await page.goto('/admin/user/new');
        await page.getByRole('tab', { name: /security/i }).click();
        await expect(page.locator('input[type="password"]').first()).toBeVisible();
    });

    test('import action is accessible', async ({ page }) => {
        await page.goto('/admin/user');
        // Target the import action by href — /import/i also matches the "CSV import"
        // showcase badge that links out to the bundle documentation.
        await expect(page.locator('a[href="/admin/user/import"]')).toBeVisible();
    });

    test('create user and verify in list', async ({ page }) => {
        await page.goto('/admin/user/new');
        await page.locator('input[name*="[name]"]').fill('E2E Test User');
        await page.locator('input[name*="[email]"]').fill(`e2e-${Date.now()}@test.com`);
        await page.getByRole('tab', { name: /security/i }).click();
        await page.locator('input[type="password"]').first().fill('Password1!');
        await page.locator('input[type="password"]').nth(1).fill('Password1!');
        await page.getByRole('button', { name: 'Create', exact: true }).click();
        await expect(page.getByText('E2E Test User').first()).toBeVisible();
    });

    // --- StackedColumn ---

    test('list shows name and email as stacked column', async ({ page }) => {
        await page.goto('/admin/user');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // StackedColumn renders both name and email inside the same cell
        const firstRow = page.locator('table tbody tr').first();
        await expect(firstRow.getByText(/@/)).toBeVisible();
    });

    // --- Show (infolist) ---

    test('show page renders infolist with name, email, isActive and createdAt', async ({ page }) => {
        await page.goto('/admin/user');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForLoadState('networkidle');
        // Infolist labels present
        await expect(page.locator('main').getByText(/name/i).first()).toBeVisible();
        await expect(page.locator('main').getByText(/email/i).first()).toBeVisible();
        await expect(page.locator('main').getByText(/active|is_active|status/i).first()).toBeVisible();
        await expect(page.locator('main').getByText(/created/i).first()).toBeVisible();
    });

    test('show page does not render a password field', async ({ page }) => {
        await page.goto('/admin/user');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForLoadState('networkidle');
        // password field is configured with hideOnDetail() — must not appear
        await expect(page.locator('input[type="password"]')).toHaveCount(0);
    });

    test('show page has an Edit action link', async ({ page }) => {
        await page.goto('/admin/user');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForLoadState('networkidle');
        await expect(page.getByRole('link', { name: /edit/i }).or(page.getByRole('button', { name: /edit/i })).first()).toBeVisible();
    });

    // --- Edit ---

    test('edit form allows changing name and shows updated value in list', async ({ page }) => {
        await page.goto('/admin/user');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).first().click();
        await page.waitForLoadState('networkidle');

        const nameInput = page.locator('input[name*="[name]"]');
        await expect(nameInput).toBeVisible();
        const original = await nameInput.inputValue();
        const updated = original + ' Updated';
        await nameInput.fill(updated);

        await page.getByRole('button', { name: /save|update/i }).first().click();
        await page.waitForLoadState('networkidle');
        await expect(page.getByText(updated).first()).toBeVisible();

        // Restore original name
        await page.goto('/admin/user');
        await page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).first().click();
        await page.waitForLoadState('networkidle');
        await page.locator('input[name*="[name]"]').fill(original);
        await page.getByRole('button', { name: /save|update/i }).first().click();
    });

    test('edit form security tab allows setting a new password', async ({ page }) => {
        await page.goto('/admin/user');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).first().click();
        await page.waitForLoadState('networkidle');

        await page.getByRole('tab', { name: /security/i }).click();
        const passwordInput = page.locator('input[type="password"]').first();
        await expect(passwordInput).toBeVisible();
        await passwordInput.fill('NewPassword1!');
        await page.locator('input[type="password"]').nth(1).fill('NewPassword1!');
        await page.getByRole('button', { name: /save|update/i }).first().click();
        // Should land back on list or show page without errors
        await expect(page.locator('.alert-danger, [class*="error"]')).toHaveCount(0);
    });

    // --- Dirty form ---

    test('edit form — submit buttons are disabled on initial load (dirty-form)', async ({ page }) => {
        await page.goto('/admin/user');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).first().click();
        await expect(
            page.locator('form[data-lumine-dirty-form-ready][data-lumine-form-guard-ready]'),
        ).toBeAttached();

        const submitButtons = page.locator('[data-lumine-dirty-form-target="submit"]');
        const count = await submitButtons.count();
        expect(count).toBeGreaterThan(0);
        for (let i = 0; i < count; i++) {
            await expect(submitButtons.nth(i)).toBeDisabled();
        }
    });

    test('edit form — submit buttons enabled after modifying name field', async ({ page }) => {
        await page.goto('/admin/user');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).first().click();
        await expect(
            page.locator('form[data-lumine-dirty-form-ready][data-lumine-form-guard-ready]'),
        ).toBeAttached();

        const nameInput = page.locator('input[name*="[name]"]');
        await expect(nameInput).toBeVisible();
        const original = await nameInput.inputValue();
        await nameInput.fill(original + 'X');

        const submitButtons = page.locator('[data-lumine-dirty-form-target="submit"]');
        const count = await submitButtons.count();
        expect(count).toBeGreaterThan(0);
        for (let i = 0; i < count; i++) {
            await expect(submitButtons.nth(i)).toBeEnabled();
        }
    });

    // --- Delete (ROLE_SUPER_ADMIN) ---

    test('delete button is visible for ROLE_SUPER_ADMIN and removes the record', async ({ page }) => {
        // Create a disposable user first
        const email = `e2e-delete-${Date.now()}@test.com`;
        const name = `Delete Me ${Date.now()}`;
        await page.goto('/admin/user/new');
        await page.locator('input[name*="[name]"]').fill(name);
        await page.locator('input[name*="[email]"]').fill(email);
        await page.getByRole('tab', { name: /security/i }).click();
        await page.locator('input[type="password"]').first().fill('Password1!');
        await page.locator('input[type="password"]').nth(1).fill('Password1!');
        await page.getByRole('button', { name: 'Create', exact: true }).click();
        await page.waitForLoadState('networkidle');

        // Locate the newly created row in the list
        await page.goto('/admin/user');
        await expect(page.getByText(name).first()).toBeVisible();

        // Navigate to the edit/show page for that row
        const row = page.locator('table tbody tr').filter({ hasText: name });
        await row.getByRole('link', { name: /edit/i }).first().click();
        await page.waitForLoadState('networkidle');

        // Delete button must be visible (ROLE_SUPER_ADMIN is required). Scoped to the
        // edit page's delete form: a page-wide /delete/i query first matches the
        // sidebar's "Notes (deletedAt fallback)" link.
        const deleteBtn = page.locator('#delete-form-edit').getByRole('button', { name: /delete/i });
        await expect(deleteBtn).toBeVisible();
        await deleteBtn.click();

        // DeleteAction always asks for confirmation (ConfirmDeleteModal)
        const dialog = page.getByRole('dialog', { name: /confirm deletion/i });
        await expect(dialog).toBeVisible({ timeout: 5000 });
        await dialog.getByRole('button', { name: /delete/i }).click();

        // Deleting redirects to the list; the edit page named the user in its heading
        await expect(page).toHaveURL((url) => url.pathname === '/admin/user');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // Entry must no longer appear in the list
        await expect(page.getByText(name)).toHaveCount(0);
    });

    // --- Import CSV ---

    test('header shows Import users (CSV) button', async ({ page }) => {
        await page.goto('/admin/user');
        // ImportAction is placed in Header with label 'Import users (CSV)'
        const importBtn = page.getByRole('button', { name: /import users \(csv\)/i })
            .or(page.getByRole('link', { name: /import users \(csv\)/i }));
        await expect(importBtn.first()).toBeVisible();
    });
});
