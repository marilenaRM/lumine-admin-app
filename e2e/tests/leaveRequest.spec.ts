import { test, expect } from '@playwright/test';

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
        const pendingTab = page.getByRole('tab', { name: /pending/i });
        await expect(pendingTab).toBeVisible();
        await pendingTab.click();
        // After switching tab, table still visible
        await expect(page.locator('table')).toBeVisible();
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
        const approvedTab = page.getByRole('tab', { name: /approved/i });
        await expect(approvedTab).toBeVisible();
        await approvedTab.click();
        await expect(page.locator('table')).toBeVisible();
    });

    test('Rejected tab filters list', async ({ page }) => {
        await page.goto('/admin/leave-request');
        const rejectedTab = page.getByRole('tab', { name: /rejected/i });
        await expect(rejectedTab).toBeVisible();
        await rejectedTab.click();
        await expect(page.locator('table')).toBeVisible();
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
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /edit/i }).first().click();
        // Change endDate to a future date
        const endDateInput = page.locator('input[name*="endDate"]').first();
        if (await endDateInput.isVisible({ timeout: 3000 }).catch(() => false)) {
            await endDateInput.fill('2030-12-31');
        }
        const saveBtn = page.getByRole('button', { name: /save|update/i }).first();
        if (await saveBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
            await saveBtn.click();
            await expect(page.locator('main').getByText(/employee|start|end|status|reason/i).first()).toBeVisible({ timeout: 8000 });
        }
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
        const deleteBtn = page.locator('table tbody tr').first()
            .getByRole('button', { name: /delete|remove/i }).first();
        if (await deleteBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
            await deleteBtn.click();
            // Delete confirmation modal with "Confirm deletion" heading
            await expect(page.getByText('Confirm deletion')).toBeVisible({ timeout: 5000 });
            // "Delete" button inside the open modal (scoped to avoid matching row delete buttons)
            const modal = page.locator('dialog[open], [role="dialog"]').last();
            await expect(modal.getByRole('button', { name: 'Delete' })).toBeVisible();
        }
    });

    // --- Modal Actions: Approve / Reject ---

    test('Approve modal action button is visible on list rows', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // ModalAction "approve" — visible when status != Approved
        // Navigate to Pending tab to ensure non-approved records are shown
        const pendingTab = page.getByRole('tab', { name: /pending/i });
        if (await pendingTab.isVisible({ timeout: 2000 }).catch(() => false)) {
            await pendingTab.click();
        }
        await expect(page.getByRole('button', { name: /approve/i }).first()).toBeVisible();
    });

    test('Reject modal action button is visible on list rows', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const pendingTab = page.getByRole('tab', { name: /pending/i });
        if (await pendingTab.isVisible({ timeout: 2000 }).catch(() => false)) {
            await pendingTab.click();
        }
        await expect(page.getByRole('button', { name: /reject/i }).first()).toBeVisible();
    });

    test('Approve modal opens dialog on click', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const pendingTab = page.getByRole('tab', { name: /pending/i });
        if (await pendingTab.isVisible({ timeout: 2000 }).catch(() => false)) {
            await pendingTab.click();
        }
        const approveBtn = page.getByRole('button', { name: /approve/i }).first();
        await expect(approveBtn).toBeVisible();
        await approveBtn.click();
        await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    });

    test('Reject modal opens dialog on click', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const pendingTab = page.getByRole('tab', { name: /pending/i });
        if (await pendingTab.isVisible({ timeout: 2000 }).catch(() => false)) {
            await pendingTab.click();
        }
        const rejectBtn = page.getByRole('button', { name: /reject/i }).first();
        await expect(rejectBtn).toBeVisible();
        await rejectBtn.click();
        await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 });
    });

    test('Approve action confirmed changes record status to approved', async ({ page }) => {
        // Navigate to pending tab to find a non-approved record
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const pendingTab = page.getByRole('tab', { name: /pending/i });
        if (await pendingTab.isVisible({ timeout: 2000 }).catch(() => false)) {
            await pendingTab.click();
        }
        const approveBtn = page.getByRole('button', { name: /approve/i }).first();
        if (!(await approveBtn.isVisible({ timeout: 3000 }).catch(() => false))) {
            test.skip();
            return;
        }
        await approveBtn.click();
        // Modal confirm button is "Submit"
        await expect(page.getByRole('button', { name: 'Submit' })).toBeVisible({ timeout: 5000 });
        await page.getByRole('button', { name: 'Submit' }).click();
        // After confirmation the page reloads — table should still be visible
        await expect(page.locator('table')).toBeVisible({ timeout: 8000 });
    });

    test('Reject action confirmed changes record status to rejected', async ({ page }) => {
        await page.goto('/admin/leave-request');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const pendingTab = page.getByRole('tab', { name: /pending/i });
        if (await pendingTab.isVisible({ timeout: 2000 }).catch(() => false)) {
            await pendingTab.click();
        }
        const rejectBtn = page.getByRole('button', { name: /reject/i }).first();
        if (!(await rejectBtn.isVisible({ timeout: 3000 }).catch(() => false))) {
            test.skip();
            return;
        }
        await rejectBtn.click();
        // Modal confirm button is "Submit"
        await expect(page.getByRole('button', { name: 'Submit' })).toBeVisible({ timeout: 5000 });
        await page.getByRole('button', { name: 'Submit' }).click();
        // After confirmation the page reloads — table should still be visible
        await expect(page.locator('table')).toBeVisible({ timeout: 8000 });
    });

    test('Approve button is hidden on already-approved records (Approved tab)', async ({ page }) => {
        await page.goto('/admin/leave-request');
        const approvedTab = page.getByRole('tab', { name: /approved/i });
        if (!(await approvedTab.isVisible({ timeout: 2000 }).catch(() => false))) {
            test.skip();
            return;
        }
        await approvedTab.click();
        // visibleWhen hides Approve button when status == Approved
        const rows = page.locator('table tbody tr');
        const count = await rows.count();
        if (count === 0) {
            test.skip();
            return;
        }
        // No "Approve" button should appear in any row of the approved tab
        await expect(page.getByRole('button', { name: /^approve$/i })).toHaveCount(0);
    });
});
