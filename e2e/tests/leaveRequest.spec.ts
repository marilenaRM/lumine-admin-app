import { test, expect, type Page } from '@playwright/test';
import { signIn } from '../signIn';
import { switchTableTab } from '../switchTableTab';

/**
 * Creates a leave request through the real create form and returns its id.
 *
 * The full run loads the fixtures once, so "the first pending row" may already
 * have been settled by an earlier test: the specs that change a status work on
 * a record of their own. "Save and continue editing" lands on the edit page,
 * whose URL carries the new id (plain "Create" redirects to the list).
 */
async function createLeaveRequest(page: Page, status: 'pending' | 'approved'): Promise<string> {
    await page.goto('/admin/leave-request/new');
    await page.locator('select[name="form[employee]"]').selectOption({ index: 1 });
    await page.locator('input[name="form[startDate]"]').fill('2031-03-02');
    await page.locator('input[name="form[endDate]"]').fill('2031-03-06');
    await page.locator('textarea[name="form[reason]"]').fill(`E2E ${status} ${Date.now()}`);
    await page.locator('select[name="form[status]"]').selectOption(status);
    await page.getByRole('button', { name: 'Save and continue editing' }).click();
    await page.waitForURL(/\/admin\/leave-request\/\d+\/edit/);

    return page.url().match(/\/admin\/leave-request\/(\d+)\/edit/)![1];
}

