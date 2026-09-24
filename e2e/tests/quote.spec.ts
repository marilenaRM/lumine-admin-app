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

    test('list shows table with billing type column', async ({ page }) => {
        await page.goto('/admin/quote');
        // AppFixtures persists two quotes and no spec deletes one, so the list renders
        // its table (an empty list renders a message instead, with no <table>)
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await expect(page.locator('table thead').getByText(/billing type/i).first()).toBeVisible();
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
        await expect(amountInput).toHaveValue('2000.00', { timeout: 5000 });
    });

    test('amount rounds to the nearest cent instead of drifting (salary mode)', async ({ page }) => {
        await page.goto('/admin/quote/new');

        await page.locator('select[name$="[billingType]"]').selectOption('salary');
        const amountInput = page.locator('input[name$="[amount]"]');

        await page.locator('input[name$="[monthlySalary]"]').fill('2999.99');
        await page.locator('input[name$="[daysRequested]"]').fill('3');
        await page.locator('input[name$="[daysRequested]"]').dispatchEvent('input');

        // monthlySalary / 20 * days = 2999.99 / 20 * 3 = 449.9985, which must round
        // to the nearest cent (450.00). Before the fix, the reactive preview showed
        // the raw float artifact 449.9984999999999 verbatim.
        await expect(amountInput).toHaveValue('450.00', { timeout: 5000 });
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
        await expect(amountInput).toHaveValue('2500.00', { timeout: 5000 });
        // totalAmount = 2500 * 1.20 = 3000
        await expect(totalInput).toHaveValue('3000.00', { timeout: 5000 });
    });

    // --- Full create flows ---

    test('create quote in salary mode and verify redirect', async ({ page }) => {
        await page.goto('/admin/quote/new');

        await page.locator('select[name$="[billingType]"]').selectOption('salary');
        await page.locator('input[name$="[monthlySalary]"]').fill('3000');
        await page.locator('input[name$="[daysRequested]"]').fill('20');
        await page.locator('input[name$="[daysRequested]"]').dispatchEvent('input');

        // Wait for computed amount (3000/20*20 = 3000)
        await expect(page.locator('input[name$="[amount]"]')).toHaveValue('3000.00', { timeout: 5000 });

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
        await expect(page.locator('input[name$="[amount]"]')).toHaveValue('2400.00', { timeout: 5000 });
        await expect(page.locator('input[name$="[totalAmount]"]')).toHaveValue('2640.00', { timeout: 5000 });

        await page.getByRole('button', { name: 'Create', exact: true }).click();
        await expect(page.locator('main').getByText(/hourly|billing|quote/i).first()).toBeVisible({ timeout: 8000 });
    });

    // --- Show page / infolist (fixture quotes: AppFixtures persists two, no spec deletes one) ---

    test('show page renders amount and billing type entries', async ({ page }) => {
        await page.goto('/admin/quote');
        const firstRow = page.locator('table tbody tr').first();
        await expect(firstRow).toBeVisible();

        await firstRow.getByRole('link', { name: /view/i }).first().click();
        // The list's column headers read "Amount" and "Billing type" too: assert on
        // the infolist terms, which only the show page renders
        await expect(page.locator('main dt').getByText('Amount', { exact: true })).toBeVisible();
        await expect(page.locator('main dt').getByText('Billing type', { exact: true })).toBeVisible();
    });

    test('show page has Edit action', async ({ page }) => {
        await page.goto('/admin/quote');
        const firstRow = page.locator('table tbody tr').first();
        await expect(firstRow).toBeVisible();
        const viewLink = firstRow.getByRole('link', { name: /view/i }).first();
        const showUrl = await viewLink.getAttribute('href');
        expect(showUrl).toMatch(/^\/admin\/quote\/\d+$/);

        await viewLink.click();
        // The show page's Edit action redirects back to the record, whereas the
        // list's row Edit links redirect to the list
        const editAction = page.locator('main').getByRole('link', { name: /^edit$/i })
            .and(page.locator(`[href="${showUrl}/edit?_redirect=${showUrl}"]`));
        await expect(editAction).toBeVisible();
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
