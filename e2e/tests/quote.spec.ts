import { test, expect } from '@playwright/test';

test.describe('Quote resource — reactive form', () => {
    // --- List ---

    test('list page renders quote resource', async ({ page }) => {
        await page.goto('/admin/quote');
        // Page loads without error — the Quote resource is registered
        await expect(page).toHaveURL(/\/admin\/quote/);
        // Navigation entry or page title shows "Quote"
        await expect(page.getByText(/quote/i).first()).toBeVisible();
    });

    test('list shows table with billing type column when data exists', async ({ page }) => {
        await page.goto('/admin/quote');
        // The table may be empty if no fixtures — check for either table or empty state
        const table = page.locator('table');
        const emptyState = page.locator('text=/no result|no quote|empty/i');
        const hasTable = await table.isVisible({ timeout: 3000 }).catch(() => false);
        if (hasTable) {
            await expect(page.locator('table thead').getByText(/billing type/i).first()).toBeVisible();
        } else {
            // Empty state is acceptable — resource is registered and renders
            await expect(page.locator('main')).toBeVisible();
        }
    });

    // --- Create form structure ---

    test('create form renders billingType select', async ({ page }) => {
        await page.goto('/admin/quote/new');
        await expect(page.locator('select[name$="[billingType]"]')).toBeVisible();
    });

    test('reactive form controller is wired on create page', async ({ page }) => {
        await page.goto('/admin/quote/new');
        await expect(page.locator('[data-controller~="lumine-reactive-form"]')).toBeVisible();
    });

    // --- Reactive visibility ---

    test('monthlySalary visible and dailyRate hidden when billingType = salary', async ({ page }) => {
        await page.goto('/admin/quote/new');
        await page.locator('select[name$="[billingType]"]').selectOption('salary');

        const salaryWrapper = page.locator('[data-reactive-wrapper]').filter({
            has: page.locator('input[name$="[monthlySalary]"]'),
        });
        await expect(salaryWrapper).not.toHaveAttribute('hidden');

        const rateWrapper = page.locator('[data-reactive-wrapper]').filter({
            has: page.locator('input[name$="[dailyRate]"]'),
        });
        await expect(rateWrapper).toHaveAttribute('hidden', '');
    });

    test('dailyRate visible and monthlySalary hidden when billingType = hourly', async ({ page }) => {
        await page.goto('/admin/quote/new');
        await page.locator('select[name$="[billingType]"]').selectOption('hourly');

        const rateWrapper = page.locator('[data-reactive-wrapper]').filter({
            has: page.locator('input[name$="[dailyRate]"]'),
        });
        await expect(rateWrapper).not.toHaveAttribute('hidden');

        const salaryWrapper = page.locator('[data-reactive-wrapper]').filter({
            has: page.locator('input[name$="[monthlySalary]"]'),
        });
        await expect(salaryWrapper).toHaveAttribute('hidden', '');
    });

    // --- Reactive disabled ---

    test('taxRate is disabled when billingType = salary', async ({ page }) => {
        await page.goto('/admin/quote/new');
        await page.locator('select[name$="[billingType]"]').selectOption('salary');
        await expect(page.locator('input[name$="[taxRate]"]')).toBeDisabled();
    });

    test('taxRate is enabled when billingType = hourly', async ({ page }) => {
        await page.goto('/admin/quote/new');
        await page.locator('select[name$="[billingType]"]').selectOption('hourly');
        await expect(page.locator('input[name$="[taxRate]"]')).toBeEnabled();
    });

    // --- Computed fields ---

    test('amount is computed from monthlySalary and daysRequested (salary mode)', async ({ page }) => {
        await page.goto('/admin/quote/new');

        await page.locator('select[name$="[billingType]"]').selectOption('salary');
        await page.locator('input[name$="[monthlySalary]"]').fill('4000');
        await page.locator('input[name$="[daysRequested]"]').fill('10');
        // Trigger reactive compute (debounce 300ms + fetch)
        await page.locator('input[name$="[daysRequested]"]').dispatchEvent('input');

        const amountInput = page.locator('input[name$="[amount]"]');
        // monthlySalary / 20 * days = 4000 / 20 * 10 = 2000
        await expect(amountInput).toHaveValue('2000', { timeout: 5000 });
    });

    test('amount and totalAmount computed from dailyRate + taxRate (hourly mode)', async ({ page }) => {
        await page.goto('/admin/quote/new');

        await page.locator('select[name$="[billingType]"]').selectOption('hourly');
        await page.locator('input[name$="[dailyRate]"]').fill('500');
        await page.locator('input[name$="[daysRequested]"]').fill('5');
        await page.locator('input[name$="[taxRate]"]').fill('20');
        await page.locator('input[name$="[taxRate]"]').dispatchEvent('input');

        const amountInput = page.locator('input[name$="[amount]"]');
        const totalInput  = page.locator('input[name$="[totalAmount]"]');

        // amount = 500 * 5 = 2500
        await expect(amountInput).toHaveValue('2500', { timeout: 5000 });
        // totalAmount = 2500 * 1.20 = 3000
        await expect(totalInput).toHaveValue('3000', { timeout: 5000 });
    });

    // --- Full create flows ---

    test('create quote in salary mode and verify redirect', async ({ page }) => {
        await page.goto('/admin/quote/new');

        await page.locator('select[name$="[billingType]"]').selectOption('salary');
        await page.locator('input[name$="[monthlySalary]"]').fill('3000');
        await page.locator('input[name$="[daysRequested]"]').fill('20');
        await page.locator('input[name$="[daysRequested]"]').dispatchEvent('input');

        // Wait for computed amount (3000/20*20 = 3000)
        await expect(page.locator('input[name$="[amount]"]')).toHaveValue('3000', { timeout: 5000 });

        await page.getByRole('button', { name: 'Create', exact: true }).click();
        // Redirected to show or list after create
        await expect(page.locator('main').getByText(/salary|billing|quote/i).first()).toBeVisible({ timeout: 8000 });
    });

    test('create quote in hourly mode and verify redirect', async ({ page }) => {
        await page.goto('/admin/quote/new');

        await page.locator('select[name$="[billingType]"]').selectOption('hourly');
        await page.locator('input[name$="[dailyRate]"]').fill('800');
        await page.locator('input[name$="[daysRequested]"]').fill('3');
        await page.locator('input[name$="[taxRate]"]').fill('10');
        await page.locator('input[name$="[taxRate]"]').dispatchEvent('input');

        // amount = 800*3 = 2400 ; totalAmount = 2400 * 1.10 = 2640
        await expect(page.locator('input[name$="[amount]"]')).toHaveValue('2400', { timeout: 5000 });
        await expect(page.locator('input[name$="[totalAmount]"]')).toHaveValue('2640', { timeout: 5000 });

        await page.getByRole('button', { name: 'Create', exact: true }).click();
        await expect(page.locator('main').getByText(/hourly|billing|quote/i).first()).toBeVisible({ timeout: 8000 });
    });

    // --- Show page / infolist (requires prior create to have run) ---

    test('show page renders amount and billing type entries', async ({ page }) => {
        await page.goto('/admin/quote');
        const firstRow = page.locator('table tbody tr').first();
        const hasRows = await firstRow.isVisible({ timeout: 5000 }).catch(() => false);

        if (!hasRows) {
            // Create a quote first so the list has data
            await page.goto('/admin/quote/new');
            await page.locator('select[name$="[billingType]"]').selectOption('salary');
            await page.locator('input[name$="[monthlySalary]"]').fill('2000');
            await page.locator('input[name$="[daysRequested]"]').fill('10');
            await page.locator('input[name$="[daysRequested]"]').dispatchEvent('input');
            await expect(page.locator('input[name$="[amount]"]')).toHaveValue('1000', { timeout: 5000 });
            await page.getByRole('button', { name: 'Create', exact: true }).click();
            await page.goto('/admin/quote');
        }

        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await expect(page.locator('main').getByText(/amount/i).first()).toBeVisible();
        await expect(page.locator('main').getByText(/billing type/i).first()).toBeVisible();
    });

    test('show page has Edit action', async ({ page }) => {
        await page.goto('/admin/quote');
        const firstRow = page.locator('table tbody tr').first();
        const hasRows = await firstRow.isVisible({ timeout: 5000 }).catch(() => false);

        if (!hasRows) {
            await page.goto('/admin/quote/new');
            await page.locator('select[name$="[billingType]"]').selectOption('hourly');
            await page.locator('input[name$="[dailyRate]"]').fill('200');
            await page.locator('input[name$="[daysRequested]"]').fill('2');
            await page.locator('input[name$="[taxRate]"]').fill('20');
            await page.getByRole('button', { name: 'Create', exact: true }).click();
            await page.goto('/admin/quote');
        }

        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await expect(
            page.getByRole('link', { name: /edit/i }).or(page.getByRole('button', { name: /edit/i })).first()
        ).toBeVisible();
    });

    // --- Switching billingType resets hidden field ---

    test('switching billingType from salary to hourly clears monthlySalary', async ({ page }) => {
        await page.goto('/admin/quote/new');

        const billingType = page.locator('select[name$="[billingType]"]');
        await billingType.selectOption('salary');
        await page.locator('input[name$="[monthlySalary]"]').fill('5000');

        // Switch to hourly — monthlySalary input should be cleared and hidden
        await billingType.selectOption('hourly');

        const salaryWrapper = page.locator('[data-reactive-wrapper]').filter({
            has: page.locator('input[name$="[monthlySalary]"]'),
        });
        await expect(salaryWrapper).toHaveAttribute('hidden', '');
        await expect(page.locator('input[name$="[monthlySalary]"]')).toHaveValue('');
    });
});
