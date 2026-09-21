import { test, expect, type Page } from '@playwright/test';
import { clickCreateAndWait } from '../clickCreateAndWait';
import { expectEveryRowToMatch } from '../expectEveryRow';

/** Creates a Note through the admin: one "create" entry for resource "note" in the audit log. */
async function createAuditedNote(page: Page): Promise<void> {
    await page.goto('/admin/note/new');
    await page.locator('input[name*="[title]"]').fill(`E2E Audit Seed ${Date.now()}`);
    await clickCreateAndWait(page);
}

test.describe('AuditLog resource', () => {
    // --- Page chrome, independent of the log's content ---

    test('list has no New button', async ({ page }) => {
        await page.goto('/admin/auditlog');
        await expect(page.getByRole('link', { name: /^new$/i })).toHaveCount(0);
        await expect(page.getByRole('button', { name: /^new$/i })).toHaveCount(0);
    });

    test('list search input is visible', async ({ page }) => {
        await page.goto('/admin/auditlog');
        // The list-level search ends with "|q" (ResourceList data-model), not "|query" (GlobalSearch)
        await expect(page.locator('input[data-model$="|q"]').first()).toBeVisible();
    });

    test.describe('with an audit entry', () => {
        // AppFixtures seeds no audit entry, and an empty log renders no table at
        // all: every test below writes its own entry rather than relying on the
        // specs — or the earlier tests of this file — that happened to write
        // audited actions before it.
        test.beforeEach(async ({ page }) => {
            await createAuditedNote(page);
        });

        // --- List ---

        test('list renders table with audit log columns', async ({ page }) => {
            await page.goto('/admin/auditlog');
            await expect(page.locator('table tbody tr').first()).toBeVisible();
            await expect(page.locator('table thead').getByText(/action/i).first()).toBeVisible();
            await expect(page.locator('table thead').getByText(/resource/i).first()).toBeVisible();
            await expect(page.locator('table thead').getByText(/user/i).first()).toBeVisible();
        });

        test('list shows entityClass, entityId and date columns', async ({ page }) => {
            await page.goto('/admin/auditlog');
            // "Entity class" and "Entity ID" match /entity/i; "Date" is the label for createdAt
            await expect(page.locator('table thead').getByText(/entity/i).first()).toBeVisible();
            await expect(page.locator('table thead').getByText(/date/i).first()).toBeVisible();
        });

        // --- Read-only: no Edit / Delete ---

        test('list rows have no Edit button', async ({ page }) => {
            await page.goto('/admin/auditlog');
            await expect(page.locator('table tbody tr').first()).toBeVisible();
            await expect(
                page.locator('table tbody').getByRole('link', { name: /^edit$/i }),
            ).toHaveCount(0);
            await expect(
                page.locator('table tbody').getByRole('button', { name: /^edit$/i }),
            ).toHaveCount(0);
        });

        test('list rows have no Delete button', async ({ page }) => {
            await page.goto('/admin/auditlog');
            await expect(page.locator('table tbody tr').first()).toBeVisible();
            await expect(
                page.locator('table tbody').getByRole('button', { name: /delete/i }),
            ).toHaveCount(0);
        });

        // --- Sort ---

        test('createdAt column has a sort link (sortable)', async ({ page }) => {
            await page.goto('/admin/auditlog');
            const sortLink = page
                .locator('table thead a[href*="createdAt"], table thead a[href*="sort"]')
                .first()
                .or(
                    page
                        .locator(
                            'table thead th[data-field*="createdAt"], table thead th[aria-sort]',
                        )
                        .first(),
                );
            await expect(sortLink).toBeVisible();
        });

        test('default sort lists the newest entry first', async ({ page }) => {
            // With no sort requested the list falls back to id DESC, so a "tag"
            // entry written after the seed's "note" entry must sit directly above
            // it — oldest-first would put an older entry on top.
            await page.goto('/admin/tag/new');
            await page.locator('input[name*="[name]"]').fill(`E2E Audit Tag ${Date.now()}`);
            await clickCreateAndWait(page);

            await page.goto('/admin/auditlog');
            const rows = page.locator('table tbody tr');
            await expect(rows.nth(0)).toContainText('tag', { ignoreCase: true });
            await expect(rows.nth(1)).toContainText('note', { ignoreCase: true });
        });

        // --- Show page ---

        test('clicking View navigates to show page', async ({ page }) => {
            await page.goto('/admin/auditlog');
            await expect(page.locator('table tbody tr').first()).toBeVisible();
            await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
            await page.waitForURL(/\/admin\/auditlog\//);
            expect(page.url()).toContain('/admin/auditlog/');
        });

        test('show page infolist renders action, resource and user fields', async ({ page }) => {
            await page.goto('/admin/auditlog');
            await expect(page.locator('table tbody tr').first()).toBeVisible();
            await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
            await page.waitForURL(/\/admin\/auditlog\//);

            await expect(page.locator('main').getByText(/action/i).first()).toBeVisible();
            await expect(page.locator('main').getByText(/resource/i).first()).toBeVisible();
            await expect(page.locator('main').getByText(/user/i).first()).toBeVisible();
        });

        test('show page infolist renders entityClass, entityId and date fields', async ({ page }) => {
            await page.goto('/admin/auditlog');
            await expect(page.locator('table tbody tr').first()).toBeVisible();
            await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
            await page.waitForURL(/\/admin\/auditlog\//);

            await expect(page.locator('main').getByText(/entity/i).first()).toBeVisible();
            // "Date" is the label for createdAt field
            await expect(page.locator('main').getByText(/date/i).first()).toBeVisible();
        });

        test('show page has no Edit or Delete action', async ({ page }) => {
            await page.goto('/admin/auditlog');
            await expect(page.locator('table tbody tr').first()).toBeVisible();
            await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
            await page.waitForURL(/\/admin\/auditlog\//);

            await expect(
                page.getByRole('link', { name: /^edit$/i }).or(page.getByRole('button', { name: /^edit$/i })),
            ).toHaveCount(0);
            await expect(page.getByRole('button', { name: /delete/i })).toHaveCount(0);
        });

        // --- List search (searchable fields: resource, entityClass, user) ---

        test('list search with no-match term yields no table rows', async ({ page }) => {
            await page.goto('/admin/auditlog');
            await expect(page.locator('table tbody tr').first()).toBeVisible();

            // Target the list-level search (ends with "|q"), not the sidebar global search (ends with "|query")
            const searchInput = page.locator('input[data-model$="|q"]').first();
            await searchInput.fill('zzznomatch_e2e_auditlog');

            // After filtering, either 0 rows remain or a no-results message is shown
            const rows = page.locator('table tbody tr');
            await expect(async () => {
                const rowCount = await rows.count();
                expect(rowCount).toBe(0);
            }).toPass({ timeout: 8000 });
        });

        // --- Row link ---

        test('clicking a plain data cell navigates to show page', async ({ page }) => {
            await page.goto('/admin/auditlog');
            const firstRow = page
                .locator('table tbody tr[data-controller~="lumine-row-link"]')
                .first();
            await expect(firstRow).toBeVisible();
            const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
            expect(showUrl).toBeTruthy();

            const cell = firstRow
                .locator('td:not(:has(a, button, input, select, textarea, label))')
                .first();
            await cell.click();
            await page.waitForURL(showUrl!);
            expect(page.url()).toContain(showUrl!);
        });
    });

    // --- List search, outside the seeded describe: it writes entries of its own ---

    test('list search filters rows by resource field', async ({ page }) => {
        // The audit log is empty on a fresh fixture DB: produce our own entries
        // instead of depending on which specs ran earlier. A Tag write (resource
        // "tag", entityClass App\Entity\Tag — neither contains "note") that must
        // NOT match the search term below, then a Note create + edit (resource
        // "note") that must — proving the filter actually filters rather than
        // being vacuously satisfied by whatever earlier specs left behind.
        const tagName = `E2E Audit Tag ${Date.now()}`;
        await page.goto('/admin/tag/new');
        await page.locator('input[name*="[name]"]').fill(tagName);
        await page.getByRole('button', { name: 'Create', exact: true }).click();
        await expect(page.locator('main').getByText(tagName).first()).toBeVisible({ timeout: 8000 });

        const noteTitle = `E2E Audit Note ${Date.now()}`;
        await page.goto('/admin/note/new');
        await page.locator('input[name*="[title]"]').fill(noteTitle);
        await page.getByRole('button', { name: 'Create', exact: true }).click();
        await expect(page.locator('main').getByText(noteTitle).first()).toBeVisible({ timeout: 8000 });

        await page.goto('/admin/note');
        const noteRow = page.locator('table tbody tr').filter({ hasText: noteTitle }).first();
        await expect(noteRow).toBeVisible({ timeout: 8000 });
        await noteRow.getByRole('link', { name: /^edit$/i }).click();
        await page.waitForURL(/\/admin\/note\/[^/]+\/edit/);
        await expect(
            page.locator('form[data-lumine-dirty-form-ready][data-lumine-form-guard-ready]'),
        ).toBeAttached();
        await page.locator('input[name*="[title]"]').fill(`${noteTitle} edited`);
        await page.getByRole('button', { name: /^save$/i }).click();
        await expect(page.locator('main').getByText(`${noteTitle} edited`).first()).toBeVisible({ timeout: 8000 });

        // The audit log now holds a "tag" row and two "note" rows (create, update).
        await page.goto('/admin/auditlog');
        const rows = page.locator('table tbody tr');

        // Pin the tag row: it must be there, and not already match "note" — the
        // assertion below would stay green even with a broken filter otherwise.
        const tagRow = rows.filter({ hasText: 'tag' });
        await expect(tagRow.first()).toBeVisible({ timeout: 8000 });

        const searchInput = page.locator('input[data-model$="|q"]').first();
        const liveUpdate = page.waitForResponse(
            (response) => response.url().includes('/_components/') && response.url().includes('ResourceList'),
            { timeout: 10_000 },
        );
        await searchInput.fill('note');
        await liveUpdate;

        // Load-bearing: the count of 0 below also holds for a row that was never
        // in the table, so it only proves the search hid the tag row because it
        // was proven present first.
        await expect(tagRow).toHaveCount(0);

        // At least one known row — our own "create" entry for "note" — is there.
        await expect(rows.filter({ hasText: 'note' }).filter({ hasText: 'create' }).first()).toBeVisible();

        // The filter really applied: every remaining row matches the term on one
        // of the searchable, displayed columns (resource, entityClass, user).
        await expectEveryRowToMatch(rows, (row) => expect(row).toContainText('note', { ignoreCase: true }));
    });
});
