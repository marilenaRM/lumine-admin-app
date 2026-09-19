import { test, expect } from '@playwright/test';

/**
 * Wizard flow tests — OrderResource uses a 3-step Wizard:
 *   Step 1: Customer + Status
 *   Step 2: Order Information (date)
 *   Step 3: Order Items (RepeaterField)
 */
test.describe('Wizard flow (OrderResource)', () => {
    test('wizard renders step indicators for all 3 steps', async ({ page }) => {
        await page.goto('/admin/order/new');
        // Wizard step navigation bar / step indicators
        const stepIndicator = page.locator('[data-controller*="wizard"], [class*="wizard"], [role="tablist"], [class*="step"]').first();
        await expect(stepIndicator).toBeVisible();
    });

    test('step 1 is active on initial load', async ({ page }) => {
        await page.goto('/admin/order/new');
        // Active step is typically aria-selected or has an "active" class
        const activeStep = page.locator('[aria-selected="true"], [class*="active"][class*="step"], [class*="step--active"]').first();
        await expect(activeStep.or(page.getByText(/customer/i).first())).toBeVisible();
    });

    test('Next button is present and enabled on step 1', async ({ page }) => {
        await page.goto('/admin/order/new');
        const nextBtn = page.getByRole('button', { name: /next/i });
        await expect(nextBtn).toBeVisible();
        await expect(nextBtn).toBeEnabled();
    });

    test('clicking Next advances wizard to step 2', async ({ page }) => {
        await page.goto('/admin/order/new');
        await page.getByRole('button', { name: /next/i }).click();
        // Step 2 content: Information / date field
        await expect(page.getByText(/information|date|order date/i).first()).toBeVisible({ timeout: 6000 });
    });

    test('step 2 shows both Back and Next buttons', async ({ page }) => {
        await page.goto('/admin/order/new');
        // lumine-wizard is stimulusFetch: 'lazy': a click on Next before it connects fires no
        // action (goNext is unbound yet) and the wizard silently stays on step 1. Its connect()
        // runs #update() once, which hides prevBtn for step 0 — the only signal, from the
        // controller's own code, that it is now listening.
        await expect(page.locator('[data-lumine-wizard-target="prevBtn"]')).toBeHidden();
        await page.getByRole('button', { name: /next/i }).click();
        await expect(page.getByRole('button', { name: /back|previous/i })).toBeVisible({ timeout: 5000 });
        await expect(page.getByRole('button', { name: /next/i })).toBeVisible({ timeout: 5000 });
    });

    test('clicking Back on step 2 returns to step 1', async ({ page }) => {
        await page.goto('/admin/order/new');
        await page.getByRole('button', { name: /next/i }).click();
        await page.getByRole('button', { name: /back|previous/i }).click();
        // Step 1 content restored
        await expect(page.getByText(/customer/i).first()).toBeVisible({ timeout: 5000 });
    });

    test('clicking Next twice reaches step 3 (Items)', async ({ page }) => {
        await page.goto('/admin/order/new');
        await page.getByRole('button', { name: /next/i }).click();
        await page.getByRole('button', { name: /next/i }).click();
        // Step 3: RepeaterField for order items
        await expect(page.getByText(/item|product|qty|quantity/i).first()).toBeVisible({ timeout: 6000 });
    });

    test('step 3 shows Create/Save button instead of Next', async ({ page }) => {
        await page.goto('/admin/order/new');
        await page.getByRole('button', { name: /next/i }).click();
        await page.getByRole('button', { name: /next/i }).click();
        // Final step: no "Next" — only Save/Create
        await expect(page.getByRole('button', { name: /create|save/i }).first()).toBeVisible({ timeout: 6000 });
        await expect(page.getByRole('button', { name: /^next$/i })).toHaveCount(0);
    });

    test('step 3 Add Item button renders in the repeater', async ({ page }) => {
        await page.goto('/admin/order/new');
        await page.getByRole('button', { name: /next/i }).click();
        await page.getByRole('button', { name: /next/i }).click();
        // RepeaterField has allowAdd() — "Add" button visible
        await expect(page.getByRole('button', { name: /add/i }).first()).toBeVisible({ timeout: 6000 });
    });

    test('clicking Back on step 3 returns to step 2', async ({ page }) => {
        await page.goto('/admin/order/new');
        await page.getByRole('button', { name: /next/i }).click();
        await page.getByRole('button', { name: /next/i }).click();
        await page.getByRole('button', { name: /back|previous/i }).click();
        // Back on step 2: Information content
        await expect(page.getByText(/information|date|order date/i).first()).toBeVisible({ timeout: 5000 });
    });

    test('navigating forward then backward preserves step 1 content', async ({ page }) => {
        await page.goto('/admin/order/new');
        // Advance to step 3 then back to step 1
        await page.getByRole('button', { name: /next/i }).click();
        await page.getByRole('button', { name: /next/i }).click();
        await page.getByRole('button', { name: /back|previous/i }).click();
        await page.getByRole('button', { name: /back|previous/i }).click();
        // Step 1 fields visible again
        await expect(page.getByText(/customer/i).first()).toBeVisible({ timeout: 5000 });
        await expect(page.getByText(/status/i).first()).toBeVisible({ timeout: 5000 });
    });
});
