import { test, expect } from '@playwright/test';
import { signIn } from '../signIn';
import { switchToFrench } from '../switchToFrench';

/**
 * ProductAdminVoter rules (app/src/Security/ProductAdminVoter.php):
 *
 * PrivateProductResource:
 *   - List/View/Export: requires ROLE_SUPER_ADMIN
 *   - other (Create/Edit/Delete): always granted
 *   - configureActions: [ShowAction] only — no Edit/Delete buttons rendered
 *
 * LockedProductResource:
 *   - List/View/Create: always denied (false)
 *   - Edit: requires ROLE_SUPER_ADMIN
 *   - configureActions: [CreateAction, EditAction] — no Show/Delete buttons
 *   - NavigationResolver filters it out of sidebar (List permission denied)
 */

test.describe('Access Control — PrivateProduct', () => {
    test('unauthenticated access redirects to login', async ({ browser }) => {
        const ctx = await browser.newContext({ storageState: undefined });
        const page = await ctx.newPage();
        await page.goto('/admin/private-product');
        await expect(page).toHaveURL(/login/);
        await ctx.close();
    });

    test('admin (ROLE_SUPER_ADMIN) can access private-product list', async ({ page }) => {
        await page.goto('/admin/private-product');
        await expect(page).not.toHaveURL(/login|403/);
        await expect(page.locator('table tbody tr').first()).toBeVisible();
    });

    test('private-product rows have Show action but no Edit or Delete', async ({ page }) => {
        await page.goto('/admin/private-product');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const firstRow = page.locator('table tbody tr').first();
        // ShowAction is the only configured action — View link must be present
        await expect(firstRow.getByRole('link', { name: /view/i }).first()).toBeVisible();
        // EditAction and DeleteAction are NOT in configureActions()
        await expect(firstRow.getByRole('link', { name: /edit/i })).toHaveCount(0);
        await expect(firstRow.getByRole('button', { name: /delete/i })).toHaveCount(0);
    });

    test('private-product list has no Create (New) button', async ({ page }) => {
        await page.goto('/admin/private-product');
        // Only ShowAction is configured — no CreateAction means no "New" button
        await expect(page.getByRole('link', { name: /^new$/i }).or(page.getByRole('button', { name: /^new$/i }))).toHaveCount(0);
    });

    test('private-product appears in sidebar for admin with ROLE_SUPER_ADMIN', async ({ page }) => {
        await page.goto('/admin');
        const sidebar = page.locator('aside, nav').first();
        await sidebar.evaluate(el => el.scrollTop = el.scrollHeight);
        await expect(page.getByRole('link', { name: /private products/i }).first()).toBeVisible();
    });
});

test.describe('Access Control — LockedProduct', () => {
    test('product-locked does not appear in sidebar (List permission denied for all users)', async ({ page }) => {
        await page.goto('/admin');
        // NavigationResolver filters out resources where List permission is denied
        // ProductAdminVoter always denies List for LockedProductResource
        await expect(page.getByRole('link', { name: /locked products/i })).toHaveCount(0);
    });

    test('admin cannot access product-locked list (voter denies List permission)', async ({ page }) => {
        await page.goto('/admin/product-locked');
        // ProductAdminVoter returns false for List on LockedProductResource regardless of role
        // Symfony renders a 403 exception page
        await expect(page.locator('h2').filter({ hasText: /403 Forbidden/i })).toBeVisible();
    });

    test('admin cannot access product-locked create page (voter denies Create permission)', async ({ page }) => {
        await page.goto('/admin/product-locked/new');
        // ProductAdminVoter returns false for Create on LockedProductResource
        await expect(page.locator('h2').filter({ hasText: /403 Forbidden/i })).toBeVisible();
    });

    test('product-locked edit page is accessible for ROLE_SUPER_ADMIN and has no Delete or Show button', async ({ page }) => {
        // Get a product ID from the regular product list (both share the Product entity).
        // The fixtures always seed products, so a missing edit link here is a real
        // defect, not a legitimate absence — assert instead of skipping (BKL-327).
        await page.goto('/admin/product');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const editLink = page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).first();
        await expect(editLink).toBeVisible();
        const href = await editLink.getAttribute('href') ?? '';
        const match = href.match(/\/product\/(\d+)\/edit/);
        expect(match).not.toBeNull();
        const id = match![1];

        await page.goto(`/admin/product-locked/${id}/edit`);
        // Edit is allowed for ROLE_SUPER_ADMIN by ProductAdminVoter
        await expect(page.locator('form[name="form"]')).toBeVisible();
        // DeleteAction is NOT in configureActions() — no delete button on edit page
        await expect(page.getByRole('button', { name: /delete/i })).toHaveCount(0);
        // ShowAction is NOT in configureActions() — no view/show link on edit page
        await expect(page.getByRole('link', { name: /view|show/i })).toHaveCount(0);
    });

    // BKL-340. `resource.locked_product.label` was left untranslated in
    // messages.fr.yaml (identical to the English value), so the breadcrumb
    // on the edit page stayed 'Locked Products' with the session in French.
    // Own context: the locale lives in the server-side session, shared by
    // every chromium spec through the stored auth cookie.
    test('product-locked edit page breadcrumb is translated in French', async ({ browser }) => {
        const ctx = await browser.newContext({ storageState: undefined });
        try {
            const page = await ctx.newPage();
            await signIn(page, 'admin@example.com', 'admin');

            // Get a product id from the regular product list, as the other test does.
            await page.goto('/admin/product');
            await expect(page.locator('table tbody tr').first()).toBeVisible();
            const editLink = page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).first();
            await expect(editLink).toBeVisible();
            const href = await editLink.getAttribute('href') ?? '';
            const match = href.match(/\/product\/(\d+)\/edit/);
            expect(match).not.toBeNull();
            const id = match![1];

            await switchToFrench(page);
            await page.goto(`/admin/product-locked/${id}/edit`);

            // Scoped to the breadcrumb link, not the whole page: the sidebar never
            // lists this resource (NavigationResolver filters it out), but this
            // selector does not rely on that. Before the fix, the French breadcrumb
            // still read 'Locked Products', so this assertion was false.
            const breadcrumbLink = page.locator('nav a[href$="/admin/product-locked"]').first();
            await expect(breadcrumbLink).toBeVisible();
            await expect(breadcrumbLink).toHaveText('Produits verrouillés');
        } finally {
            await ctx.close();
        }
    });

});
