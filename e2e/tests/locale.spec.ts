import { test, expect } from '@playwright/test';

test.describe('Locale switcher', () => {
    test.afterEach(async ({ page }) => {
        // Reset to English after each test: the locale lives in the server-side
        // session, which every test shares through the stored auth cookie. Each test
        // ends on an admin page, whose layout always renders the switcher (en + fr).
        const switcher = page.locator('#lumine-locale-switcher');
        await expect(switcher).toBeVisible();
        if ((await switcher.inputValue()) !== 'en') {
            await switcher.selectOption('en');
        }
        // Only a page rendered in English labels the option "English" ("Anglais" in
        // French): this waits for the switch to land, whereas the select's own value
        // changes before the form is even submitted.
        await expect(switcher.locator('option[value="en"]')).toContainText('English');
    });

    test('locale switcher is visible in the header', async ({ page }) => {
        await page.goto('/admin');
        await expect(page.locator('#lumine-locale-switcher')).toBeVisible();
    });

    test('switcher shows both EN and FR options', async ({ page }) => {
        await page.goto('/admin');
        const switcher = page.locator('#lumine-locale-switcher');
        await expect(switcher.locator('option[value="en"]')).toBeAttached();
        await expect(switcher.locator('option[value="fr"]')).toBeAttached();
    });

    test('switching EN → FR translates the UI to French', async ({ page }) => {
        // Go to a resource list page so action buttons are visible
        await page.goto('/admin/user');

        // Default is EN — "New" button should be visible
        await expect(page.getByRole('link', { name: /^New$/i }).or(page.getByRole('button', { name: /^New$/i })).first()).toBeVisible();

        // Switch to French
        await page.locator('#lumine-locale-switcher').selectOption('fr');
        await page.waitForURL(/admin/);

        // Switcher reflects FR
        await expect(page.locator('#lumine-locale-switcher')).toHaveValue('fr');

        // The locale options are translated: "English" → "Anglais", "French" → "Français"
        await expect(page.locator('#lumine-locale-switcher option[value="en"]')).toContainText('Anglais');
        await expect(page.locator('#lumine-locale-switcher option[value="fr"]')).toContainText('Français');

        // Navigate to resource list — "New" button should now be "Nouveau"
        await page.goto('/admin/user');
        const frenchLabel = page.getByRole('link', { name: /Nouveau/i }).or(page.getByRole('button', { name: /Nouveau/i }));
        await expect(frenchLabel.first()).toBeVisible();
    });

    test('FR locale persists after navigating to another page', async ({ page }) => {
        await page.goto('/admin');

        // Switch to French. selectOption triggers a full navigation, and
        // waitForURL(/admin/) returns immediately because the *current* URL already
        // matches — so wait for the switcher to actually report FR before leaving the
        // page, otherwise the next goto() aborts the in-flight request.
        await page.locator('#lumine-locale-switcher').selectOption('fr');
        await expect(page.locator('#lumine-locale-switcher')).toHaveValue('fr');
        await page.waitForLoadState('load');

        // Navigate to another admin page
        await page.goto('/admin/user');
        await page.waitForLoadState('networkidle');

        // Switcher must still show FR
        await expect(page.locator('#lumine-locale-switcher')).toHaveValue('fr');

        // Options translated to French: "Anglais" / "Français"
        await expect(page.locator('#lumine-locale-switcher option[value="en"]')).toContainText('Anglais');
        await expect(page.locator('#lumine-locale-switcher option[value="fr"]')).toContainText('Français');
    });

    test('switching FR → EN restores English UI', async ({ page }) => {
        await page.goto('/admin');

        // First switch to FR
        await page.locator('#lumine-locale-switcher').selectOption('fr');
        await page.waitForURL(/admin/);
        await expect(page.locator('#lumine-locale-switcher')).toHaveValue('fr');

        // Then switch back to EN
        await page.locator('#lumine-locale-switcher').selectOption('en');
        await page.waitForURL(/admin/);

        // Switcher reflects EN
        await expect(page.locator('#lumine-locale-switcher')).toHaveValue('en');

        // The select option label should show "English" (or "Anglais" in FR, but we're back to EN)
        await expect(page.locator('#lumine-locale-switcher option[value="en"]')).toContainText(/English/i);
    });

    test('FR locale translates the resource labels that used to be hard-coded English', async ({ page }) => {
        await page.goto('/admin');

        await page.locator('#lumine-locale-switcher').selectOption('fr');
        await expect(page.locator('#lumine-locale-switcher')).toHaveValue('fr');
        // The select's value flips before the form is submitted; only the page
        // rendered in French labels the EN option "Anglais".
        await expect(page.locator('#lumine-locale-switcher option[value="en"]')).toContainText('Anglais');

        await page.goto('/admin/weatherforecast');
        const weatherHead = page.locator('main table thead');
        await expect(weatherHead).toContainText('Ville');
        await expect(weatherHead).toContainText('Vent km/h');

        await page.goto('/admin/quote/new');
        await expect(page.locator('main form')).toContainText('Type de facturation');

        await page.goto('/admin/article');
        await expect(page.getByRole('button', { name: "Plus d'actions" }).first()).toBeVisible();

        await page.goto('/admin/tag');
        await expect(page.locator('a[href^="/admin/tag/export"]')).toHaveText('Exporter les tags');

        await page.goto('/admin/user');
        await expect(page.locator('a[href="/admin/user/import"]')).toHaveText('Importer des utilisateurs (CSV)');
    });

    test('EN locale renders the labels BKL-329 moved to the catalogue', async ({ page }) => {
        // The English values reproduce the former literals, so this held before
        // BKL-329 as well: it guards the en keys (a missing one renders the raw key).
        // The French test below is the one that tells the change apart.
        await page.goto('/admin');
        // The sidebar's Dashboards section is the only place a dashboard label renders.
        await expect(page.locator('#lumine-sidebar a[href="/admin/dashboard/weather"]')).toHaveText('Weather');

        // main h1, not a page-wide match: the sidebar lists the same resource labels.
        for (const [url, heading] of [
            ['/admin/quote', 'Quote'],
            ['/admin/article-builder', 'Builder Articles'],
            ['/admin/weatherforecast', 'Weather Forecasts'],
        ] as const) {
            await page.goto(url);
            await expect(page.locator('main h1')).toHaveText(heading);
        }

        await page.goto('/admin/quote/new');
        const billingType = page.locator('main select[name$="[billingType]"]');
        await expect(billingType.locator('option[value="salary"]')).toHaveText('Salary');
        await expect(billingType.locator('option[value="hourly"]')).toHaveText('Hourly');
    });

    test('FR locale translates the labels BKL-329 moved to the catalogue', async ({ page }) => {
        await page.goto('/admin');
        await page.locator('#lumine-locale-switcher').selectOption('fr');
        // The select's value flips before the form is submitted; only the page
        // rendered in French labels the EN option "Anglais".
        await expect(page.locator('#lumine-locale-switcher option[value="en"]')).toContainText('Anglais');

        await expect(page.locator('#lumine-sidebar a[href="/admin/dashboard/weather"]')).toHaveText('Météo');

        for (const [url, heading] of [
            ['/admin/quote', 'Devis'],
            ['/admin/article-builder', 'Articles (constructeur)'],
            ['/admin/weatherforecast', 'Prévisions météo'],
        ] as const) {
            await page.goto(url);
            await expect(page.locator('main h1')).toHaveText(heading);
        }

        await page.goto('/admin/quote/new');
        const billingType = page.locator('main select[name$="[billingType]"]');
        await expect(billingType.locator('option[value="salary"]')).toHaveText('Salaire');
        await expect(billingType.locator('option[value="hourly"]')).toHaveText('Horaire');
    });
});
