import { test, expect, type Page } from '@playwright/test';

// AppFixtures seeds these tags with positions 1 to 5, in this order.
const FIXTURE_TAGS = ['Nouveau', 'Promo', 'Pro', 'Gaming', 'Bureautique'];

/**
 * Fixture tag names in displayed order: every list cell whose whole text is a
 * fixture name. Tags created by other tests are ignored.
 */
async function fixtureTagOrder(page: Page): Promise<string[]> {
    return page.locator('table tbody tr').evaluateAll(
        (rows, names) =>
            rows.flatMap((row) =>
                Array.from(row.querySelectorAll('td'), (cell) => cell.textContent?.trim() ?? '').filter((text) =>
                    names.includes(text),
                ),
            ),
        FIXTURE_TAGS,
    );
}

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

        // Scoped to the name row's own error list, never a page-wide match.
        const nameErrors = page.locator('main [data-reactive-wrapper]')
            .filter({ has: page.locator('input[name*="[name]"]') })
            .locator('[data-form-error]');
        // Load-bearing: the fresh form carries no error, so the message asserted
        // below can only come from this submission.
        await expect(nameErrors).toHaveCount(0);

        const submit = page.waitForResponse(
            (response) =>
                response.request().method() === 'POST' && new URL(response.url()).pathname === '/admin/tag/new',
            { timeout: 10_000 },
        );
        await page.getByRole('button', { name: 'Create', exact: true }).click();

        // An invalid form is re-rendered with 422; a created tag would redirect to the list.
        expect((await submit).status()).toBe(422);

        await expect(nameErrors).toHaveText('This value should not be blank.');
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

    test('dragging a tag persists the new order after a reload', async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', (err) => errors.push(err.message));

        await page.goto('/admin/tag');
        // Before the drag: the fixture positions. A bundle that ignores the
        // undeclared reorder field lists them in id DESC instead:
        // Bureautique, Gaming, Pro, Promo, Nouveau.
        await expect
            .poll(() => fixtureTagOrder(page))
            .toEqual(['Nouveau', 'Promo', 'Pro', 'Gaming', 'Bureautique']);

        const rows = page.locator('[data-lumine-reorder-target="row"]');
        const src = rows.filter({ has: page.getByText('Nouveau', { exact: true }) });
        const dst = rows.filter({ has: page.getByText('Pro', { exact: true }) });
        await expect(src).toHaveCount(1);
        await expect(dst).toHaveCount(1);
        // draggable=true is written only by the lumine-reorder controller
        // (rowTargetConnected), a verified "controller connected" signal.
        await expect(src).toHaveAttribute('draggable', 'true', { timeout: 5000 });

        // With enough rows above the fixtures, dst sits below the fold: dragTo()
        // would scroll it into view *after* already pressing down on src, and
        // that mid-drag scroll silently moves src out from under the pointer,
        // dragging whatever row slides into its place instead (verified via
        // bounding-box logging). Scrolling dst into view first — src and dst
        // are always one row apart — keeps both rows still for the whole drag.
        await dst.scrollIntoViewIfNeeded();

        const persist = page.waitForResponse(
            (response) => response.request().method() === 'POST' && response.url().includes('/admin/tag/reorder'),
            { timeout: 10_000 },
        );
        await src.dragTo(dst);
        const response = await persist;
        expect(response.ok()).toBeTruthy();

        // Dropped on a row below it, Nouveau lands right after Pro. After a
        // reload, the list must read the saved positions back.
        await page.reload();
        await expect
            .poll(() => fixtureTagOrder(page))
            .toEqual(['Promo', 'Pro', 'Nouveau', 'Gaming', 'Bureautique']);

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

        // TagResource keeps ExportAction's default csv-only format: the header link
        // downloads directly, there is no format menu to pick from
        const download = await downloadPromise;
        expect(download.suggestedFilename()).toMatch(/\.csv$/i);
    });
});
