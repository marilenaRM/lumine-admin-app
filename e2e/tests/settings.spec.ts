import { test, expect, type Page } from '@playwright/test';

const SETTINGS_LIST = '/admin/setting';

interface SettingsPaths {
    show: string;
    edit: string;
}

/**
 * Resolve the singleton's real id from the list rather than assuming 1.
 * doctrine:fixtures:load purges with DELETE and leaves PostgreSQL sequences
 * where they were, so a database reloaded without a drop carries a higher id.
 */
let cachedPaths: SettingsPaths | null = null;

async function resolveSettings(page: Page): Promise<SettingsPaths> {
    if (cachedPaths) {
        return cachedPaths;
    }

    await page.goto(SETTINGS_LIST);

    const href = await page
        .locator('table tbody tr')
        .first()
        .getByRole('link', { name: 'Edit' })
        .getAttribute('href');
    const id = href?.match(/\/admin\/setting\/(\d+)/)?.[1];

    if (!id) {
        throw new Error(`Could not resolve the Settings id from the list (Edit href: ${href})`);
    }

    // The singleton's id cannot change mid-run (workers: 1, fixtures reloaded
    // between runs only), so resolve it once instead of on every test.
    cachedPaths = {
        show: `/admin/setting/${id}`,
        edit: `/admin/setting/${id}/edit?_redirect=${SETTINGS_LIST}`,
    };

    return cachedPaths;
}

