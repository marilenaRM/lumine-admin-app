import { test, expect, type Locator, type Page } from '@playwright/test';

/**
 * BKL-319 — enum labels are translated.
 *
 * OrderStatus, ArticleStatus, MediaType and LeaveStatus implement
 * TranslatableInterface: the bundle renders their `trans()` wherever it shows
 * an enum case (list and detail values, table widgets, group headers, filter
 * options), and AppDashboard translates the labels of its two status charts
 * itself. Before, `label()` returned hard-coded French for the first three
 * ("En attente", "Brouillon", "Vidéo") and hard-coded English for LeaveStatus,
 * whatever the locale. So on Order, Article and Media it is the English
 * assertions that tell the change apart; on LeaveStatus, only the French one.
 *
 * Lists sort id DESC, 15 per page, and other specs add rows: every list test
 * narrows the list (tab scope or live search) before reading a row.
 *
 * BKL-335: the stock and user-role pie charts hard-coded their slice labels
 * ("En stock", "Admin"...) in both locales; AppDashboard now translates them like
 * its status charts. English tells the stock chart apart, French the user-role one.
 */

const ORDER_STATUSES_EN = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

/**
 * The resource list's own table. Its rows carry `id="row-{id}"`; the tables a
 * row may nest (the order's items column) do not.
 */
function listTable(page: Page): Locator {
    return page.locator('main table').filter({ has: page.locator('tbody tr[id^="row-"]') });
}

/** Position of the column whose header matches, so the tests survive column reordering. */
async function columnIndex(table: Locator, header: RegExp): Promise<number> {
    const headers = table.locator(':scope > thead > tr > th');
    await expect(headers.first()).toBeAttached();
    const count = await headers.count();
    for (let i = 0; i < count; i++) {
        // textContent, not innerText: the header is CSS-uppercased, and a sortable
        // one also carries its sort arrow after the label.
        if (header.test(((await headers.nth(i).textContent()) ?? '').trim())) {
            return i;
        }
    }

    return -1;
}

/** Every row's cell in the list column headed `header`, once the list has rendered. */
async function listColumnCells(page: Page, header: RegExp): Promise<Locator> {
    const table = listTable(page);
    const rows = table.locator('tbody tr[id^="row-"]');
    await expect(rows.first()).toBeVisible();
    const index = await columnIndex(table, header);
    expect(index, `no column headed ${header} in the list`).toBeGreaterThanOrEqual(0);

    return rows.locator(`:scope > td:nth-child(${index + 1})`);
}

async function expectEveryCellToRead(cells: Locator, label: string | RegExp): Promise<void> {
    const all = await cells.all();
    expect(all.length).toBeGreaterThan(0);
    for (const cell of all) {
        await expect(cell).toHaveText(label);
    }
}

/**
 * Slice labels of the dashboard pie chart titled `title`: a pie chart carries no
 * dataset label, so it is found by its widget title. Parsed rather than compared
 * as a string: Twig's json_encode escapes non-ASCII characters.
 */
async function pieChartLabels(page: Page, title: string): Promise<string[]> {
    const canvas = page.locator(`main p:text-is("${title}") + canvas`);
    await expect(canvas).toBeAttached();

    return JSON.parse((await canvas.getAttribute('data-chart-labels-value')) ?? 'null') as string[];
}

