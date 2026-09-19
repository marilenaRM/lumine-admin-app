import { test, expect } from '@playwright/test';

test.describe('Article resource', () => {
    test('list renders with table tabs (All / Draft / Published / Archived)', async ({ page }) => {
        await page.goto('/admin/article');
        for (const tab of ['All', 'Draft', 'Published', 'Archived']) {
            await expect(page.getByRole('tab', { name: tab, exact: false })).toBeVisible();
        }
    });

    test('header shows Export CSV and LinkAction pointing to Symfony blog', async ({ page }) => {
        await page.goto('/admin/article');
        await expect(page.getByText(/export csv/i).first()).toBeVisible();
        const blogLink = page.getByRole('link', { name: /symfony blog/i });
        await expect(blogLink).toBeVisible();
        await expect(blogLink).toHaveAttribute('href', 'https://symfony.com/blog');
        await expect(blogLink).toHaveAttribute('target', '_blank');
    });

    test('filters panel renders with filter inputs', async ({ page }) => {
        await page.goto('/admin/article');
        // Filter panel is visible by default; check for filter inputs by placeholder
        await expect(page.locator('input[placeholder="Title"], input[placeholder="title"]').first()).toBeVisible();
    });

    test('create form renders tabs (Content / Publication / Metadata)', async ({ page }) => {
        await page.goto('/admin/article/new');
        for (const tab of ['Content', 'Publication', 'Metadata']) {
            await expect(page.getByRole('tab', { name: tab, exact: false })).toBeVisible();
        }
    });

    test('content tab shows info callout with guidelines', async ({ page }) => {
        await page.goto('/admin/article/new');
        await page.getByRole('tab', { name: 'Content', exact: false }).click();
        await expect(page.getByText('Content Guidelines')).toBeVisible();
        await expect(page.locator('[role="note"]').first()).toBeVisible();
    });

    test('publication tab shows warning callout', async ({ page }) => {
        await page.goto('/admin/article/new');
        await page.getByRole('tab', { name: 'Publication', exact: false }).click();
        await expect(page.getByText('Archiving Notice')).toBeVisible();
        await expect(page.locator('[role="alert"]').first()).toBeVisible();
    });

    test('metadata tab shows its description above a two-column field grid', async ({ page }) => {
        const description = 'URL, keywords and related topics that help readers find this article.';
        await page.goto('/admin/article/new');

        // lumine-tabs is lazy: until it connects, every panel is visible and every tab
        // reads aria-selected="false". Content turning selected marks the connection.
        const contentTab = page.getByRole('tab', { name: 'Content', exact: false });
        const metadataTab = page.getByRole('tab', { name: 'Metadata', exact: false });
        await expect(contentTab).toHaveAttribute('aria-selected', 'true');
        await expect(page.getByText(description, { exact: true })).toBeHidden();

        await metadataTab.click();
        await expect(metadataTab).toHaveAttribute('aria-selected', 'true');

        const panel = page.getByRole('tabpanel', { name: 'Metadata' });
        await expect(panel.getByText(description, { exact: true })).toBeVisible();
        await expect(panel.locator(':scope > div')).toHaveClass(/\bgrid-cols-2\b/);
    });

    test('create article and verify in list', async ({ page }) => {
        const title = `E2E Article ${Date.now()}`;
        await page.goto('/admin/article/new');
        await page.getByRole('tab', { name: 'Content', exact: false }).click();
        await page.locator('input[name*="[title]"]').fill(title);
        await page.getByRole('button', { name: 'Create', exact: true }).click();
        await expect(page.locator('main').getByText(title).first()).toBeVisible();
    });

    test('show page renders article infolist', async ({ page }) => {
        await page.goto('/admin/article');
        await page.getByRole('link', { name: 'View', exact: true }).first().click();
        // Infolist renders entries in definition-like containers
        await expect(page.locator('main').getByText(/title|content|status/i).first()).toBeVisible();
    });

    test('bulk delete action is available after selecting rows', async ({ page }) => {
        await page.goto('/admin/article');
        await page.locator('table thead input[type="checkbox"]').check();
        // Bulk action bar shows "N selected" or a bulk delete button
        await expect(page.getByText(/selected/i).first()).toBeVisible();
    });

    // --- Show page / Infolist edge cases ---

    test('show page renders Overview section with title and status entries', async ({ page }) => {
        await page.goto('/admin/article');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        // Infolist Overview section
        await expect(page.getByText(/overview/i).first()).toBeVisible();
        // TextEntry for title is rendered
        await expect(page.locator('main').getByText(/title/i).first()).toBeVisible();
        // BadgeEntry for status
        await expect(page.locator('main').getByText(/status/i).first()).toBeVisible();
    });

    test('show page renders Structured Data section with key-value and repeatable entries', async ({ page }) => {
        await page.goto('/admin/article');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        // Structured data section (KeyValueEntry, RepeatableEntry, TableEntry)
        await expect(page.locator('main').getByText(/keyword|key point|comment/i).first()).toBeVisible();
    });

    test('show page has Edit action link', async ({ page }) => {
        await page.goto('/admin/article');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await expect(page.getByRole('link', { name: /edit/i }).or(page.getByRole('button', { name: /edit/i })).first()).toBeVisible();
    });

    // --- Form validation ---

    test('create form shows error when title is empty', async ({ page }) => {
        await page.goto('/admin/article/new');
        // Submit without filling required title field
        await page.getByRole('button', { name: 'Create', exact: true }).click();
        // Lumine renders validation errors inside <ul data-form-error>
        await expect(page.locator('[data-form-error]').first()).toBeVisible();
    });

    // --- DateRange filter ---

    test('DateRange publishedAt filter renders date inputs', async ({ page }) => {
        await page.goto('/admin/article');
        // DateRangeFilter renders date inputs for publishedAt
        const dateInput = page.locator('input[type="date"], input[name*="publishedAt"], input[name*="published_at"]').first();
        await expect(dateInput).toBeVisible();
    });

    test('DateRange filter restricts results when set to past-only range', async ({ page }) => {
        await page.goto('/admin/article');
        // ArticleResource uses FilterLayout::AboveContent, so the filters are always
        // visible here — unlike ProductResource's collapsible panel.
        const dateFromInput = page.locator('input[data-model$="filters.publishedAt_from"]');
        await expect(dateFromInput).toBeVisible();
        await dateFromInput.fill('2000-01-01');
        const dateToInput = page.locator('input[data-model$="filters.publishedAt_to"]');
        await dateToInput.fill('2000-12-31');
        await dateToInput.blur();
        // The fixtures publish nothing in the year 2000: Table.html.twig drops the
        // <table> entirely and renders the empty state instead.
        await expect(page.getByText(/no entries yet|no results for/i).first()).toBeVisible({ timeout: 8000 });
        await expect(page.locator('table tbody tr')).toHaveCount(0);
    });

    // --- Bulk action flows ---

    test('bulk publish action appears in bulk action bar', async ({ page }) => {
        await page.goto('/admin/article');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table thead input[type="checkbox"]').check();
        await expect(page.getByText(/selected/i).first()).toBeVisible();
        // Bulk "Publish" action configured in ArticleResource
        await expect(page.getByRole('button', { name: /publish/i }).or(page.getByText(/publish/i)).first()).toBeVisible();
    });

    test('unchecking all rows after bulk select hides bulk bar', async ({ page }) => {
        await page.goto('/admin/article');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const headerCheckbox = page.locator('table thead input[type="checkbox"]');
        await headerCheckbox.check();
        await expect(page.getByText(/selected/i).first()).toBeVisible();
        await headerCheckbox.uncheck();
        // The bar stays in the DOM reading "0 item(s) selected" and is hidden,
        // so assert on visibility rather than on element count.
        await expect(page.getByText(/selected/i).first()).toBeHidden();
    });

    // --- Export ---

    test('export CSV triggers a file download', async ({ page }) => {
        await page.goto('/admin/article');
        const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
        await page.getByText(/export csv/i).first().click();
        const download = await downloadPromise;
        expect(download.suggestedFilename()).toMatch(/\.(csv|xlsx)$/i);
    });

    // --- Edit ---

    test('edit article updates title reflected in list', async ({ page }) => {
        // A dedicated article rather than "the first row": articleBuilder.spec.ts
        // runs right after on the same fixture load, and editing a row neither
        // test created would leave the other reading a title it did not expect
        // (BKL-327).
        const sourceTitle = `E2E Edit Source ${Date.now()}`;
        await page.goto('/admin/article/new');
        const createContentTab = page.getByRole('tab', { name: /content/i });
        await expect(createContentTab).toBeVisible();
        await createContentTab.click();
        await page.locator('input[name*="[title]"]').fill(sourceTitle);
        await Promise.all([
            page.waitForURL((url) => !url.pathname.endsWith('/new')),
            page.getByRole('button', { name: 'Create', exact: true }).click(),
        ]);

        await page.goto('/admin/article');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const articleRow = page.locator('table tbody tr').filter({ hasText: sourceTitle }).first();
        await expect(articleRow).toBeVisible({ timeout: 8000 });

        const editLink = articleRow.getByRole('link', { name: /^edit$/i });
        await editLink.click();
        await page.waitForURL(/\/admin\/article\/[^/]+\/edit/);

        // ArticleResource puts the title in its Content form tab: make it the active one
        const contentTab = page.getByRole('tab', { name: /content/i });
        await expect(contentTab).toBeVisible();
        await contentTab.click();

        const titleInput = page.locator('input[name*="[title]"]');
        await expect(titleInput).toBeVisible({ timeout: 5000 });
        const updatedTitle = `E2E Edited ${Date.now()}`;
        await titleInput.fill(updatedTitle);

        await page.getByRole('button', { name: /^save$/i }).click();
        // After save, we are on the show or list page — verify title is present
        await expect(page.locator('main').getByText(updatedTitle).first()).toBeVisible({ timeout: 8000 });
    });

    // --- Delete ---

    test('delete article removes it from the list', async ({ page }) => {
        // Create a dedicated article to delete
        const title = `E2E Delete ${Date.now()}`;
        await page.goto('/admin/article/new');
        const contentTab = page.getByRole('tab', { name: /content/i });
        await expect(contentTab).toBeVisible();
        await contentTab.click();
        await page.locator('input[name*="[title]"]').fill(title);
        // The Create click and the navigation away from /new race (BKL-327): a
        // goto fired before the request settles can land on the list before the
        // record exists there.
        await Promise.all([
            page.waitForURL((url) => !url.pathname.endsWith('/new')),
            page.getByRole('button', { name: 'Create', exact: true }).click(),
        ]);
        // After create, navigate to list
        await page.goto('/admin/article');
        // Wait for list to load and find the created article row
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        // Find the row containing the created title
        const articleRow = page.locator('table tbody tr').filter({ hasText: title }).first();
        await expect(articleRow).toBeVisible({ timeout: 8000 });

        // Click the Delete button in that row (opens confirm modal)
        await articleRow.getByRole('button', { name: /delete/i }).click();

        // Confirm deletion in the confirm dialog (aria-labelledby="confirm-delete-title")
        const dialog = page.getByRole('dialog', { name: /confirm deletion/i });
        await expect(dialog).toBeVisible({ timeout: 5000 });
        await dialog.getByRole('button', { name: /delete/i }).click();

        // Article should no longer appear in the list
        await expect(page.locator('table tbody tr').filter({ hasText: title })).toHaveCount(0, { timeout: 8000 });
    });

    // --- Row link ---

    test('clicking a plain data cell navigates to Show page', async ({ page }) => {
        await page.goto('/admin/article');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
        expect(showUrl).toBeTruthy();

        // Click a non-interactive cell (not checkbox, not action buttons)
        const cell = firstRow.locator('td:not(:has(a, button, input, select, textarea, label))').first();
        await cell.click();
        await page.waitForURL(showUrl!);
        expect(page.url()).toContain(showUrl!);
    });

    // --- Show page — relation manager Comments ---

    test('show page renders relation manager Comments section', async ({ page }) => {
        await page.goto('/admin/article');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/article\//);

        // Relation manager section is rendered with id="relation-comments"
        const relationSection = page.locator('#relation-comments');
        await expect(relationSection).toBeVisible({ timeout: 8000 });

        // Table headers: Author, Content (from comment.field.author / comment.field.content)
        await expect(relationSection.getByText(/author/i).first()).toBeVisible();
        await expect(relationSection.getByText(/content/i).first()).toBeVisible();
    });

    test('show page relation manager Comments has View all and Add links', async ({ page }) => {
        await page.goto('/admin/article');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/article\//);

        const relationSection = page.locator('#relation-comments');
        await expect(relationSection).toBeVisible({ timeout: 8000 });

        // "View all" link to dedicated relation list page
        await expect(relationSection.getByRole('link', { name: /view all/i })).toBeVisible();
        // "Add" link to create a new comment
        await expect(relationSection.getByRole('link', { name: /add/i })).toBeVisible();
    });

    // --- Show page — infolist completeness ---

    test('show page infolist renders Overview and Structured Data sections', async ({ page }) => {
        await page.goto('/admin/article');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/article\//);

        // Overview section
        await expect(page.locator('main').getByText(/overview/i).first()).toBeVisible();
        // Structured Data section
        await expect(page.locator('main').getByText(/structured data/i).first()).toBeVisible();
    });
});
