import { test, expect, type Page } from '@playwright/test';

/**
 * Open the first product's edit form and wait until both controllers driving the
 * submit buttons have actually connected.
 *
 * The record is resolved from the list rather than hardcoded: doctrine:fixtures:load
 * purges with DELETE and leaves PostgreSQL sequences alone, so id 1 need not exist.
 *
 * lumine-form-guard and lumine-dirty-form are both stimulusFetch: 'lazy' and both
 * write `disabled` on the same buttons with opposite verdicts, so asserting before
 * either chunk has connected races the loader. Their ready markers are set at the
 * end of connect(), which makes this wait a real signal rather than a delay.
 */
async function gotoFirstProductEdit(page: Page): Promise<void> {
    await page.goto('/admin/product');
    await expect(page.locator('table tbody tr').first()).toBeVisible();
    await page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).first().click();
    await page.waitForURL(/\/admin\/product\/[^/]+\/edit/);
    await expect(
        page.locator('form[data-lumine-dirty-form-ready][data-lumine-form-guard-ready]'),
    ).toBeAttached();
}

test.describe('Dirty form — submit button state', () => {
    /**
     * On the Edit page the lumine-dirty-form Stimulus controller connects on
     * page load and immediately disables every [data-lumine-dirty-form-target="submit"]
     * button (isDirty = false).
     */
    test('Edit form — submit buttons are disabled on initial load', async ({ page }) => {
        await gotoFirstProductEdit(page);

        const submitButtons = page.locator('[data-lumine-dirty-form-target="submit"]');
        const count = await submitButtons.count();
        expect(count).toBeGreaterThan(0);

        for (let i = 0; i < count; i++) {
            await expect(submitButtons.nth(i)).toBeDisabled();
            await expect(submitButtons.nth(i)).toHaveAttribute('aria-disabled', 'true');
        }
    });

    /**
     * Modifying a text field makes the form dirty → submit buttons become enabled.
     */
    test('Edit form — submit buttons are enabled after modifying a text field', async ({ page }) => {
        await gotoFirstProductEdit(page);

        // Find the first visible text/number input inside the form
        const textInput = page.locator(
            'form[data-controller*="lumine-dirty-form"] input[type="text"]:visible, ' +
            'form[data-controller*="lumine-dirty-form"] input[type="number"]:visible, ' +
            'form[data-controller*="lumine-dirty-form"] textarea:visible'
        ).first();

        const originalValue = await textInput.inputValue();

        // Append a character to make the form dirty
        await textInput.fill(originalValue + 'X');

        // Stimulus reacts synchronously on the `input` event
        const submitButtons = page.locator('[data-lumine-dirty-form-target="submit"]');
        const count = await submitButtons.count();
        expect(count).toBeGreaterThan(0);

        for (let i = 0; i < count; i++) {
            await expect(submitButtons.nth(i)).toBeEnabled();
            await expect(submitButtons.nth(i)).toHaveAttribute('aria-disabled', 'false');
        }
    });

    /**
     * Restoring the original value makes the form clean again → submit buttons disabled.
     */
    test('Edit form — submit buttons disabled again after resetting to original value', async ({ page }) => {
        await gotoFirstProductEdit(page);

        const textInput = page.locator(
            'form[data-controller*="lumine-dirty-form"] input[type="text"]:visible, ' +
            'form[data-controller*="lumine-dirty-form"] input[type="number"]:visible, ' +
            'form[data-controller*="lumine-dirty-form"] textarea:visible'
        ).first();

        const originalValue = await textInput.inputValue();

        // Make dirty
        await textInput.fill(originalValue + 'X');
        const submitButtons = page.locator('[data-lumine-dirty-form-target="submit"]');
        await expect(submitButtons.first()).toBeEnabled();

        // Restore original value
        await textInput.fill(originalValue);
        await page.keyboard.press('Tab'); // trigger change event

        for (let i = 0; i < await submitButtons.count(); i++) {
            await expect(submitButtons.nth(i)).toBeDisabled();
            await expect(submitButtons.nth(i)).toHaveAttribute('aria-disabled', 'true');
        }
    });

    /**
     * The New page does NOT have the lumine-dirty-form controller, so submit
     * buttons must be enabled from the start (no dirty check).
     */
    test('New form — submit button is enabled on load (no dirty-form controller)', async ({ page }) => {
        await page.goto('/admin/product/new');
        await page.waitForLoadState('networkidle');

        // The new form must not carry the dirty-form controller
        const dirtyFormController = page.locator('[data-controller*="lumine-dirty-form"]');
        await expect(dirtyFormController).toHaveCount(0);

        // The primary submit button must be enabled
        const submitBtn = page.getByRole('button', { name: /create/i }).first();
        await expect(submitBtn).toBeEnabled();
    });

    /**
     * Changing only a file input must not mark the form dirty (file inputs are
     * excluded from the snapshot). Submit buttons stay disabled.
     */
    test('Edit form — file-only change does not enable submit buttons', async ({ page }) => {
        await gotoFirstProductEdit(page);

        const fileInput = page.locator(
            'form[data-controller*="lumine-dirty-form"] input[type="file"]'
        ).first();

        // A hard failure, not a skip: losing the file field would silently retire the
        // coverage of file inputs being excluded from the dirty snapshot.
        expect(await fileInput.count()).toBeGreaterThan(0);

        // Set a fake file on the input
        await fileInput.setInputFiles({
            name: 'test.jpg',
            mimeType: 'image/jpeg',
            buffer: Buffer.from('fake-image-content'),
        });

        // File inputs are excluded from the snapshot — form should remain clean
        const submitButtons = page.locator('[data-lumine-dirty-form-target="submit"]');
        const count = await submitButtons.count();
        expect(count).toBeGreaterThan(0);

        for (let i = 0; i < count; i++) {
            await expect(submitButtons.nth(i)).toBeDisabled();
            await expect(submitButtons.nth(i)).toHaveAttribute('aria-disabled', 'true');
        }
    });
});
