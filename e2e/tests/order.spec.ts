import { test, expect, type Locator, type Page } from '@playwright/test';
import { signIn } from '../signIn';
import { switchToFrench } from '../switchToFrench';

/**
 * BKL-236 — table tab status scopes.
 *
 * The status badge is translated like the tab labels (`table_tab.all`,
 * `order.tab_scope.*`): OrderStatus implements TranslatableInterface and its
 * `order.status.*` keys live in translations/messages.{en,fr}.yaml (BKL-319).
 * The suite runs in English, so a pending row's Status cell reads "Pending";
 * the pattern is anchored so the cell must equal that label, not merely
 * contain it. It allows surrounding whitespace because toContainText() matches
 * a RegExp against the cell's raw text, indentation included.
 */
const PENDING_STATUS_TEXT = /^\s*pending\s*$/i;

/**
 * The order list's own table, scoped away from the per-row nested items table
 * (bundle Table.html.twig renders the RepeaterField "items" column as its own
 * inline `<table>` per row — a plain `table tbody tr` selector would otherwise
 * also match every product/quantity/unit-price row inside it). Order rows
 * carry `id="row-{id}"`; the nested tables' rows do not.
 */
function orderRows(page: Page) {
    return page.locator('table').filter({ has: page.locator('tbody tr[id^="row-"]') })
        .locator('tbody tr[id^="row-"]');
}

/** Position of a column, resolved from its header so assertions survive column reordering. */
async function orderColumnIndex(page: Page, header: RegExp): Promise<number> {
    const headers = page.locator('table').filter({ has: page.locator('tbody tr[id^="row-"]') })
        .locator('thead > tr > th');
    const count = await headers.count();
    for (let i = 0; i < count; i++) {
        if (header.test((await headers.nth(i).innerText()).trim())) {
            return i;
        }
    }

    return -1;
}

