import { test, expect } from '@playwright/test';

test.describe('Locale switcher', () => {
    test.afterEach(async ({ page }) => {
        // Reset to English after each test
        const switcher = page.locator('#lumine-locale-switcher');
        if (await switcher.isVisible()) {
            const current = await switcher.inputValue();
            if (current !== 'en') {
                await switcher.selectOption('en');
                await page.waitForURL(/admin/);
            }
        }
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
});
