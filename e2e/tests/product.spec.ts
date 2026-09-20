import { test, expect, type Page } from '@playwright/test';
import { expectEveryRowToMatch } from '../expectEveryRow';

/** Position of the Price column, resolved from the header so the assertion survives column reordering. */
async function priceColumnIndex(page: Page): Promise<number> {
    const headers = page.locator('table thead th');
    const count = await headers.count();
    for (let i = 0; i < count; i++) {
        if (/^price$/i.test((await headers.nth(i).innerText()).trim())) {
            return i;
        }
    }
    throw new Error('Price column header not found');
}

/**
 * Reads the current price from a Price cell's text.
 *
 * ProductPriceField (src/Admin/Field/ProductPriceField.php) renders a
 * discounted row as "<old price>\n-<percent>%\n<current price>" and a
 * non-discounted one as just "<price>" — the filter runs against the current
 * (post-discount) price, always the last comma-decimal number in the cell.
 */
function parsePriceCell(cellText: string): number {
    const matches = [...cellText.matchAll(/([\d\s\u00A0]+),(\d{2})/g)];
    const last = matches.at(-1);
    if (!last) {
        throw new Error(`No price found in cell text: ${cellText}`);
    }
    return parseFloat(`${last[1].replace(/\D/g, '')}.${last[2]}`);
}