test.describe('LeaveRequest resource', () => {
    // --- List ---

    test('list renders table with leave requests', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
    });

    test('list table shows employee, startDate, endDate and status columns', async ({ page }) => {
        await page.goto('/admin/leave-request');
        const thead = page.locator('table thead');
        await expect(thead.getByText(/employee/i).first()).toBeVisible();
        await expect(thead.getByText(/start/i).first()).toBeVisible();
        await expect(thead.getByText(/end/i).first()).toBeVisible();
        await expect(thead.getByText(/status/i).first()).toBeVisible();
    });

    test('status column renders colored badge', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // EnumField with colors renders a badge/pill element
        const badge = page.locator('table tbody tr').first().locator(
            '[class*="badge"], [class*="pill"], [class*="tag"], [class*="yellow"], [class*="green"], [class*="red"]'
        ).first();
        await expect(badge).toBeVisible();
    });

    // --- Table Tabs ---

    test('table tabs render All / Pending / Approved / Rejected', async ({ page }) => {
        await page.goto('/admin/leave-request');
        const tabs = page.getByRole('tab');
        await expect(tabs.first()).toBeVisible();
        // Verify at least 4 tabs exist (All, Pending, Approved, Rejected)
        await expect(tabs).toHaveCount(4);
    });

    test('Pending tab filters list to pending records', async ({ page }) => {
        await page.goto('/admin/leave-request');
        const rows = page.locator('table tbody tr');

        // Sophie Lambert's leave request is Approved in fixtures: it must leave
        // the list on the Pending tab.
        const lambertRow = rows.filter({ hasText: 'Lambert' });
        await expect(lambertRow).toHaveCount(1);

        await switchTableTab(page, 'pending');

        // Load-bearing: the count of 0 below also holds for a row that was never
        // in the table, so it only proves the Pending scope hid Lambert because
        // the count of 1 above proved her present first.
        await expect(lambertRow).toHaveCount(0);

        await expect(async () => {
            const count = await rows.count();
            expect(count).toBeGreaterThan(0);
            for (let i = 0; i < count; i++) {
                await expect(rows.nth(i)).toContainText(/pending/i);
            }
        }).toPass({ timeout: 8000 });
    });

    test('Pending tab has a badge with count', async ({ page }) => {
        await page.goto('/admin/leave-request');
        const pendingTab = page.getByRole('tab', { name: /pending/i });
        await expect(pendingTab).toBeVisible();
        // withBadge() adds a count indicator inside the tab
        const badge = pendingTab.locator('[class*="badge"], [class*="count"], span').first();
        await expect(badge).toBeVisible();
    });

    test('Approved tab filters list', async ({ page }) => {
        await page.goto('/admin/leave-request');
        const rows = page.locator('table tbody tr');

        // Camille Moreau's leave request is Pending in fixtures: it must leave
        // the list on the Approved tab.
        const moreauRow = rows.filter({ hasText: 'Moreau' });
        await expect(moreauRow).toHaveCount(1);

        await switchTableTab(page, 'approved');

        // Load-bearing: see the Pending tab test above for why this count of 0
        // proves the scope hid Moreau rather than never having found her.
        await expect(moreauRow).toHaveCount(0);

        await expect(async () => {
            const count = await rows.count();
            expect(count).toBeGreaterThan(0);
            for (let i = 0; i < count; i++) {
                await expect(rows.nth(i)).toContainText(/approved/i);
            }
        }).toPass({ timeout: 8000 });
    });

    test('Rejected tab filters list', async ({ page }) => {
        await page.goto('/admin/leave-request');
        const rows = page.locator('table tbody tr');

        // Nicolas Blanc's leave request is Pending in fixtures: it must leave
        // the list on the Rejected tab.
        const blancRow = rows.filter({ hasText: 'Blanc' });
        await expect(blancRow).toHaveCount(1);

        await switchTableTab(page, 'rejected');

        // Load-bearing: see the Pending tab test above for why this count of 0
        // proves the scope hid Blanc rather than never having found him.
        await expect(blancRow).toHaveCount(0);

        await expect(async () => {
            const count = await rows.count();
            expect(count).toBeGreaterThan(0);
            for (let i = 0; i < count; i++) {
                await expect(rows.nth(i)).toContainText(/rejected/i);
            }
        }).toPass({ timeout: 8000 });
    });

    // --- Filters ---

    test('filter panel renders status select filter', async ({ page }) => {
        await page.goto('/admin/leave-request');
        // SelectFilter on status — look for a select or filter area
        const statusSelect = page.locator('select[name*="status"]').first()
            .or(page.locator('label', { hasText: /status/i }).first());
        await expect(statusSelect).toBeVisible();
    });

    test('status filter narrows results', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        // Filters render as <select data-model="on(change)|filters.<name>">
        // (bundle ResourceList.html.twig) — they carry no name attribute.
        const statusFilter = page.locator('select[data-model*="filters.status"]').first();
        await expect(statusFilter).toBeVisible();

        const pendingValue = await statusFilter
            .locator('option', { hasText: /pending/i })
            .first()
            .getAttribute('value');
        expect(pendingValue).toBeTruthy();

        const liveUpdate = page.waitForResponse(
            (response) => response.url().includes('/_components/') && response.url().includes('ResourceList'),
            { timeout: 10_000 },
        );
        await statusFilter.selectOption(pendingValue!);
        await liveUpdate;

        // Fixtures include pending leave requests: the filter must keep rows,
        // and every remaining row must show the Pending status.
        await expect(async () => {
            const rows = page.locator('table tbody tr');
            const count = await rows.count();
            expect(count).toBeGreaterThan(0);
            for (let i = 0; i < count; i++) {
                await expect(rows.nth(i)).toContainText(/pending/i);
            }
        }).toPass({ timeout: 8000 });
    });

    // --- startDate / endDate sortable columns ---

    test('startDate column header has sort link', async ({ page }) => {
        await page.goto('/admin/leave-request');
        const sortLink = page.locator('table thead a[href*="startDate"], table thead a[href*="sort"]').first()
            .or(page.locator('table thead th[aria-sort]').first());
        await expect(sortLink).toBeVisible();
    });

    // --- Create ---

    test('New button navigates to create form', async ({ page }) => {
        await page.goto('/admin/leave-request');
        const newBtn = page.getByRole('link', { name: /new/i }).or(page.getByRole('button', { name: /new/i })).first();
        await expect(newBtn).toBeVisible();
        await newBtn.click();
        await expect(page).toHaveURL(/leave-request\/new/);
    });

    test('create form renders employee relation field', async ({ page }) => {
        await page.goto('/admin/leave-request/new');
        // RelationField renders an autocomplete/select input — use specific form name attribute
        const employeeField = page.locator('select[name*="employee"], input[name*="employee"]').first()
            .or(page.getByLabel('Employee', { exact: true }).first());
        await expect(employeeField).toBeVisible();
    });

    test('create form renders date fields', async ({ page }) => {
        await page.goto('/admin/leave-request/new');
        await expect(page.locator('input[type="date"], input[name*="Date"]').first()).toBeVisible();
    });

    test('create form renders reason textarea', async ({ page }) => {
        await page.goto('/admin/leave-request/new');
        const reason = page.locator('textarea[name*="reason"]').first()
            .or(page.getByLabel(/reason/i).first());
        await expect(reason).toBeVisible();
    });

    test('create form renders status field', async ({ page }) => {
        await page.goto('/admin/leave-request/new');
        // Use the specific form field — select with name containing "status"
        const statusField = page.locator('select[name*="status"], input[name*="status"]').first()
            .or(page.getByLabel('Status', { exact: true }).first());
        await expect(statusField).toBeVisible();
    });

    test('create form has a Create/Save button', async ({ page }) => {
        await page.goto('/admin/leave-request/new');
        await expect(page.getByRole('button', { name: /create|save/i }).first()).toBeVisible();
    });

    // --- Show page ---

    test('row link navigates to show page', async ({ page }) => {
        await page.goto('/admin/leave-request');
        const firstRow = page.locator('table tbody tr[data-controller~="lumine-row-link"]').first();
        await expect(firstRow).toBeVisible();
        const showUrl = await firstRow.getAttribute('data-lumine-row-link-url-value');
        expect(showUrl).toBeTruthy();
        const cell = firstRow.locator('td:not(:has(a, button, input, select, textarea, label))').first();
        await cell.click();
        await page.waitForURL(showUrl!);
        expect(page.url()).toContain(showUrl!);
    });

    test('show page renders employee, dates and status', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await expect(page.locator('main').getByText(/employee|start|end|status/i).first()).toBeVisible();
    });

    test('show page renders reason field (hidden on index)', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        // reason is hideOnIndex → only visible in show/edit
        await expect(page.getByText(/reason/i).first()).toBeVisible();
    });

    test('show page has Edit action', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await expect(
            page.getByRole('link', { name: /edit/i }).or(page.getByRole('button', { name: /edit/i })).first()
        ).toBeVisible();
    });

    // --- Edit ---

    test('edit form renders with pre-filled date fields', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).first().click();
        await expect(page.locator('input[type="date"], input[name*="Date"]').first()).toBeVisible();
    });

    test('edit form save redirects back', async ({ page }) => {
        // A record of its own, ending 06/03/2031: the fixture rows stay untouched
        const id = await createLeaveRequest(page, 'pending');
        await page.goto('/admin/leave-request');
        const row = page.locator(`#row-${id}`);
        await expect(row).toBeVisible();
        await row.getByRole('link', { name: /^edit$/i }).click();
        // Type only once lumine-dirty-form has snapshotted the form, or the edit is
        // baked into its baseline and Save stays disabled (see category.spec.ts).
        await expect(
            page.locator('form[data-lumine-dirty-form-ready][data-lumine-form-guard-ready]'),
        ).toBeAttached();
        // Move endDate a week later, still after the 02/03/2031 start date
        const endDateInput = page.locator('input[name*="endDate"]').first();
        await expect(endDateInput).toBeVisible();
        await endDateInput.fill('2031-03-13');
        const saveBtn = page.getByRole('button', { name: /^save$/i });
        await expect(saveBtn).toBeVisible();
        await saveBtn.click();
        // The edit URL ends with its _redirect=/admin/leave-request query, so compare
        // pathnames; back on the list, the record shows the new end date.
        await expect(page).toHaveURL((url) => url.pathname === '/admin/leave-request');
        await expect(row).toContainText('13/03/2031');
    });

    // --- Delete ---

    test('delete action is present in row actions', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // DeleteAction renders a button/link in the row actions
        const deleteBtn = page.locator('table tbody tr').first()
            .getByRole('button', { name: /delete|remove/i })
            .or(page.locator('table tbody tr').first().getByRole('link', { name: /delete|remove/i }))
            .first();
        await expect(deleteBtn).toBeVisible();
    });

    test('delete action shows confirmation modal', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // DeleteAction carries no role requirement here: every row renders it
        const deleteBtn = page.locator('table tbody tr').first()
            .getByRole('button', { name: /delete|remove/i }).first();
        await expect(deleteBtn).toBeVisible();
        await deleteBtn.click();
        // Delete confirmation modal with "Confirm deletion" heading
        await expect(page.getByText('Confirm deletion')).toBeVisible({ timeout: 5000 });
        // "Delete" button inside the open modal (scoped to avoid matching row delete buttons)
        const modal = page.locator('dialog[open], [role="dialog"]').last();
        await expect(modal.getByRole('button', { name: 'Delete' })).toBeVisible();
    });

    // --- Modal Actions: Approve / Reject ---

    test('Approve modal action button is visible on list rows', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // ModalAction "approve" — visible when status != Approved.
        // The Pending tab lists only non-approved records, so every row carries it
        // (the All tab also lists approved rows, which do not).
        await switchTableTab(page, 'pending');
        const rows = page.locator('table tbody tr');
        await expect(rows.first()).toBeVisible();
        const rowCount = await rows.count();
        await expect(rows.filter({ has: page.getByRole('button', { name: /^approve$/i }) })).toHaveCount(rowCount);
    });

    test('Reject modal action button is visible on list rows', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // Same contract for "reject" (hidden only when status == Rejected)
        await switchTableTab(page, 'pending');
        const rows = page.locator('table tbody tr');
        await expect(rows.first()).toBeVisible();
        const rowCount = await rows.count();
        await expect(rows.filter({ has: page.getByRole('button', { name: /^reject$/i }) })).toHaveCount(rowCount);
    });

    test('Approve modal opens dialog on click', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await switchTableTab(page, 'pending');
        const approveBtn = page.getByRole('button', { name: /approve/i }).first();
        await expect(approveBtn).toBeVisible();
        await approveBtn.click();
        await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    });

    test('Reject modal opens dialog on click', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await switchTableTab(page, 'pending');
        const rejectBtn = page.getByRole('button', { name: /reject/i }).first();
        await expect(rejectBtn).toBeVisible();
        await rejectBtn.click();
        await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    });

    test('Approve action confirmed changes record status to approved', async ({ page }) => {
        const id = await createLeaveRequest(page, 'pending');
        // The list is sorted id DESC: the new record sits on the first page
        await page.goto('/admin/leave-request');
        const row = page.locator(`#row-${id}`);
        await expect(row).toContainText(/pending/i);
        const approveBtn = row.getByRole('button', { name: /^approve$/i });
        await expect(approveBtn).toBeVisible();
        await approveBtn.click();
        // Modal confirm button is "Submit"
        await expect(page.getByRole('button', { name: 'Submit' })).toBeVisible({ timeout: 5000 });
        await page.getByRole('button', { name: 'Submit' }).click();
        // After confirmation the list reloads with the record approved, and
        // visibleWhen has dropped its Approve button
        await expect(row).toContainText(/approved/i, { timeout: 8000 });
        await expect(approveBtn).toHaveCount(0);
    });

    test('Reject action confirmed changes record status to rejected', async ({ page }) => {
        const id = await createLeaveRequest(page, 'pending');
        await page.goto('/admin/leave-request');
        const row = page.locator(`#row-${id}`);
        await expect(row).toContainText(/pending/i);
        const rejectBtn = row.getByRole('button', { name: /^reject$/i });
        await expect(rejectBtn).toBeVisible();
        await rejectBtn.click();
        // Modal confirm button is "Submit"
        await expect(page.getByRole('button', { name: 'Submit' })).toBeVisible({ timeout: 5000 });
        await page.getByRole('button', { name: 'Submit' }).click();
        // After confirmation the list reloads with the record rejected, and
        // visibleWhen has dropped its Reject button
        await expect(row).toContainText(/rejected/i, { timeout: 8000 });
        await expect(rejectBtn).toHaveCount(0);
    });

    test('Approve button is hidden on already-approved records (Approved tab)', async ({ page }) => {
        // An approved record of its own, so the tab cannot be empty — an empty tab
        // would make the absence check below pass for nothing
        const id = await createLeaveRequest(page, 'approved');
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await switchTableTab(page, 'approved');
        await expect(page.locator(`#row-${id}`)).toBeVisible();
        // visibleWhen hides Approve button when status == Approved:
        // no "Approve" button should appear in any row of the approved tab
        await expect(page.getByRole('button', { name: /^approve$/i })).toHaveCount(0);
    });
});

test.describe('LeaveRequest — AfterCreate listener (BKL-310)', () => {
    /**
     * App\EventSubscriber\LeaveRequestNotifier listens to the bundle's
     * AfterCreate event. Notifications live in the server-side session, and every
     * chromium spec shares the admin session (auth.setup.ts), which the pending
     * creations above already filled: this test signs in to a session of its own.
     */
    test('creating a pending leave request pushes one bell notification, an approved one none', async ({ browser }) => {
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

            await createLeaveRequest(page, 'approved');
            const pendingId = await createLeaveRequest(page, 'pending');

            // Two creations, one notification: the listener fired for the pending
            // request and its status guard skipped the approved one.
            await expect(badge).toHaveText('1');
            await expect(items).toHaveCount(1);
            await expect(items.first()).toContainText(`Leave request #${pendingId} from `);
        } finally {
            await ctx.close();
        }
    });
});
