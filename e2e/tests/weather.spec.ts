import { test, expect } from '@playwright/test';
import { signIn } from '../signIn';
import { switchToFrench } from '../switchToFrench';

/**
 * WeatherForecast is a non-Doctrine DTO served in memory by WeatherDataProvider
 * (see src/Weather/). WeatherResource exposes it read-only — see the
 * configureActions() docblock for why create/edit/delete are not offered.
 */
test.describe('Weather forecasts resource', () => {
    // --- List ---

    test('list renders table with weather columns', async ({ page }) => {
        await page.goto('/admin/weatherforecast');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        const head = page.locator('table thead');
        await expect(head.getByText(/city/i).first()).toBeVisible();
        await expect(head.getByText(/country/i).first()).toBeVisible();
        await expect(head.getByText(/condition/i).first()).toBeVisible();
    });

    test('list renders temperature, humidity and wind columns', async ({ page }) => {
        await page.goto('/admin/weatherforecast');

        const head = page.locator('table thead');
        await expect(head.getByText(/min/i).first()).toBeVisible();
        await expect(head.getByText(/max/i).first()).toBeVisible();
        await expect(head.getByText(/humidity/i).first()).toBeVisible();
        await expect(head.getByText(/wind/i).first()).toBeVisible();
    });

    test('list serves DTOs from the in-memory provider (rows present, no Doctrine)', async ({ page }) => {
        await page.goto('/admin/weatherforecast');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        expect(await page.locator('table tbody tr').count()).toBeGreaterThan(0);
    });

    // --- Read-only action set ---
    //
    // WeatherForecast has promoted readonly properties: the create/edit screens
    // rendered, but submitting either died with a NoSuchPropertyException (500).
    // Delete could not persist — the provider's dataset lives in a per-request
    // property. The resource now exposes ShowAction only, so the create/edit
    // routes are refused up front; these tests are the regression guard.

    test('list has no New button', async ({ page }) => {
        await page.goto('/admin/weatherforecast');
        await expect(page.getByRole('link', { name: /^new$/i })).toHaveCount(0);
        await expect(page.getByRole('button', { name: /^new$/i })).toHaveCount(0);
    });

    test('list rows have no Edit button', async ({ page }) => {
        await page.goto('/admin/weatherforecast');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await expect(
            page.locator('table tbody').getByRole('link', { name: /^edit$/i }),
        ).toHaveCount(0);
        await expect(
            page.locator('table tbody').getByRole('button', { name: /^edit$/i }),
        ).toHaveCount(0);
    });

    test('list rows have no Delete button', async ({ page }) => {
        await page.goto('/admin/weatherforecast');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await expect(
            page.locator('table tbody').getByRole('button', { name: /delete/i }),
        ).toHaveCount(0);
    });

    test('GET /new is refused, not a 500 on the readonly DTO', async ({ page }) => {
        const response = await page.goto('/admin/weatherforecast/new');
        expect(response?.status()).toBe(403);
    });

    test('GET /{id}/edit is refused, not a 500 on the readonly DTO', async ({ page }) => {
        const response = await page.goto('/admin/weatherforecast/1/edit');
        expect(response?.status()).toBe(403);
    });

    // --- Filters ---

    test('condition select filter is visible and narrows the list', async ({ page }) => {
        await page.goto('/admin/weatherforecast');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        // Filters render as <select data-model="on(change)|filters.<name>"> (ResourceList.html.twig)
        const conditionFilter = page.locator('select[data-model*="filters.condition"]').first();
        await expect(conditionFilter).toBeVisible();

        await conditionFilter.selectOption({ label: 'Sunny' });

        // Every remaining row must be Sunny, not merely some of them: the
        // unfiltered page already contains Sunny rows, so a "at least one"
        // assertion is satisfied before the filter is applied and would pass
        // even if filtering never happened.
        await expect(async () => {
            const rows = page.locator('table tbody tr');
            const count = await rows.count();
            expect(count).toBeGreaterThan(0);
            for (let i = 0; i < count; i++) {
                await expect(rows.nth(i)).toContainText(/sunny/i);
            }
        }).toPass({ timeout: 8000 });
    });

    test('city text filter narrows the list to the chosen city', async ({ page }) => {
        await page.goto('/admin/weatherforecast');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        const cityFilter = page.locator('input[data-model*="filters.city"]').first();
        await expect(cityFilter).toBeVisible();

        await cityFilter.fill('Paris');

        await expect(async () => {
            const rows = page.locator('table tbody tr');
            const count = await rows.count();
            expect(count).toBeGreaterThan(0);
            for (let i = 0; i < count; i++) {
                await expect(rows.nth(i)).toContainText(/paris/i);
            }
        }).toPass({ timeout: 8000 });
    });

    test('city filter with a no-match term yields no rows', async ({ page }) => {
        await page.goto('/admin/weatherforecast');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        const cityFilter = page.locator('input[data-model*="filters.city"]').first();
        await cityFilter.fill('zzznomatch_e2e_weather');

        await expect(async () => {
            expect(await page.locator('table tbody tr').count()).toBe(0);
        }).toPass({ timeout: 8000 });
    });

    // --- Show page ---

    test('clicking View navigates to the show page', async ({ page }) => {
        await page.goto('/admin/weatherforecast');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/weatherforecast\/\d+$/);
        expect(page.url()).toMatch(/\/admin\/weatherforecast\/\d+$/);
    });

    test('show page infolist renders the forecast fields', async ({ page }) => {
        await page.goto('/admin/weatherforecast/1');

        const main = page.locator('main');
        await expect(main.getByText(/city/i).first()).toBeVisible();
        await expect(main.getByText(/country/i).first()).toBeVisible();
        await expect(main.getByText(/condition/i).first()).toBeVisible();
        await expect(main.getByText(/humidity/i).first()).toBeVisible();
    });

    test('show page has no Edit or Delete action', async ({ page }) => {
        await page.goto('/admin/weatherforecast/1');

        await expect(
            page.getByRole('link', { name: /^edit$/i }).or(page.getByRole('button', { name: /^edit$/i })),
        ).toHaveCount(0);
        await expect(page.getByRole('button', { name: /delete/i })).toHaveCount(0);
    });

    // --- Dashboard ---

    test('weather dashboard renders its stats cards', async ({ page }) => {
        await page.goto('/admin/dashboard/weather');

        await expect(page.locator('main').getByText(/cities monitored/i).first()).toBeVisible();
    });

    test('weather dashboard renders its chart widgets', async ({ page }) => {
        await page.goto('/admin/dashboard/weather');

        await expect(page.locator('main canvas').first()).toBeVisible();
    });

    // BKL-340. The stats card label was a plain English literal
    // (`StatsCard::make('Cities monitored')`), so it never went through
    // |trans and stayed 'Cities monitored' even with the session in French.
    // Own context: the locale lives in the server-side session, shared by
    // every chromium spec through the stored auth cookie.
    test('weather dashboard stats card label is translated in French', async ({ browser }) => {
        const ctx = await browser.newContext({ storageState: undefined });
        try {
            const page = await ctx.newPage();
            await signIn(page, 'admin@example.com', 'admin');
            await switchToFrench(page);

            await page.goto('/admin/dashboard/weather');

            // Before the fix, the French page still rendered the raw English
            // literal, so both assertions below were false: 'Villes surveillées'
            // was absent and 'Cities monitored' still appeared.
            await expect(page.locator('main').getByText('Villes surveillées', { exact: true })).toBeVisible();
            await expect(page.locator('main').getByText('Cities monitored')).toHaveCount(0);
        } finally {
            await ctx.close();
        }
    });
});