test.describe('Enum labels (BKL-319)', () => {
    test('order list: a pending row\'s status badge reads "Pending"', async ({ page }) => {
        await page.goto('/admin/order?tab=pending');
        await expectEveryCellToRead(await listColumnCells(page, /^status\b/i), 'Pending');
    });

    test('order list grouped by status: the pending group header reads "Pending"', async ({ page }) => {
        // The pending scope keeps the pending group on page 1: grouped by status
        // ascending, the cancelled, confirmed and delivered groups come first.
        await page.goto('/admin/order?tab=pending');
        const table = listTable(page);
        await expect(table.locator('tbody tr[id^="row-"]').first()).toBeVisible();
        await expect(table.locator('tbody tr[data-lumine-group-key]')).toHaveCount(0);

        // groupBy is a LiveProp bound on change: the group header rows only exist
        // once the re-render has landed, so the assertion waits on that state.
        await page.locator('#group-by-select-order').selectOption('status');
        await expect(table.locator('tbody tr[data-lumine-group-key="pending"]')).toHaveText('Pending');
    });

    test('order show page: the status value of a pending order reads "Pending"', async ({ page }) => {
        await page.goto('/admin/order?tab=pending');
        const showUrl = await listTable(page).locator('tbody tr[id^="row-"]').first()
            .getAttribute('data-lumine-row-link-url-value');
        expect(showUrl, 'pending order row has no show URL').toBeTruthy();

        await page.goto(showUrl!);
        await expect(page.locator('main dt:text-is("Status") + dd')).toHaveText('Pending');
    });

    test('dashboard filter: the order status options read the English labels', async ({ page }) => {
        await page.goto('/admin');
        const statusFilter = page.locator('main select[name="df[order_status]"]');
        await expect(statusFilter.locator('option[value="pending"]')).toHaveText('Pending');
        await expect(statusFilter.locator('option:not([value=""])')).toHaveText(ORDER_STATUSES_EN);
    });

    test('dashboard orders-by-status chart: labels are the English labels in case order', async ({ page }) => {
        await page.goto('/admin');
        // Case order matters: the chart's five colours are positional.
        await expect(page.locator('main canvas[data-chart-dataset-label-value="Orders by status"]'))
            .toHaveAttribute('data-chart-labels-value', JSON.stringify(ORDER_STATUSES_EN));
    });

    test('dashboard articles-by-status chart: labels are the English labels', async ({ page }) => {
        await page.goto('/admin');
        // A pie chart carries no dataset label: find it by its widget title.
        const labels = await page.locator('main p:text-is("Articles by status") + canvas')
            .getAttribute('data-chart-labels-value');
        expect(labels, 'articles-by-status chart has no labels').not.toBeNull();
        // Sorted, because the chart keeps the query's order; an exact set also rules
        // out a French label next to the English ones.
        expect((JSON.parse(labels!) as string[]).sort()).toEqual(['Archived', 'Draft', 'Published']);
    });

    test('dashboard stock and user-role charts: slice labels are the English labels (BKL-335)', async ({ page }) => {
        await page.goto('/admin');
        // Before BKL-335 this chart read "En stock" / "Hors stock" in English too.
        expect(await pieChartLabels(page, 'Products in stock')).toEqual(['In stock', 'Out of stock']);
        expect(await pieChartLabels(page, 'User Roles')).toEqual(['Admin', 'Editor', 'Viewer']);
    });

    test('dashboard recent orders widget: status cells read English labels', async ({ page }) => {
        await page.goto('/admin');
        const widgetTable = page.locator('main div:has(> div > h3:text-is("Recent orders")) table');
        const statusColumn = await columnIndex(widgetTable, /^status\b/i);
        expect(statusColumn, 'no Status column in the Recent orders widget').toBeGreaterThanOrEqual(0);

        const cells = widgetTable.locator(`tbody tr > td:nth-child(${statusColumn + 1})`);
        // RecentOrdersWidget::configureLimit()
        await expect(cells).toHaveCount(5);
        // Unlike a string, a RegExp is matched against the raw text, surrounding
        // whitespace included.
        await expectEveryCellToRead(cells, new RegExp(`^\\s*(${ORDER_STATUSES_EN.join('|')})\\s*$`));
    });

    test('article list: the status filter options read the English labels', async ({ page }) => {
        await page.goto('/admin/article');
        await expect(page.locator('main select[data-model*="filters.status"] option'))
            .toHaveText(['Draft', 'Published', 'Archived']);
    });

    test('article list: a published row\'s status badge reads "Published"', async ({ page }) => {
        await page.goto('/admin/article?tab=published');
        await expectEveryCellToRead(await listColumnCells(page, /^status\b/i), 'Published');
    });

    test('media list: the video\'s type cell reads "Video"', async ({ page }) => {
        await page.goto('/admin/media');
        const table = listTable(page);
        const rows = table.locator('tbody tr[id^="row-"]');
        await expect(rows.first()).toBeVisible();
        const nameColumn = await columnIndex(table, /^name\b/i);
        const typeColumn = await columnIndex(table, /^type\b/i);
        expect(nameColumn, 'no Name column in the media list').toBeGreaterThanOrEqual(0);
        expect(typeColumn, 'no Type column in the media list').toBeGreaterThanOrEqual(0);

        // The single remaining row is the live search's arrival signal.
        await page.locator('main input[data-model$="|q"]').fill('Tutoriel vidéo');
        await expect(rows).toHaveCount(1);
        await expect(rows.locator(`:scope > td:nth-child(${nameColumn + 1})`)).toHaveText('Tutoriel vidéo');
        // The Type cell only: the row also carries the name, whose "vidéo" would
        // match a looser row-wide assertion before the change.
        await expect(rows.locator(`:scope > td:nth-child(${typeColumn + 1})`)).toHaveText('Video');
    });

    test.describe('in French', () => {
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

        async function switchToFrench(page: Page): Promise<void> {
            await page.goto('/admin');
            const switcher = page.locator('#lumine-locale-switcher');
            await switcher.selectOption('fr');
            // The select's value flips before the form is submitted; only the page
            // rendered in French labels the EN option "Anglais".
            await expect(switcher.locator('option[value="en"]')).toContainText('Anglais');
        }

        test('order list: a pending row\'s status badge reads "En attente"', async ({ page }) => {
            await switchToFrench(page);
            await page.goto('/admin/order?tab=pending');
            await expectEveryCellToRead(await listColumnCells(page, /^statut\b/i), 'En attente');
        });

        test('dashboard filter: the pending order status option reads "En attente"', async ({ page }) => {
            await switchToFrench(page);
            await page.goto('/admin');
            await expect(page.locator('main select[name="df[order_status]"] option[value="pending"]'))
                .toHaveText('En attente');
        });

        test('leave-request list: each status reads its French label', async ({ page }) => {
            await switchToFrench(page);
            for (const [tab, label] of [['pending', 'En attente'], ['approved', 'Approuvée'], ['rejected', 'Rejetée']] as const) {
                await page.goto(`/admin/leave-request?tab=${tab}`);
                await expectEveryCellToRead(await listColumnCells(page, /^statut\b/i), label);
            }
        });

        test('dashboard stock and user-role charts: slice labels are the French labels (BKL-335)', async ({ page }) => {
            await switchToFrench(page);
            await page.goto('/admin');
            expect(await pieChartLabels(page, 'Produits en stock')).toEqual(['En stock', 'Hors stock']);
            // Before BKL-335 this chart was titled "User Roles" and read "Admin", "Editor", "Viewer" in French too.
            expect(await pieChartLabels(page, 'Rôles des utilisateurs')).toEqual(['Administrateur', 'Éditeur', 'Lecteur']);
        });
    });
});
