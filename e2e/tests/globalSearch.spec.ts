import { test, expect } from '@playwright/test';

/**
 * E2E tests for the global search LiveComponent (BKL-209).
 *
 * Searchable resources:
 *   - Product  (fields: name, description) — fixture: "Hub USB-C 7 ports"
 *   - Article  (fields: title, content)    — fixture: "Nouveauté : Hub USB-C 10 ports disponible"
 *   - Employee (fields: firstName, lastName, email)
 *   - User     (fields: name, email)
 *
 * The search input uses a 300ms debounce; tests wait up to 10s for results.
 */

test.describe('Global search', () => {
    const SEARCH_INPUT = 'input[type="search"]';
    const RESULTS_DROPDOWN = '[class*="z-50"][class*="w-80"]';
    const DEBOUNCE_WAIT = 10_000;

    test.beforeEach(async ({ page }) => {
        await page.goto('/admin');
        await expect(page.locator(SEARCH_INPUT)).toBeVisible();
    });

    // --- Cross-resource results ---

    test('finds results across multiple resources for "hub"', async ({ page }) => {
        const search = page.locator(SEARCH_INPUT);
        await search.fill('hub');

        // Both Product and Article fixtures contain "hub" — two resource groups expected
        const dropdown = page.locator(RESULTS_DROPDOWN).first();
        await expect(dropdown).toBeVisible({ timeout: DEBOUNCE_WAIT });

        // At least two distinct resource group headings should appear
        const groupHeadings = dropdown.locator('p.text-xs.font-semibold');
        await expect(groupHeadings).toHaveCount(2, { timeout: DEBOUNCE_WAIT });
    });

    test('shows Product result for "hub"', async ({ page }) => {
        await page.locator(SEARCH_INPUT).fill('hub');
        // Read from the results dropdown, not the whole page: the dashboard
        // renders its own widgets outside it.
        const dropdown = page.locator(RESULTS_DROPDOWN).first();
        await expect(dropdown).toBeVisible({ timeout: DEBOUNCE_WAIT });
        await expect(dropdown.getByText(/Hub USB-C/i).first()).toBeVisible({ timeout: DEBOUNCE_WAIT });
    });

    test('shows Article result for "hub"', async ({ page }) => {
        await page.locator(SEARCH_INPUT).fill('hub');
        // Read from the results dropdown, not the whole page: the dashboard
        // renders its own widgets outside it.
        const dropdown = page.locator(RESULTS_DROPDOWN).first();
        await expect(dropdown).toBeVisible({ timeout: DEBOUNCE_WAIT });
        // Article fixture title: "Nouveauté : Hub USB-C 10 ports disponible"
        await expect(dropdown.getByText(/Hub USB-C 10 ports/i).first()).toBeVisible({ timeout: DEBOUNCE_WAIT });
    });

    test('shows User result for "alice"', async ({ page }) => {
        await page.locator(SEARCH_INPUT).fill('alice');
        // Read from the results dropdown, not the whole page: the dashboard's
        // recent-orders widget already shows "Alice Dupont" before any typing.
        const dropdown = page.locator(RESULTS_DROPDOWN).first();
        await expect(dropdown).toBeVisible({ timeout: DEBOUNCE_WAIT });
        // User fixture: Alice Dupont
        await expect(dropdown.getByText(/Alice Dupont/i).first()).toBeVisible({ timeout: DEBOUNCE_WAIT });
    });

    // --- Navigation ---

    test('clicking a product result navigates to its Show page', async ({ page }) => {
        await page.locator(SEARCH_INPUT).fill('hub');
        const dropdown = page.locator(RESULTS_DROPDOWN).first();
        await expect(dropdown).toBeVisible({ timeout: DEBOUNCE_WAIT });

        // Click the first result link in the dropdown
        const firstResultLink = dropdown.locator('a').first();
        await firstResultLink.click();

        // Show page renders product details (name or price visible in main)
        await expect(page).not.toHaveURL('/admin');
        await expect(page.locator('main')).toBeVisible();
    });

    // --- Empty search clears results ---

    test('clearing the search hides the results dropdown', async ({ page }) => {
        const search = page.locator(SEARCH_INPUT);
        await search.fill('hub');

        const dropdown = page.locator(RESULTS_DROPDOWN).first();
        await expect(dropdown).toBeVisible({ timeout: DEBOUNCE_WAIT });

        await search.fill('');
        await expect(dropdown).not.toBeVisible({ timeout: DEBOUNCE_WAIT });
    });

    test('one-character query does not show results or no-results panel', async ({ page }) => {
        // The model update triggers an Admin:GlobalSearch re-render even for a
        // 1-char query; the template then renders neither results nor the
        // no-results panel. Waiting on the HTTP response is not enough here:
        // it resolves before the re-render is morphed into the DOM, so the
        // negative assertions below could run against the pre-update page and
        // pass for the wrong reason. The component's serialized props are
        // rewritten by the morph itself, so they are the arrival state.
        const searchComponent = page.locator('[data-live-name-value="Admin:GlobalSearch"]');
        await page.locator(SEARCH_INPUT).fill('h');
        await expect(searchComponent).toHaveAttribute('data-live-props-value', /"query":"h"/, {
            timeout: DEBOUNCE_WAIT,
        });
        // Neither results items nor no-results text should appear
        await expect(page.getByText(/No results|Aucun résultat/i)).not.toBeVisible();
        await expect(page.getByText(/up to 5 results|jusqu'à 5 résultats/i)).not.toBeVisible();
    });

    // --- No results ---

    test('shows no-results message for an unknown term', async ({ page }) => {
        await page.locator(SEARCH_INPUT).fill('xyzzy99999');
        // Template renders a "no results" panel when query >= 2 chars and results are empty
        await expect(
            page.getByText(/No results|Aucun résultat/i).first()
        ).toBeVisible({ timeout: DEBOUNCE_WAIT });
    });

    test('no-results message includes the searched term', async ({ page }) => {
        const term = 'xyzzy99999';
        await page.locator(SEARCH_INPUT).fill(term);
        await expect(
            page.getByText(new RegExp(term, 'i')).first()
        ).toBeVisible({ timeout: DEBOUNCE_WAIT });
    });
});