test.describe('Settings resource — singleton', () => {
    // ─── List ────────────────────────────────────────────────────────────────

    test('list renders exactly one row (singleton)', async ({ page }) => {
        await page.goto(SETTINGS_LIST);
        await expect(page.locator('table tbody tr')).toHaveCount(1);
    });

    test('list has no "New" button in header', async ({ page }) => {
        await page.goto(SETTINGS_LIST);
        await expect(
            page.getByRole('link', { name: /new/i }).or(page.getByRole('button', { name: /new/i })),
        ).toHaveCount(0);
    });

    test('list row has View and Edit actions but no Delete button', async ({ page }) => {
        await page.goto(SETTINGS_LIST);
        const row = page.locator('table tbody tr').first();
        await expect(row.getByRole('link', { name: 'View' })).toBeVisible();
        await expect(row.getByRole('link', { name: 'Edit' })).toBeVisible();
        await expect(row.getByRole('button', { name: /delete/i })).toHaveCount(0);
    });

    // ─── Show (infolist) ──────────────────────────────────────────────────────

    test('show page displays brandColor and itemsPerPage labels', async ({ page }) => {
        const { show } = await resolveSettings(page);
        await page.goto(show);
        await page.waitForLoadState('networkidle');

        // SettingsResource::configureInfolist() exposes branding entries only —
        // it deliberately declares no ID entry.
        await expect(page.locator('main').getByText(/brand\s*color/i).first()).toBeVisible();
        await expect(page.locator('main').getByText(/items\s*per\s*page/i).first()).toBeVisible();
    });

    test('show page displays hex color value for brandColor', async ({ page }) => {
        const { show } = await resolveSettings(page);
        await page.goto(show);
        await page.waitForLoadState('networkidle');

        // ColorField renders the stored hex code as text in the infolist
        await expect(page.locator('main').getByText(/#[0-9a-fA-F]{3,6}/).first()).toBeVisible();
    });

    test('show page displays itemsPerPage as a number', async ({ page }) => {
        const { show } = await resolveSettings(page);
        await page.goto(show);
        await page.waitForLoadState('networkidle');

        // itemsPerPage is an integer (e.g. 10 or 20)
        await expect(page.locator('main').getByText(/^\d+$/).first()).toBeVisible();
    });

    test('show page renders Metadata section with key-value pairs', async ({ page }) => {
        const { show } = await resolveSettings(page);
        await page.goto(show);
        await page.waitForLoadState('networkidle');

        await expect(page.locator('main').getByText(/metadata/i).first()).toBeVisible();
    });

    test('show page Back link navigates to list', async ({ page }) => {
        const { show } = await resolveSettings(page);
        await page.goto(show);
        await page.waitForLoadState('networkidle');

        await page.getByRole('link', { name: /back/i }).first().click();
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/admin\/setting/);
    });

    // ─── Edit form ────────────────────────────────────────────────────────────

    test('edit form renders a color input for brandColor', async ({ page }) => {
        const { edit } = await resolveSettings(page);
        await page.goto(edit);
        await page.waitForLoadState('networkidle');

        await expect(page.locator('input[type="color"][name="form[brandColor]"]')).toBeVisible();
    });

    test('edit form renders a range input for itemsPerPage', async ({ page }) => {
        const { edit } = await resolveSettings(page);
        await page.goto(edit);
        await page.waitForLoadState('networkidle');

        await expect(page.locator('input[type="range"][name="form[itemsPerPage]"]')).toBeVisible();
    });

    test('edit form renders a textarea for metadata (JSON)', async ({ page }) => {
        const { edit } = await resolveSettings(page);
        await page.goto(edit);
        await page.waitForLoadState('networkidle');

        const metaTextarea = page.locator('textarea[name="form[metadata]"]');
        await expect(metaTextarea).toBeVisible();
        // Content is valid JSON
        const value = await metaTextarea.inputValue();
        expect(() => JSON.parse(value)).not.toThrow();
    });

    test('edit form has Save button', async ({ page }) => {
        const { edit } = await resolveSettings(page);
        await page.goto(edit);
        await page.waitForLoadState('networkidle');

        await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
    });

    // ─── Edit — save ColorField ───────────────────────────────────────────────

    test('edit: changing brandColor and saving reflects new hex value on show page', async ({ page }) => {
        const { show, edit } = await resolveSettings(page);
        await page.goto(edit);
        await page.waitForLoadState('networkidle');

        const colorInput = page.locator('input[type="color"][name="form[brandColor]"]');
        await colorInput.evaluate((el: HTMLInputElement, value: string) => {
            el.value = value;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
        }, '#c0392b');

        // The edit URL carries `_redirect=<list>` in its own query string, and edit()
        // redirects there on save. A bare waitForLoadState('networkidle') right after
        // click() can resolve on the pre-submit document — already idle — before the
        // POST has even started, letting goto(show) below race an update that has not
        // landed yet. Waiting for the URL to actually reach the list is the real signal.
        await Promise.all([
            page.waitForURL((url) => url.pathname === SETTINGS_LIST),
            page.getByRole('button', { name: 'Save', exact: true }).click(),
        ]);

        // After save we land on the list; navigate to show to verify
        await page.goto(show);
        await page.waitForLoadState('networkidle');
        await expect(page.locator('main').getByText(/#c0392b/i).first()).toBeVisible({ timeout: 10000 });

        // Restore original value so tests remain idempotent
        await page.goto(edit);
        await page.waitForLoadState('networkidle');
        const restore = page.locator('input[type="color"][name="form[brandColor]"]');
        await restore.evaluate((el: HTMLInputElement) => {
            el.value = '#3b82f6';
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
        });
        await page.getByRole('button', { name: 'Save', exact: true }).click();
        await page.waitForLoadState('networkidle');
    });

    // ─── Edit — save RangeField ───────────────────────────────────────────────

    test('edit: changing itemsPerPage via range input and saving persists the value', async ({ page }) => {
        const { show, edit } = await resolveSettings(page);
        await page.goto(edit);
        await page.waitForLoadState('networkidle');

        const rangeInput = page.locator('input[type="range"][name="form[itemsPerPage]"]');
        const originalValue = await rangeInput.inputValue();

        await rangeInput.evaluate((el: HTMLInputElement) => {
            el.value = '50';
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
        });

        // See the brandColor test above: wait for the actual redirect to the list rather
        // than a bare networkidle, so goto(show) below cannot race the save.
        await Promise.all([
            page.waitForURL((url) => url.pathname === SETTINGS_LIST),
            page.getByRole('button', { name: 'Save', exact: true }).click(),
        ]);

        // Verify on show page
        await page.goto(show);
        await page.waitForLoadState('networkidle');
        await expect(page.locator('main').getByText('50').first()).toBeVisible({ timeout: 10000 });

        // Restore
        await page.goto(edit);
        await page.waitForLoadState('networkidle');
        await page.locator('input[type="range"][name="form[itemsPerPage]"]').evaluate(
            (el: HTMLInputElement, v: string) => {
                el.value = v;
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            },
            originalValue,
        );
        await page.getByRole('button', { name: 'Save', exact: true }).click();
        await page.waitForLoadState('networkidle');
    });

    // ─── Edit — save KeyValueField (JSON textarea) ────────────────────────────

    test('edit: adding a key-value entry in metadata textarea and saving makes it visible on show page', async ({ page }) => {
        const { show, edit } = await resolveSettings(page);
        await page.goto(edit);
        await page.waitForLoadState('networkidle');

        const metaTextarea = page.locator('textarea[name="form[metadata]"]');
        const currentJson = await metaTextarea.inputValue();
        const current = JSON.parse(currentJson) as Record<string, string>;
        const updated = { ...current, e2e_key: 'e2e_value' };

        await metaTextarea.fill(JSON.stringify(updated, null, 4));
        // See the brandColor test above: wait for the actual redirect to the list rather
        // than a bare networkidle, so goto(show) below cannot race the save.
        await Promise.all([
            page.waitForURL((url) => url.pathname === SETTINGS_LIST),
            page.getByRole('button', { name: 'Save', exact: true }).click(),
        ]);

        // Verify on show page
        await page.goto(show);
        await page.waitForLoadState('networkidle');
        await expect(page.locator('main').getByText(/e2e_key|e2e_value/).first()).toBeVisible({ timeout: 10000 });

        // Restore
        await page.goto(edit);
        await page.waitForLoadState('networkidle');
        const restore = page.locator('textarea[name="form[metadata]"]');
        delete current.e2e_key;
        await restore.fill(JSON.stringify(current, null, 4));
        await page.getByRole('button', { name: 'Save', exact: true }).click();
        await page.waitForLoadState('networkidle');
    });

    // ─── No New route ─────────────────────────────────────────────────────────

    test('navigating to /admin/setting/new is blocked (403/404 or redirect)', async ({ page }) => {
        const response = await page.goto('/admin/setting/new');
        const status = response?.status() ?? 0;
        // Create action is not configured → 403, or route not found → 404, or redirect away
        const isBlocked = status === 403 || status === 404 || !page.url().includes('/new');
        expect(isBlocked).toBeTruthy();
    });
});
