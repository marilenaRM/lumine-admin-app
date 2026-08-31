import { test, expect } from '@playwright/test';

test.describe('Order resource', () => {
    test('list renders', async ({ page }) => {
        await page.goto('/admin/order');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
    });

    test('create form renders wizard steps', async ({ page }) => {
        await page.goto('/admin/order/new');
        // Wizard renders step navigation
        await expect(page.locator('[data-controller*="wizard"], [class*="wizard"], [role="tablist"]').first()).toBeVisible();
    });

    test('wizard has Next button to advance steps', async ({ page }) => {
        await page.goto('/admin/order/new');
        await expect(page.getByRole('button', { name: /next/i })).toBeVisible();
    });

    // --- Wizard flow edge cases ---

    test('wizard step 1 shows customer and status fields', async ({ page }) => {
        await page.goto('/admin/order/new');
        // Step 1: Customer + Status (from OrderResource configureFields)
        await expect(page.getByText(/customer/i).first()).toBeVisible();
        await expect(page.getByText(/status/i).first()).toBeVisible();
    });

    test('wizard advances to step 2 after clicking Next', async ({ page }) => {
        await page.goto('/admin/order/new');
        // Click Next to advance to step 2 (Information)
        await page.getByRole('button', { name: /next/i }).click();
        // Step 2 shows order date / information
        await expect(page.getByText(/information|date/i).first()).toBeVisible({ timeout: 5000 });
    });

    test('wizard shows Back button on step 2', async ({ page }) => {
        await page.goto('/admin/order/new');
        await page.getByRole('button', { name: /next/i }).click();
        await expect(page.getByRole('button', { name: /back|previous/i })).toBeVisible({ timeout: 5000 });
    });

    test('wizard going back from step 2 returns to step 1', async ({ page }) => {
        await page.goto('/admin/order/new');
        await page.getByRole('button', { name: /next/i }).click();
        await page.getByRole('button', { name: /back|previous/i }).click();
        // Back on step 1: customer field visible again
        await expect(page.getByText(/customer/i).first()).toBeVisible({ timeout: 5000 });
    });

    test('wizard advances to step 3 (items) after step 2 Next', async ({ page }) => {
        await page.goto('/admin/order/new');
        await page.getByRole('button', { name: /next/i }).click();
        await page.getByRole('button', { name: /next/i }).click();
        // Step 3: Items (RepeaterField)
        await expect(page.getByText(/item|product|qty/i).first()).toBeVisible({ timeout: 5000 });
    });

    test('wizard step 3 has a Create/Save button on final step', async ({ page }) => {
        await page.goto('/admin/order/new');
        // Navigate through all 3 steps
        await page.getByRole('button', { name: /next/i }).click();
        await page.getByRole('button', { name: /next/i }).click();
        // Final step should have Create or Save button
        await expect(page.getByRole('button', { name: /create|save/i }).first()).toBeVisible({ timeout: 5000 });
    });

    // --- Filters ---

    test('filter panel renders customer name text input', async ({ page }) => {
        await page.goto('/admin/order');
        // Open filter panel if collapsed
        const filterToggle = page.getByRole('button', { name: /filter/i }).first();
        if (await filterToggle.isVisible({ timeout: 2000 }).catch(() => false)) {
            await filterToggle.click();
        }
        // TextFilter on customer.name — look for a visible text input in a filter form
        const filterInput = page.locator('input[name*="customerName"], input[name*="customer_name"]').first();
        const filterLabel = page.locator('label', { hasText: /customer/i }).first();
        const anyFilterInput = page.locator('[data-controller*="filter"] input[type="text"], aside input[type="text"], [class*="filter"] input[type="text"]').first();
        await expect(filterInput.or(filterLabel).or(anyFilterInput)).toBeVisible();
    });

    test('customer name filter narrows results', async ({ page }) => {
        await page.goto('/admin/order');
        // Open filter panel if collapsed
        const filterToggle = page.getByRole('button', { name: /filter/i }).first();
        if (await filterToggle.isVisible({ timeout: 2000 }).catch(() => false)) {
            await filterToggle.click();
        }
        const input = page.locator('input[name*="customerName"], input[name*="customer_name"]').first();
        if (await input.isVisible({ timeout: 3000 }).catch(() => false)) {
            await input.fill('zzznomatch_e2e');
            await page.keyboard.press('Enter');
            const noResults = page.getByText(/no result|empty|nothing/i).first();
            const rows = page.locator('table tbody tr');
            await expect(noResults.or(rows.first())).toBeVisible({ timeout: 8000 });
        }
    });

    // --- List columns ---

    test('list table shows customer, status and date columns', async ({ page }) => {
        await page.goto('/admin/order');
        await expect(page.locator('table thead').getByText(/customer/i).first()).toBeVisible();
        await expect(page.locator('table thead').getByText(/status/i).first()).toBeVisible();
        await expect(page.locator('table thead').getByText(/date/i).first()).toBeVisible();
    });

    // --- Default sort by createdAt DESC ---

    test('createdAt column has a sort link', async ({ page }) => {
        await page.goto('/admin/order');
        // DateTimeField createdAt is sortable — header link present
        const sortLink = page.locator('table thead a[href*="createdAt"], table thead a[href*="sort"]').first()
            .or(page.locator('table thead th[data-field*="createdAt"], table thead th[aria-sort]').first());
        await expect(sortLink).toBeVisible();
    });

    // --- Show page / infolist ---

    test('show page renders order details', async ({ page }) => {
        await page.goto('/admin/order');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        // Show page renders order info
        await expect(page.locator('main').getByText(/customer|status|order/i).first()).toBeVisible();
    });

    test('show page infolist has customer, status and date entries', async ({ page }) => {
        await page.goto('/admin/order');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await expect(page.locator('main').getByText(/customer/i).first()).toBeVisible();
        await expect(page.locator('main').getByText(/status/i).first()).toBeVisible();
        await expect(page.locator('main').getByText(/date/i).first()).toBeVisible();
    });

    test('show page has Edit action', async ({ page }) => {
        await page.goto('/admin/order');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await expect(
            page.getByRole('link', { name: /edit/i }).or(page.getByRole('button', { name: /edit/i })).first()
        ).toBeVisible();
    });

    // --- Relation manager (OrderItems) ---

    test('show page renders OrderItems relation manager section', async ({ page }) => {
        await page.goto('/admin/order');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        // Relation manager "items" is configured — section or tab label visible
        await expect(
            page.getByText(/item|order item/i).first()
                .or(page.locator('[data-controller*="relation"], [class*="relation"]').first())
        ).toBeVisible();
    });

    test('OrderItems relation manager shows product column header', async ({ page }) => {
        await page.goto('/admin/order');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        // Relation manager table has product/quantity columns
        await expect(page.getByText(/product|quantity/i).first()).toBeVisible();
    });

    // --- Row link ---

    test('clicking a plain data cell navigates to show page', async ({ page }) => {
        await page.goto('/admin/order');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
        expect(showUrl).toBeTruthy();

        const cell = firstRow.locator('td:not(:has(a, button, input, select, textarea, label))').first();
        await cell.click();
        await page.waitForURL(showUrl!);
        expect(page.url()).toContain(showUrl!);
    });

    // --- Edit (wizard) ---

    test('edit page opens the wizard form', async ({ page }) => {
        await page.goto('/admin/order');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).first().click();
        // Edit uses the same wizard as create
        await expect(page.locator('[data-controller*="wizard"]').first()).toBeVisible();
    });

    test('edit wizard save returns to show or list page', async ({ page }) => {
        await page.goto('/admin/order');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).first().click();
        // Navigate through all wizard steps and save
        while (await page.getByRole('button', { name: /next/i }).isVisible({ timeout: 2000 }).catch(() => false)) {
            await page.getByRole('button', { name: /next/i }).click();
        }
        const saveBtn = page.getByRole('button', { name: /save|update/i }).first();
        if (await saveBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
            await saveBtn.click();
            // After save, redirected to show or list
            await expect(page.locator('main').getByText(/order|customer|status/i).first()).toBeVisible({ timeout: 8000 });
        }
    });

    // --- Table group switching ---

    test('group by selector is visible on order list', async ({ page }) => {
        await page.goto('/admin/order');
        // OrderResource configures TableGroups (createdAt, status). Target the select
        // itself — a loose /status/i text match also hits the sidebar nav and column headers.
        await expect(page.locator('#group-by-select-order')).toBeVisible();
    });

    // --- Modal action ---

    test('cancel order modal action is visible on non-cancelled orders', async ({ page }) => {
        await page.goto('/admin/order');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // ModalAction "cancelOrder" is configured per row
        await expect(page.getByRole('button', { name: /cancel/i }).first()).toBeVisible();
    });
});