/** Text of one column's cell in each of the given rows. */
async function columnTexts(rows: Locator, column: number): Promise<string[]> {
    const count = await rows.count();

    return Promise.all(Array.from({ length: count }, (_, i) => rows.nth(i).locator(':scope > td').nth(column).innerText()));
}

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

    // OrderResource keeps the default filter layout: the filter bar is always
    // expanded, with no toggle to open first. Filters carry no name attribute —
    // they are bound by data-model, the Live Component's contract.

    test('filter panel renders customer name text input', async ({ page }) => {
        await page.goto('/admin/order');
        const filterInput = page.locator('main input[data-model$="filters.customerName"]');
        await expect(filterInput).toBeVisible();
        await expect(filterInput).toHaveAttribute('type', 'text');
        // The label is a sibling without a for attribute, so getByLabel() cannot reach it.
        await expect(filterInput.locator('xpath=../label')).toHaveText('Customer name');
    });

    test('customer name filter narrows results', async ({ page }) => {
        await page.goto('/admin/order');
        const rows = orderRows(page);
        await expect(rows.first()).toBeVisible();
        const rowCountBefore = await rows.count();

        const customerColumn = await orderColumnIndex(page, /^customer$/i);
        expect(customerColumn, 'customer column is missing from the order list').toBeGreaterThanOrEqual(0);

        // AppFixtures spreads the orders over four customers in turn, so the
        // unfiltered first page mixes them. The Live Component answers before it
        // morphs the DOM: the rows themselves are the arrival signal.
        const filterInput = page.locator('main input[data-model$="filters.customerName"]');
        await filterInput.fill('Carol Smith');
        await expect(async () => {
            const count = await rows.count();
            expect(count).toBeGreaterThan(0);
            expect(count).toBeLessThan(rowCountBefore);
            const customers = await columnTexts(rows, customerColumn);
            expect(customers.map((customer) => customer.trim())).toEqual(Array(count).fill('Carol Smith'));
        }).toPass({ timeout: 8000 });

        // No customer matches: Table.html.twig drops the table and renders its empty state.
        await filterInput.fill('zzznomatch_e2e');
        await expect(rows).toHaveCount(0);
        await expect(page.locator('main').getByText('No entries yet')).toBeVisible();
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

    test('an untouched edit wizard keeps Save disabled across step changes', async ({ page }) => {
        await page.goto('/admin/order');
        const firstRow = orderRows(page).first();
        await expect(firstRow).toBeVisible();
        await firstRow.getByRole('link', { name: 'Edit', exact: true }).click();
        await expect(page).toHaveURL(/\/admin\/order\/\d+\/edit/);

        // Both guards have connected: each sets its ready marker at the end of
        // connect(), and lumine-form-guard is fetched lazily.
        const guardedForm = page.locator('main form[data-lumine-dirty-form-ready][data-lumine-form-guard-ready]');
        await expect(guardedForm).toBeAttached();

        const wizard = page.locator('main [data-controller~="lumine-wizard"]');
        await expect(wizard.locator('[data-lumine-wizard-target="button"]')).toHaveText([/customer/i, /information/i, /items/i]);
        const currentStep = wizard.locator('[aria-current="step"]');
        const next = wizard.getByRole('button', { name: 'Next', exact: true });
        const save = page.locator('main').getByRole('button', { name: 'Save', exact: true });
        await expect(currentStep).toContainText('Customer');
        // Nothing has been touched: lumine-dirty-form vetoes Save.
        await expect(save).toBeDisabled();

        // Count the snapshots Turbo takes from here on. A step change writes
        // location.hash, and Turbo answers that history entry by caching the page
        // while it stays on screen: the trigger of BKL-333. Counting it keeps this
        // test from passing for the wrong reason if a step change stops doing so.
        await page.evaluate(() => {
            const counter = window as unknown as { lumineBeforeCacheCount: number };
            counter.lumineBeforeCacheCount = 0;
            document.addEventListener('turbo:before-cache', () => {
                counter.lumineBeforeCacheCount++;
            });
        });
        const beforeCacheCount = () =>
            page.evaluate(() => (window as unknown as { lumineBeforeCacheCount: number }).lumineBeforeCacheCount);
        const noCacheMessage = 'a step change no longer makes Turbo cache the page: this test no longer exercises BKL-333';

        await next.click();
        await expect(currentStep).toContainText('Information');
        await expect(page).toHaveURL(/#lumine-wizard-.+-1$/);
        await expect.poll(beforeCacheCount, { message: noCacheMessage }).toBe(1);
        await expect(save).toBeDisabled();
        await expect(save).toHaveAttribute('aria-disabled', 'true');
        await expect(guardedForm).toBeAttached();

        await next.click();
        await expect(currentStep).toContainText('Items');
        await expect.poll(beforeCacheCount, { message: noCacheMessage }).toBe(2);
        await expect(save).toBeDisabled();
        await expect(guardedForm).toBeAttached();
    });

    test('edit wizard save returns to show or list page', async ({ page }) => {
        await page.goto('/admin/order');
        const firstRow = orderRows(page).first();
        await expect(firstRow).toBeVisible();
        await firstRow.getByRole('link', { name: 'Edit', exact: true }).click();
        await expect(page).toHaveURL(/\/admin\/order\/\d+\/edit/);

        // OrderResource's three-step Wizard. Its controller is fetched lazily and only
        // it sets aria-current, so reading the current step also proves it connected.
        const wizard = page.locator('main [data-controller~="lumine-wizard"]');
        await expect(wizard.locator('[data-lumine-wizard-target="button"]')).toHaveText([/customer/i, /information/i, /items/i]);
        const currentStep = wizard.locator('[aria-current="step"]');
        const next = wizard.getByRole('button', { name: 'Next', exact: true });
        await expect(currentStep).toContainText('Customer');
        await next.click();
        await expect(currentStep).toContainText('Information');
        await next.click();
        await expect(currentStep).toContainText('Items');
        await expect(next).toBeHidden();

        // Save is only enabled on a dirty form (BKL-293's guard). Rewriting the unit
        // price with a third decimal dirties it, and NumberType's scale of 2 stores
        // the same value, so the fixture row keeps its data.
        const unitPrice = wizard.locator('input[name="form[items][0][unitPrice]"]');
        const rewrittenPrice = Number(await unitPrice.inputValue()).toFixed(3);
        await unitPrice.fill(rewrittenPrice);
        await expect(unitPrice).toHaveValue(rewrittenPrice);

        const save = page.locator('main').getByRole('button', { name: 'Save', exact: true });
        await expect(save).toBeVisible();
        await save.click();

        // The pathname, not the whole URL: the Edit link carries
        // ?_redirect=/admin/order, so the edit page's own URL ends in "/admin/order".
        await expect(page).toHaveURL((url) => /^\/admin\/order(\/\d+)?$/.test(url.pathname));
        await expect(page.getByRole('alert').filter({ hasText: '"Orders" updated successfully.' })).toBeVisible();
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

    // --- Table tabs (BKL-236) ---

    test('GET /admin/order?tab=pending returns 200 and lists only Pending orders', async ({ page }) => {
        // BEFORE: the unfiltered list must contain at least one non-Pending row,
        // otherwise "every row is Pending" below would hold trivially and prove nothing.
        await page.goto('/admin/order');
        const statusColumn = await orderColumnIndex(page, /^status$/i);
        expect(statusColumn, 'status column is missing from the order list').toBeGreaterThanOrEqual(0);

        await expect(async () => {
            const rows = orderRows(page);
            const count = await rows.count();
            expect(count).toBeGreaterThan(0);
            const statuses = await columnTexts(rows, statusColumn);
            expect(
                statuses.some((status) => !PENDING_STATUS_TEXT.test(status)),
                'unfiltered list has no non-Pending row: the pending-only assertion below would be vacuous',
            ).toBe(true);
        }).toPass({ timeout: 8000 });

        // AFTER: apply the pending scope directly through the URL, as the ticket specifies.
        const response = await page.goto('/admin/order?tab=pending');
        expect(response?.status()).toBe(200);

        await expect(async () => {
            const rows = orderRows(page);
            const count = await rows.count();
            expect(count).toBeGreaterThan(0);
            for (let i = 0; i < count; i++) {
                await expect(rows.nth(i).locator(':scope > td').nth(statusColumn)).toContainText(PENDING_STATUS_TEXT);
            }
        }).toPass({ timeout: 8000 });
    });

    test('all six status tabs render with English labels and the Pending badge matches the pending scope\'s own total', async ({ page }) => {
        await page.goto('/admin/order');

        // One tab per OrderStatus case plus "all" — table_tab.all / order.tab_scope.*
        await expect(page.locator('#tab-all')).toHaveText('All');
        await expect(page.locator('#tab-confirmed')).toHaveText('Confirmed');
        await expect(page.locator('#tab-shipped')).toHaveText('Shipped');
        await expect(page.locator('#tab-delivered')).toHaveText('Delivered');
        await expect(page.locator('#tab-cancelled')).toHaveText('Cancelled');

        // Pending carries a count badge (withBadge()) — its own text is "Pending" plus
        // the badge span, so read the badge span itself rather than the whole button.
        const pendingTab = page.locator('#tab-pending');
        await expect(pendingTab).toContainText('Pending');
        const badgeSpan = pendingTab.locator('span').last();
        await expect(badgeSpan).toBeVisible();
        const badgeCount = Number((await badgeSpan.innerText()).trim());
        expect(Number.isNaN(badgeCount), `pending badge is not numeric: "${await badgeSpan.innerText()}"`).toBe(false);

        // The suite shares one database across specs, so compare against the pending
        // scope's own reported total ("N entries/entry total") rather than a fixture
        // constant.
        await page.goto('/admin/order?tab=pending');
        const totalLocator = page.getByText(/\d+\s+entr(?:y|ies) total/i);
        await expect(totalLocator).toBeVisible();
        const totalMatch = (await totalLocator.innerText()).match(/(\d+)/);
        expect(totalMatch, 'pending scope total text has no number').not.toBeNull();
        expect(Number(totalMatch![1])).toBe(badgeCount);
    });
});

/**
 * Replicates a Pending order through the bundle's ReplicateAction, then cancels
 * the replica through the `cancelOrder` ModalAction. Returns the replica's id.
 *
 * A fresh order of its own, never a fixture row: AppFixtures seeds only 4
 * Pending and 3 Confirmed orders, the e2e database is not reloaded between
 * runs, and the pending-tab tests above need those fixture rows to stay
 * Pending. ReplicateAction clones the entity (status included), so the copy
 * starts Pending too. BKL-340 reuses this helper for a French variant: the
 * "Duplicate", "Cancel this order and record the reason" (tooltip) and
 * "Submit" accessible names are all translation values (action.replicate,
 * order.action.cancel_order_tooltip, modal_action.submit), so they read
 * differently once the session is switched to French — hence the `locale`
 * parameter instead of hardcoding the English strings.
 */
const CANCEL_FRESH_ORDER_LABELS = {
    en: { view: /view/i, duplicate: 'Duplicate', cancelTooltip: 'Cancel this order and record the reason', submit: 'Submit' },
    fr: { view: /voir/i, duplicate: 'Dupliquer', cancelTooltip: 'Annuler cette commande et enregistrer le motif', submit: 'Valider' },
} as const;

async function cancelFreshOrder(page: Page, locale: keyof typeof CANCEL_FRESH_ORDER_LABELS = 'en'): Promise<string> {
    const labels = CANCEL_FRESH_ORDER_LABELS[locale];

    await page.goto('/admin/order?tab=pending');
    const sourceRow = orderRows(page).first();
    await expect(sourceRow).toBeVisible();
    const sourceId = (await sourceRow.getAttribute('id'))!.replace('row-', '');
    await sourceRow.getByRole('link', { name: labels.view }).click();
    // BKL-354: the Show link now carries the list's URL state (e.g. ?tab=pending),
    // this helper only cares that it lands on the right record.
    await expect(page).toHaveURL(new RegExp(`/admin/order/${sourceId}(?:\\?.*)?$`));

    // ReplicateAction's button is a plain POST form (no Turbo frame target), so
    // it navigates the whole page to the clone's edit page.
    await page.getByRole('button', { name: labels.duplicate, exact: true }).click();
    await page.waitForURL(/\/admin\/order\/\d+\/edit/);
    const newId = page.url().match(/\/admin\/order\/(\d+)\/edit/)![1];

    await page.goto(`/admin/order/${newId}`);
    // The cancelOrder button's accessible name is its tooltip (aria-label), set
    // via withTooltip('order.action.cancel_order_tooltip') — stable across the
    // badge digit the ModalAction also renders next to its visible label.
    await page.getByRole('button', { name: labels.cancelTooltip }).click();

    const dialog = page.locator('dialog[data-lumine-modal-action-target="dialog"]');
    await expect(dialog).toBeVisible();
    await dialog.locator('textarea[name="form[reason]"]').fill('E2E cancellation reason');
    await dialog.getByRole('button', { name: labels.submit, exact: true }).click();

    // The modal form targets _top: modalActionSubmit() redirects to the list on success.
    await page.waitForURL(/\/admin\/order$/);

    return newId;
}

test.describe('Order — cancellation notification (BKL-356)', () => {
    /**
     * App\EventSubscriber\OrderCancellationNotifier listens to Doctrine's
     * preUpdate event. Notifications live in the server-side session, and every
     * chromium spec shares the stored admin session (auth.setup.ts), which other
     * specs fill: this test signs in to a session of its own, like
     * LeaveRequest — AfterCreate listener (BKL-310) above.
     */
    test('cancelling an order through its modal action pushes one bell notification', async ({ browser }) => {
        const ctx = await browser.newContext({ storageState: undefined });
        try {
            const page = await ctx.newPage();
            await signIn(page, 'admin@example.com', 'admin');
            const notifications = page.locator('[data-controller~="lumine-notifications"]');
            const badge = notifications.locator('[data-lumine-notifications-target="badge"]');
            const items = notifications.locator('[data-lumine-notifications-target="item"]');
            // Fresh session: no notification yet.
            await expect(badge).toBeHidden();
            await expect(items).toHaveCount(0);

            const id = await cancelFreshOrder(page);

            await expect(badge).toHaveText('1');
            await expect(items).toHaveCount(1);
            await expect(items.first()).toContainText(`Order #${id} was cancelled.`);
        } finally {
            await ctx.close();
        }
    });

    // BKL-340 French variant. OrderCancellationNotifier already translates its
    // message via $this->translator->trans('order.notification.cancelled', ...),
    // and both catalogues already carry the key, so this is a characterization
    // test: it is expected to already be green against current origin/main,
    // proving the existing translation wiring rather than fixing a defect.
    test('cancelling an order through its modal action pushes one bell notification in French', async ({ browser }) => {
        const ctx = await browser.newContext({ storageState: undefined });
        try {
            const page = await ctx.newPage();
            await signIn(page, 'admin@example.com', 'admin');
            await switchToFrench(page);
            const notifications = page.locator('[data-controller~="lumine-notifications"]');
            const badge = notifications.locator('[data-lumine-notifications-target="badge"]');
            const items = notifications.locator('[data-lumine-notifications-target="item"]');
            // Fresh session: no notification yet.
            await expect(badge).toBeHidden();
            await expect(items).toHaveCount(0);

            const id = await cancelFreshOrder(page, 'fr');

            await expect(badge).toHaveText('1');
            await expect(items).toHaveCount(1);
            await expect(items.first()).toContainText(`La commande #${id} a été annulée.`);
        } finally {
            await ctx.close();
        }
    });
});