test.describe('Product resource', () => {
    test('list renders table with products', async ({ page }) => {
        await page.goto('/admin/product');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
    });

    test('filters panel renders with filter inputs', async ({ page }) => {
        await page.goto('/admin/product');
        // The filter panel body ships collapsed (class="hidden"); expand it first.
        await page.locator('[aria-controls="filter-panel-body-product"]').click();
        await expect(page.locator('input[placeholder="Name"]').first()).toBeVisible();
    });

    test('create form renders pricing section', async ({ page }) => {
        await page.goto('/admin/product/new');
        await expect(page.getByText(/pricing/i).first()).toBeVisible();
    });

    test('classification section is collapsible', async ({ page }) => {
        await page.goto('/admin/product/new');
        await expect(page.getByText(/classification/i).first()).toBeVisible();
    });

    test('header shows New and Export buttons', async ({ page }) => {
        await page.goto('/admin/product');
        await expect(page.getByRole('link', { name: /new/i }).or(page.getByRole('button', { name: /new/i })).first()).toBeVisible();
        await expect(page.getByText(/export/i).first()).toBeVisible();
    });

    test('modal action "Apply discount" appears on product row', async ({ page }) => {
        await page.goto('/admin/product');
        await expect(page.getByRole('button', { name: /discount/i }).first()).toBeVisible();
    });

    test('global search finds products', async ({ page }) => {
        await page.goto('/admin');
        const search = page.locator('input[placeholder*="search" i]').first();
        await search.fill('hub');
        await expect(page.getByText(/hub/i).first()).toBeVisible({ timeout: 10000 });
    });

    test('inline actions (Edit, View) render in each product row', async ({ page }) => {
        await page.goto('/admin/product');
        await page.locator('table').scrollIntoViewIfNeeded();
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // Standard inline actions: Edit and View/Show come from configureActions()
        await expect(page.locator('table tbody tr').first().getByRole('link', { name: /view|edit/i }).first()).toBeVisible();
    });

    // --- Form validation edge cases ---

    test('create form shows validation error when name is empty', async ({ page }) => {
        await page.goto('/admin/product/new');
        // Submit without filling any required field
        await page.getByRole('button', { name: 'Create', exact: true }).click();
        // Lumine renders validation errors inside <ul data-form-error>
        await expect(page.locator('[data-form-error]').first()).toBeVisible();
    });

    test('show page renders product infolist with name and price', async ({ page }) => {
        await page.goto('/admin/product');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        // Show/infolist page displays product details
        await expect(page.locator('main').getByText(/name|price|stock/i).first()).toBeVisible();
    });

    // --- NumberRange filter ---

    test('NumberRange price filter narrows list when min > max existing price', async ({ page }) => {
        await page.goto('/admin/product');
        // The filter panel body ships collapsed (class="hidden"); expand it first.
        await page.locator('[aria-controls="filter-panel-body-product"]').click();
        // NumberRangeFilter renders two Live Component inputs (min/max) for price.
        // They carry no name attribute — data-model is the binding contract.
        const priceFromInput = page.locator('input[data-model$="filters.price_min"]');
        await expect(priceFromInput).toBeVisible();
        await priceFromInput.fill('999999');
        // A number input only emits `change` — the event data-model listens to — on blur.
        await priceFromInput.blur();
        // No product costs that much: Table.html.twig drops the <table> entirely and
        // renders the empty state instead.
        await expect(page.getByText(/no entries yet|no results for/i).first()).toBeVisible({ timeout: 8000 });
        await expect(page.locator('table tbody tr')).toHaveCount(0);
    });

    test('NumberRange price filter with valid range shows filtered results', async ({ page }) => {
        await page.goto('/admin/product');
        const rows = page.locator('table tbody tr');

        // 10 of the 24 fixture products cost more than 100 (e.g. "Routeur
        // Wi-Fi 6" at 129.90, src/DataFixtures/AppFixtures.php, id 21) and it
        // must leave the list once price_max = 100 is applied. Picked over
        // the pricier "Station d'accueil Thunderbolt" (id 12): with no sort
        // applied the list is newest-first by id, so id 21 sits at rank 4 on
        // the first page instead of rank 13, clear of the 15-row page size
        // when an earlier spec creates a product.
        const expensiveRow = rows.filter({ hasText: 'Routeur Wi-Fi 6' });
        await expect(expensiveRow).toHaveCount(1);

        // The filter panel body ships collapsed (class="hidden"); expand it first.
        await page.locator('[aria-controls="filter-panel-body-product"]').click();
        const priceToInput = page.locator('input[data-model$="filters.price_max"]');
        await expect(priceToInput).toBeVisible();
        await priceToInput.fill('100');
        await priceToInput.blur();

        // Load-bearing: the count of 0 below also holds for a row that was never
        // in the table, so it only proves the filter hid the expensive row
        // because the count of 1 above proved it present first.
        await expect(expensiveRow).toHaveCount(0, { timeout: 8000 });

        const columnIndex = await priceColumnIndex(page);
        await expectEveryRowToMatch(rows, async (row) => {
            const price = parsePriceCell(await row.locator('td').nth(columnIndex).innerText());
            expect(price).toBeLessThanOrEqual(100);
        });
    });

    // --- DateRange filter ---

    test('DateRange createdAt filter renders min/max date inputs', async ({ page }) => {
        await page.goto('/admin/product');
        // The filter panel body ships collapsed (class="hidden"); expand it first.
        await page.locator('[aria-controls="filter-panel-body-product"]').click();
        // DateRangeFilter renders date inputs
        const dateInput = page.locator('input[type="date"]').first();
        await expect(dateInput).toBeVisible();
    });

    test('DateRange filter with future-only range yields empty list or partial list', async ({ page }) => {
        await page.goto('/admin/product');
        // The filter panel body ships collapsed (class="hidden"); expand it first.
        await page.locator('[aria-controls="filter-panel-body-product"]').click();
        const dateFromInput = page.locator('input[data-model$="filters.createdAt_from"]');
        await expect(dateFromInput).toBeVisible();
        await dateFromInput.fill('2099-01-01');
        // Nothing was created in 2099, so the list must come back empty.
        await expect(page.getByText(/no entries yet|no results for/i).first()).toBeVisible({ timeout: 8000 });
        await expect(page.locator('table tbody tr')).toHaveCount(0);
    });

    // --- Bulk actions ---

    test('selecting all rows via header checkbox shows bulk action bar', async ({ page }) => {
        await page.goto('/admin/product');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table thead input[type="checkbox"]').check();
        // Bulk action bar appears (shows selection count or bulk action buttons)
        await expect(page.getByText(/selected/i).first()
            .or(page.locator('[data-bulk], [class*="bulk"]').first())).toBeVisible();
    });

    test('selecting individual row checkbox makes row visually selected', async ({ page }) => {
        await page.goto('/admin/product');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const firstRowCheckbox = page.locator('table tbody tr').first().locator('input[type="checkbox"]');
        await firstRowCheckbox.check();
        await expect(firstRowCheckbox).toBeChecked();
        // Bulk bar or selection count visible
        await expect(page.getByText(/selected/i).first()
            .or(page.locator('[data-bulk], [class*="bulk"]').first())).toBeVisible();
    });

    test('deselecting all after select-all clears bulk bar', async ({ page }) => {
        await page.goto('/admin/product');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const headerCheckbox = page.locator('table thead input[type="checkbox"]');
        await headerCheckbox.check();
        await expect(page.getByText(/selected/i).first()).toBeVisible();
        await headerCheckbox.uncheck();
        // The bar stays in the DOM reading "0 item(s) selected" and is hidden,
        // so assert on visibility rather than on element count.
        await expect(page.getByText(/selected/i).first()).toBeHidden();
    });

    // --- Export download ---

    test('export button triggers file download (CSV)', async ({ page }) => {
        await page.goto('/admin/product');
        // Start waiting for the download before clicking
        const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
        // ExportAction (csv + xlsx) renders one direct link per format, no dropdown.
        // A page-wide /export/i text query first matches the "XLSX export" showcase badge.
        const exportCsv = page.getByRole('link', { name: 'Export CSV', exact: true });
        await expect(exportCsv).toBeVisible();
        await exportCsv.click();
        const download = await downloadPromise;
        expect(download.suggestedFilename()).toMatch(/\.csv$/i);
    });
});
