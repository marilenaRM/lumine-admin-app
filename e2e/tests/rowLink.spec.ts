import { test, expect, type Locator, type Page } from '@playwright/test';

type NavigationLog = () => Promise<string[]>;

/**
 * Records the paths of the cross-document navigations the page attempts from
 * now on, and cancels them so the page stays put; the returned function drains
 * the record.
 *
 * lumine-row-link navigates with `window.location.href = url`, which fires the
 * Navigation API's `navigate` event synchronously, inside the click that caused
 * it: once the click has resolved, the record is complete, so proving that a
 * click did not navigate needs no delay. Turbo Drive link visits are
 * same-document (fetch + pushState) and go through.
 */
async function recordDocumentNavigations(page: Page): Promise<NavigationLog> {
    await page.evaluate(() => {
        const attempts: string[] = [];
        (window as Window & { documentNavigations?: string[] }).documentNavigations = attempts;
        navigation.addEventListener('navigate', (event) => {
            if (!event.destination.sameDocument) {
                attempts.push(new URL(event.destination.url).pathname);
                event.preventDefault();
            }
        });
    });

    return () => page.evaluate(
        () => (window as Window & { documentNavigations?: string[] }).documentNavigations!.splice(0),
    );
}

/** Clicks the row's plain data cell — the default action for {@link expectRowLinkConnected}. */
async function clickPlainCell(row: Locator): Promise<void> {
    const cell = row.locator('td:not(:has(a, button, input, select, textarea, label))').first();
    await cell.click();
}

/**
 * Repeats `act` on the row until lumine-row-link answers with a navigation to
 * the row's Show page. The controller is fetched lazily: a click or keypress
 * landing before it connects does nothing, which would also make "no
 * navigation" meaningless. Defaults to clicking a plain data cell; the
 * keyboard navigation test (BKL-327) passes focus + Enter instead, since that
 * is the action it needs to prove races the same way.
 */
async function expectRowLinkConnected(
    row: Locator,
    showUrl: string,
    takeNavigations: NavigationLog,
    act: (row: Locator) => Promise<void> = clickPlainCell,
): Promise<void> {
    await expect(async () => {
        await act(row);
        expect(await takeNavigations()).toEqual([showUrl]);
    }).toPass({ timeout: 10_000 });
}

test.describe('Row link — lumine-row-link controller', () => {
    // --- Navigation via row click ---

    test('clicking a data cell on /admin/product navigates to Show page', async ({ page }) => {
        await page.goto('/admin/product');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
        expect(showUrl).toBeTruthy();

        // lumine-row-link is fetched lazily (BKL-327): a single click can land
        // before it connects and do nothing, so retry through the connection
        // instead of racing it.
        const takeNavigations = await recordDocumentNavigations(page);
        await expectRowLinkConnected(firstRow, showUrl!, takeNavigations);
    });

    test('clicking a data cell on /admin/article navigates to Show page', async ({ page }) => {
        await page.goto('/admin/article');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
        expect(showUrl).toBeTruthy();

        const takeNavigations = await recordDocumentNavigations(page);
        await expectRowLinkConnected(firstRow, showUrl!, takeNavigations);
    });

    test('clicking a data cell on /admin/order navigates to Show page', async ({ page }) => {
        await page.goto('/admin/order');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
        expect(showUrl).toBeTruthy();

        const takeNavigations = await recordDocumentNavigations(page);
        await expectRowLinkConnected(firstRow, showUrl!, takeNavigations);
    });

    // --- Guard: click on an action button must not trigger navigation ---

    test('clicking an action link/button in the actions column does not navigate to Show', async ({ page }) => {
        await page.goto('/admin/product');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
        expect(showUrl).toBeTruthy();

        // The action column contains links/buttons (View, Edit, etc.) — clicking them must NOT
        // trigger the row's navigation to showUrl. Its first link is View, whose href *is*
        // showUrl and so cannot tell the two apart: use Edit.
        const actionLink = firstRow.locator('td').last().getByRole('link', { name: /^edit$/i });
        await expect(actionLink).toBeVisible();

        const takeNavigations = await recordDocumentNavigations(page);
        await expectRowLinkConnected(firstRow, showUrl!, takeNavigations);

        await actionLink.click();
        // The link reaches its own page (a Turbo visit)…
        await expect(page).toHaveURL(/\/admin\/product\/\d+\/edit/);
        await expect(page.locator('form[data-lumine-dirty-form-ready]')).toBeAttached();
        // …and the row did not try to open showUrl on the way
        expect(await takeNavigations()).toEqual([]);
    });

    // --- Guard: click on a checkbox must not trigger navigation ---

    test('clicking the row checkbox does not navigate to Show page', async ({ page }) => {
        await page.goto('/admin/product');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
        expect(showUrl).toBeTruthy();

        // ProductResource declares bulk actions, so every row renders a selection checkbox
        const checkbox = firstRow.locator('input[type="checkbox"]').first();
        await expect(checkbox).toBeVisible();

        const takeNavigations = await recordDocumentNavigations(page);
        await expectRowLinkConnected(firstRow, showUrl!, takeNavigations);

        const currentUrl = page.url();
        await checkbox.check();
        await expect(checkbox).toBeChecked();
        expect(await takeNavigations()).toEqual([]);
        expect(page.url()).toBe(currentUrl);
    });

    // --- Keyboard navigation: Tab + Enter ---

    test('pressing Enter on a focused row navigates to Show page', async ({ page }) => {
        await page.goto('/admin/product');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
        expect(showUrl).toBeTruthy();

        // Same lazy-connect race as the click tests (BKL-327): retry focus + Enter
        // until the controller answers instead of firing once.
        const takeNavigations = await recordDocumentNavigations(page);
        await expectRowLinkConnected(firstRow, showUrl!, takeNavigations, async (row) => {
            await row.focus();
            await row.press('Enter');
        });
    });

    // --- Resource without Show: no lumine-row-link on rows ---

    test('/admin/tag rows do not have lumine-row-link controller', async ({ page }) => {
        await page.goto('/admin/tag');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // TagResource has no ShowAction — rows must not carry the row-link controller
        const rowLinkRows = page.locator('table tbody tr[data-controller~="lumine-row-link"]');
        await expect(rowLinkRows).toHaveCount(0);
    });

    // --- Structural checks ---

    test('clickable rows have tabindex=0 and role=link', async ({ page }) => {
        await page.goto('/admin/product');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        await expect(firstRow).toHaveAttribute('tabindex', '0');
        await expect(firstRow).toHaveAttribute('role', 'link');
    });

    test('clickable rows have data-action wired to navigate and handleKeydown', async ({ page }) => {
        await page.goto('/admin/product');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const action = await firstRow.getAttribute('data-action');
        expect(action).toContain('click->lumine-row-link#navigate');
        expect(action).toContain('keydown->lumine-row-link#handleKeydown');
    });
});
