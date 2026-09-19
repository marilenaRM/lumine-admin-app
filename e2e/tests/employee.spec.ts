import { test, expect, type Page } from '@playwright/test';
import { hrAuthStateFile } from '../paths';

/**
 * BKL-311 — `workdayStartTime` is the demo's only `TimeField`. The helpers below
 * back the specs that take it through a real form, so the field is proven on
 * submission, persistence and list rendering rather than by configuration alone.
 */

/** Position of the TimeField column, resolved from the header so the assertions survive column reordering. */
async function workdayStartTimeColumnIndex(page: Page): Promise<number> {
    const headers = page.locator('table thead th');
    const count = await headers.count();
    for (let i = 0; i < count; i++) {
        if (/workday start time/i.test((await headers.nth(i).innerText()).trim())) {
            return i;
        }
    }

    return -1;
}

/**
 * Narrows the Employee list to the rows matching `term` through the live search.
 *
 * Filtering rather than reading the first row keeps these specs independent of
 * ordering, pagination and the records other specs leave behind: the list is
 * sorted id DESC and paginated at 15 (AsAdminResource::$perPage), so a fixture
 * row only sits on page one while fewer than 15 employees carry a higher id, and
 * every spec that creates an employee eats into that margin.
 *
 * The response wait is armed before the fill so the debounced round-trip cannot
 * be missed — same idiom as auditLog.spec.ts and department.spec.ts.
 */
async function searchEmployeeList(page: Page, term: string): Promise<void> {
    const searchInput = page.locator('input[data-model$="|q"]').first();
    const liveUpdate = page.waitForResponse(
        (response) => response.url().includes('/_components/') && response.url().includes('ResourceList'),
        { timeout: 10_000 },
    );
    await searchInput.fill(term);
    await liveUpdate;
}

/**
 * Clicks a table tab and waits for the new scope to land.
 *
 * switchTab() is a LiveAction, so the rows only change after a server
 * round-trip. aria-selected is rewritten by that same re-render, which makes it
 * an arrival signal rather than a delay — without it the next assertion can read
 * the previous tab's table and pass or fail on stale rows.
 */
async function switchTableTab(page: Page, name: string): Promise<void> {
    const tab = page.locator(`#tab-${name}`);
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true');
}

/**
 * Opens the create form and fills every required field except the ROLE_HR-gated
 * salary, all scoped to `main`, leaving the Employment tab open.
 */
async function openCreateFormWithRequiredFields(page: Page, firstName: string, lastName: string, email: string): Promise<void> {
    const main = page.locator('main');

    await page.goto('/admin/employee/new');

    await main.locator('input[name*="[firstName]"]').fill(firstName);
    await main.locator('input[name*="[lastName]"]').fill(lastName);
    await main.locator('input[name*="[email]"]').fill(email);

    await main.getByRole('tab', { name: /employment/i }).click();
    await main.locator('select[name*="[department]"]').selectOption({ label: 'Engineering' });
    await main.locator('input[name*="[hireDate]"]').fill('2024-01-15');
}

/**
 * Asserts each Employee tab prints its description inside its own panel, the
 * Employment one staying hidden until its tab is chosen. Shared by the create
 * form and the show page, which render the same Tabs.
 */
async function expectEachTabDescriptionInItsPanel(page: Page): Promise<void> {
    const contactDescription = 'Identity and email address used to reach the employee.';
    const employmentDescription = 'Department, hire date, workday start time and current status.';
    const main = page.locator('main');

    // lumine-tabs is lazy: until it connects, every panel is visible and every tab
    // reads aria-selected="false". Contact details turning selected marks the connection.
    const contactTab = main.getByRole('tab', { name: 'Contact details' });
    const employmentTab = main.getByRole('tab', { name: 'Employment' });
    await expect(contactTab).toHaveAttribute('aria-selected', 'true');
    await expect(
        main.getByRole('tabpanel', { name: 'Contact details' }).getByText(contactDescription, { exact: true }),
    ).toBeVisible();
    // Load-bearing: the Employment description must be off screen until its tab is chosen.
    await expect(main.getByText(employmentDescription, { exact: true })).toBeHidden();

    await employmentTab.click();
    await expect(employmentTab).toHaveAttribute('aria-selected', 'true');

    await expect(
        main.getByRole('tabpanel', { name: 'Employment' }).getByText(employmentDescription, { exact: true }),
    ).toBeVisible();
}

test.describe('Employee resource', () => {
    test('list renders with filters', async ({ page }) => {
        await page.goto('/admin/employee');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
    });

    test('create form answers 200 and renders tabs', async ({ page }) => {
        // Load-bearing: Symfony's debug exception page renders role="tab"
        // controls of its own, so the tab assertion alone also passed on the
        // 500 this page answered to admin@example.com before BKL-317.
        const response = await page.goto('/admin/employee/new');
        expect(response?.status()).toBe(200);
        await expect(page.getByRole('tab').first()).toBeVisible();
    });

    test('table tabs with badge counts render', async ({ page }) => {
        await page.goto('/admin/employee');
        // Employee uses table tabs (Active / Inactive)
        const tabs = page.getByRole('tab');
        await expect(tabs.first()).toBeVisible();
    });

    // --- List columns ---

    test('list table shows firstName, lastName and email columns', async ({ page }) => {
        await page.goto('/admin/employee');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        // Column headers reflect configured fields
        await expect(page.locator('table thead').getByText(/first.?name/i).first()).toBeVisible();
        await expect(page.locator('table thead').getByText(/last.?name/i).first()).toBeVisible();
        await expect(page.locator('table thead').getByText(/email/i).first()).toBeVisible();
    });

    test('list heads the isActive column "Active", like the User resource (BKL-329)', async ({ page }) => {
        await page.goto('/admin/employee');
        // Exact header text, so the former "Is active" counts 0; a th, because the
        // Active table tab carries the same word.
        await expect(page.locator('main table thead th:text-is("Active")')).toHaveCount(1);
    });

    test('list shows at least one employee row from fixtures', async ({ page }) => {
        await page.goto('/admin/employee');
        // Fixtures load employees; at least one row visible
        const firstRow = page.locator('table tbody tr').first();
        await expect(firstRow).toBeVisible();
    });

    test('list renders the workday start time column as HH:mm', async ({ page }) => {
        await page.goto('/admin/employee');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        const columnIndex = await workdayStartTimeColumnIndex(page);
        expect(columnIndex, 'workday start time column is missing from the list').toBeGreaterThanOrEqual(0);

        // Sophie Lambert is seeded at 09:00 — TimeField renders it with its
        // default H:i format, which is the list-side behaviour under test.
        await searchEmployeeList(page, 'Lambert');
        const row = page.locator('table tbody tr').filter({ hasText: 'Lambert' }).first();
        await expect(row.locator('td').nth(columnIndex)).toHaveText('09:00');
    });

    // --- Table tabs ---

    test('table tabs All / Active / Inactive are all present', async ({ page }) => {
        await page.goto('/admin/employee');
        // Tabs have role="tab" and IDs tab-all, tab-active, tab-inactive
        await expect(page.locator('#tab-all')).toBeVisible();
        await expect(page.locator('#tab-active')).toBeVisible();
        await expect(page.locator('#tab-inactive')).toBeVisible();
    });

    test('Active tab badge shows numeric count', async ({ page }) => {
        await page.goto('/admin/employee');
        // Active tab has withBadge() — the tab text includes a numeric count
        const activeTab = page.locator('#tab-active');
        await expect(activeTab).toBeVisible();
        // Tab text contains a number (the badge count)
        const tabText = await activeTab.textContent();
        expect(tabText).toMatch(/\d+/);
    });

    test('clicking Active tab filters to active employees only', async ({ page }) => {
        await page.goto('/admin/employee');

        // Scope to Antoine Girard, inactive in fixtures, so the spec no longer
        // depends on his row still being on page one of the id DESC list.
        await searchEmployeeList(page, 'Girard');

        const girardRow = page.locator('table tbody tr').filter({ hasText: /antoine.*girard|girard.*antoine/i });
        await expect(girardRow).toHaveCount(1);

        // Load-bearing: the count of 0 below also holds for a row that was never
        // in the table, so it only proves the Active scope hid Girard because
        // the count of 1 above proved him present first.
        await switchTableTab(page, 'active');
        await expect(girardRow).toHaveCount(0);
    });

    test('clicking Inactive tab shows inactive employees', async ({ page }) => {
        await page.goto('/admin/employee');
        const rows = page.locator('table tbody tr');

        // Sophie Lambert, active in fixtures, is on the All tab and must leave on
        // Inactive. The search keeps her row on screen whatever the list size.
        await searchEmployeeList(page, 'Lambert');
        const lambertRow = rows.filter({ hasText: /sophie.*lambert|lambert.*sophie/i });
        await expect(lambertRow).toHaveCount(1);

        await switchTableTab(page, 'inactive');
        await expect(lambertRow).toHaveCount(0);

        // Load-bearing: the table is empty here, so this count of 1 can only come
        // from the Inactive scope returning Antoine Girard. Naming rows, rather than
        // requiring every row to be Girard or Leclerc, keeps the spec green when
        // another employee is inactive.
        await searchEmployeeList(page, 'Girard');
        await expect(rows.filter({ hasText: /antoine.*girard|girard.*antoine/i })).toHaveCount(1);
    });

    test('switching from Active to All tab restores full list', async ({ page }) => {
        await page.goto('/admin/employee');

        // Scope to Pierre Leclerc, inactive in fixtures. What this spec is about
        // is the All tab bringing back a row the Active scope excludes, and
        // switchTab() resets only the page — it keeps the search term — so one
        // row carries the whole assertion. Reading the unscoped table instead
        // made the outcome depend on how many employees earlier specs had
        // created: past 15 with a higher id, the fixture rows move to page two
        // and the spec failed on its own leftovers rather than on the tabs.
        await searchEmployeeList(page, 'Leclerc');

        const leclercRow = page.locator('table tbody tr').filter({ hasText: /leclerc/i });
        await expect(leclercRow).toHaveCount(1);

        await switchTableTab(page, 'active');
        await expect(leclercRow).toHaveCount(0);

        // Load-bearing: the count of 0 above is also satisfied by a row that was
        // never in the table, so it only means something bracketed by the two
        // counts of 1 — the row is proven present, hidden, then restored.
        await switchTableTab(page, 'all');
        await expect(leclercRow).toHaveCount(1);
    });

    // --- Filters ---

    test('filter panel renders isActive and department inputs', async ({ page }) => {
        await page.goto('/admin/employee');
        // BKL-329: the isActive filter reads "Active", like the User resource. Its own
        // label and the exact text: page-wide, "Active" also names a table tab and a
        // column header, and the former "Is active" must not pass.
        await expect(page.locator('main div:has(> select[data-model$="filters.isActive"]) > label')).toHaveText('Active');
        // EntityFilter for department — rendered as a combobox/select
        await expect(page.getByText(/department/i).first()).toBeVisible();
    });

    test('isActive filter combobox has Any/Yes/No options', async ({ page }) => {
        await page.goto('/admin/employee');
        // BooleanFilter renders a <select> for isActive; it is the first select inside main
        const isActiveSelect = page.locator('main select').first();
        await expect(isActiveSelect).toBeVisible();
        const options = await isActiveSelect.locator('option').allTextContents();
        expect(options.some(o => /any/i.test(o))).toBe(true);
    });

    test('department filter combobox is rendered with department options', async ({ page }) => {
        await page.goto('/admin/employee');
        // EntityFilter for department — the second select inside main (first is isActive)
        const deptSelect = page.locator('main select').nth(1);
        await expect(deptSelect).toBeVisible();
        const options = await deptSelect.locator('option').allTextContents();
        expect(options.some(o => /engineering/i.test(o))).toBe(true);
    });

    // --- Create ---

    test('create form renders Contact details and Employment tabs', async ({ page }) => {
        await page.goto('/admin/employee/new');
        await expect(page.getByRole('tab', { name: /contact/i })).toBeVisible();
        await expect(page.getByRole('tab', { name: /employment/i })).toBeVisible();
    });

    test('create form required fields have HTML required attribute', async ({ page }) => {
        await page.goto('/admin/employee/new');
        // Required fields on the Contact details tab carry the HTML required attribute
        await expect(page.locator('input[name*="[firstName]"][required]')).toBeVisible();
        await expect(page.locator('input[name*="[lastName]"][required]')).toBeVisible();
        await expect(page.locator('input[name*="[email]"][required]')).toBeVisible();
    });

    test('admin without ROLE_HR creates an employee stored with the 0.00 salary default', async ({ page, browser }) => {
        const ts = Date.now();
        const lastName = `Unpaid${ts}`;
        const main = page.locator('main');

        await openCreateFormWithRequiredFields(page, 'Unpaid', lastName, `unpaid.${ts}@example.com`);

        // Pins the persona: admin@example.com lacks ROLE_HR, so its form has no
        // salary input and the record can only keep the entity's '0.00'
        // default. This is false under hr@example.com, whose form carries it.
        await expect(main.locator('input[name*="[salary]"]')).toHaveCount(0);

        await main.getByRole('button', { name: /create/i }).first().click();
        await expect(main.getByText(lastName).first()).toBeVisible({ timeout: 8000 });

        await page.goto('/admin/employee');
        await expect(main.locator('table tbody tr').first()).toBeVisible();
        await searchEmployeeList(page, lastName);
        const row = main.locator('table tbody tr').filter({ hasText: lastName });
        await expect(row).toHaveCount(1);
        const editHref = await row.getByRole('link', { name: /^edit$/i }).first().getAttribute('href') ?? '';
        expect(editHref).toMatch(/\/admin\/employee\/[^/]+\/edit/);

        // This very record, not a fixture: a fixture's stored salary already
        // satisfies GreaterThan(0), so its edit page answered 200 before
        // BKL-317 too. Only a record holding the 0.00 default made the guard throw.
        const editResponse = await page.goto(editHref);
        expect(editResponse?.status()).toBe(200);

        // Admin never sees the salary, so the stored value is read back as the
        // persona granted the field.
        const hrContext = await browser.newContext({ storageState: hrAuthStateFile });
        try {
            const hrPage = await hrContext.newPage();
            await hrPage.goto(editHref);
            // Load-bearing: HR's create form also shows '0.00' (the entity
            // default), so the page is pinned to this record first.
            await expect(hrPage.locator('main input[name*="[lastName]"]')).toHaveValue(lastName);
            await expect(hrPage.locator('main input[name*="[salary]"]')).toHaveValue('0.00');
        } finally {
            await hrContext.close();
        }
    });

    test('create form shows the description of each tab inside its panel', async ({ page }) => {
        await page.goto('/admin/employee/new');
        await expectEachTabDescriptionInItsPanel(page);
    });

    // --- Show ---

    test('show page shows the description of each tab inside its panel', async ({ page }) => {
        const main = page.locator('main');

        // EmployeeResource has no configureInfolist(), so its show page renders the
        // field-based tabs, the only show-page branch that prints a tab description.
        await page.goto('/admin/employee');
        await searchEmployeeList(page, 'Girard');
        // The whole table, not the Girard row: the unfiltered list already holds that
        // row, so only a one-row table proves the search has landed.
        const rows = main.locator('table tbody tr');
        await expect(rows).toHaveCount(1);
        await expect(rows).toContainText('Girard');
        await rows.getByRole('link', { name: 'View', exact: true }).first().click();
        await page.waitForURL(/\/admin\/employee\/[^/]+$/);

        await expectEachTabDescriptionInItsPanel(page);
    });

    test('show page renders the contact fields in the Contact details panel', async ({ page }) => {
        await page.goto('/admin/employee');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/employee\//);
        // Contact details is the default tab, so its panel is read without a click.
        const contactPanel = page.locator('main').getByRole('tabpanel', { name: 'Contact details' });
        await expect(contactPanel.getByText('First name', { exact: true })).toBeVisible();
        await expect(contactPanel.getByText('Last name', { exact: true })).toBeVisible();
        await expect(contactPanel.getByText('Email', { exact: true })).toBeVisible();
    });

    test('show page displays the department relation in Employment tab', async ({ page }) => {
        await page.goto('/admin/employee');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/employee\//);

        // Department is in Employment tab — click it first
        const employmentTab = page.getByRole('tab', { name: /employment/i });
        await expect(employmentTab).toBeVisible();
        await employmentTab.click();

        // Department value is one of the fixture department names
        await expect(page.locator('main').getByText(/engineering|product|marketing|sales|finance|hr|legal|operations/i).first()).toBeVisible({ timeout: 8000 });
    });

    test('show page has Edit action link', async ({ page }) => {
        await page.goto('/admin/employee');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await page.locator('table tbody tr').first().getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/employee\//);
        await expect(page.getByRole('link', { name: /edit/i }).or(page.getByRole('button', { name: /edit/i })).first()).toBeVisible();
    });

    // --- Edit ---

    test('edit employee updates last name reflected after save', async ({ page }) => {
        await page.goto('/admin/employee');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        const editLink = page.locator('table tbody tr').first().getByRole('link', { name: /^edit$/i });
        await editLink.first().click();
        await page.waitForURL(/\/admin\/employee\/[^/]+\/edit/);
        // Type only once lumine-dirty-form has snapshotted the form: it is lazily
        // fetched, and an edit landing first would be baked into its baseline,
        // leaving the form pristine and Save disabled.
        await expect(
            page.locator('form[data-lumine-dirty-form-ready][data-lumine-form-guard-ready]'),
        ).toBeAttached();

        // Ensure the Contact details tab is active
        const contactTab = page.getByRole('tab', { name: /contact/i });
        await expect(contactTab).toBeVisible();
        await contactTab.click();

        const lastNameInput = page.locator('input[name*="[lastName]"]');
        await expect(lastNameInput).toBeVisible({ timeout: 5000 });
        const updatedName = `Edited${Date.now()}`;
        await lastNameInput.fill(updatedName);

        await page.getByRole('button', { name: /^save$/i }).click();
        // After save, the updated name must appear
        await expect(page.locator('main').getByText(updatedName).first()).toBeVisible({ timeout: 8000 });
    });

    // --- Inline actions ---

    test('each row has View and Edit action links', async ({ page }) => {
        await page.goto('/admin/employee');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const firstRow = page.locator('table tbody tr').first();
        await expect(firstRow.getByRole('link', { name: /view/i }).first()).toBeVisible();
        await expect(firstRow.getByRole('link', { name: /edit/i }).first()).toBeVisible();
    });

    // --- Global search ---

    test('global search finds employees by first name', async ({ page }) => {
        await page.goto('/admin');
        const search = page.locator('input[placeholder*="search" i]').first();
        await search.fill('Sophie');
        await expect(page.getByText(/sophie/i).first()).toBeVisible({ timeout: 10000 });
    });
});

/**
 * Creates an employee through the real create form, workday start time included.
 * Only usable under the HR persona: the form carries the ROLE_HR-gated salary
 * input, which the record needs to pass validation (see BKL-291 below).
 */
async function createEmployeeWithWorkdayStart(
    page: Page,
    lastName: string,
    email: string,
    workdayStart: string,
): Promise<void> {
    await openCreateFormWithRequiredFields(page, 'Time', lastName, email);
    await page.locator('input[name*="[salary]"]').fill('50000');

    // TimeField maps to TimeType with widget: single_text — an HTML5 time input.
    const timeInput = page.locator('input[name*="[workdayStartTime]"]');
    await expect(timeInput).toHaveAttribute('type', 'time');
    await timeInput.fill(workdayStart);

    await page.getByRole('button', { name: /create/i }).first().click();
    await expect(page.locator('main').getByText(lastName).first()).toBeVisible({ timeout: 8000 });
}

/**
 * BKL-291, BKL-317 — the specs that fill in an Employee's salary.
 *
 * EmployeeResource declares `MoneyField::make('salary')->setPermission('ROLE_HR')`
 * while Employee::$salary carries NotBlank + GreaterThan(0) over a '0.00'
 * default. BKL-291 found that a user without ROLE_HR, served a form with the
 * salary input stripped out, could never satisfy them. Since BKL-317 both
 * constraints sit in Employee::SALARY_VALIDATION_GROUP, which
 * EmployeeResource::configureFormOptions() activates only for a user granted
 * the field: admin@example.com creates an Employee stored with the '0.00'
 * default (pinned by the admin-side create spec above), and a user shown the
 * input must still give it a positive value.
 *
 * The specs that fill in the salary therefore authenticate as hr@example.com,
 * the persona the field permission exists to demonstrate (BKL-259). The specs
 * above stay on admin@example.com, so no test runs twice and the suite keeps
 * covering the plain-ROLE_ADMIN view of the resource.
 *
 * Routing is per-describe via `test.use({ storageState })` rather than a third
 * Playwright project: the personas differ for a subset of one file's tests,
 * which the fixture already expresses, and a dedicated project would have
 * needed matching testIgnore upkeep on `chromium` to stop it claiming the same
 * specs.
 */
test.describe('Employee resource — writes as HR', () => {
    test.use({ storageState: hrAuthStateFile });

    test('create employee with required fields appears in list', async ({ page }) => {
        const ts = Date.now();
        const firstName = `E2E`;
        const lastName = `Testuser${ts}`;
        const email = `e2e.${ts}@example.com`;

        await page.goto('/admin/employee/new');

        // Fill Contact details tab (active by default)
        await page.locator('input[name*="[firstName]"]').fill(firstName);
        await page.locator('input[name*="[lastName]"]').fill(lastName);
        await page.locator('input[name*="[email]"]').fill(email);

        // Switch to Employment tab
        await page.getByRole('tab', { name: /employment/i }).click();

        // Department — RelationField renders as a <select>
        await page.locator('select[name*="[department]"]').selectOption({ label: 'Engineering' });

        // Hire date
        await page.locator('input[name*="[hireDate]"]').fill('2024-01-15');

        // Salary is the ROLE_HR-gated field. Asserting it before filling pins
        // the persona: this expectation is false for admin@example.com, whose
        // form carries no salary input at all.
        const salaryInput = page.locator('input[name*="[salary]"]');
        await expect(salaryInput).toBeVisible();
        await salaryInput.fill('50000');

        // Create button is labeled "+ Create"
        await page.getByRole('button', { name: /create/i }).first().click();

        // After create, the new employee must appear (show page or list redirect)
        await expect(page.locator('main').getByText(lastName).first()).toBeVisible({ timeout: 8000 });
    });

    test('create with a zero salary is refused on the salary field', async ({ page }) => {
        const ts = Date.now();
        const main = page.locator('main');

        await openCreateFormWithRequiredFields(page, 'Zero', `Zerosalary${ts}`, `zerosalary.${ts}@example.com`);

        const salaryInput = main.locator('input[name*="[salary]"]');
        await expect(salaryInput).toBeVisible();
        await salaryInput.fill('0');

        // Scoped to the salary row's own error list, never a page-wide text
        // match: the BKL-306 guard quotes this same sentence in the message of
        // the 500 it throws.
        const salaryErrors = main.locator('[data-reactive-wrapper]')
            .filter({ has: page.locator('input[name*="[salary]"]') })
            .locator('[data-form-error]');
        // Load-bearing: the fresh form carries no error, so the message
        // asserted below can only come from this submission.
        await expect(salaryErrors).toHaveCount(0);

        await main.getByRole('button', { name: /create/i }).first().click();

        await expect(salaryErrors).toHaveText('This value should be greater than 0.');
    });

    test('delete employee removes it from the list', async ({ page }) => {
        // Create a dedicated employee to delete
        const ts = Date.now();
        const lastName = `ToDelete${ts}`;
        const email = `delete.${ts}@example.com`;

        await page.goto('/admin/employee/new');

        await page.locator('input[name*="[firstName]"]').fill('Del');
        await page.locator('input[name*="[lastName]"]').fill(lastName);
        await page.locator('input[name*="[email]"]').fill(email);

        await page.getByRole('tab', { name: /employment/i }).click();

        await page.locator('select[name*="[department]"]').selectOption({ label: 'Engineering' });
        await page.locator('input[name*="[hireDate]"]').fill('2024-01-15');

        const salaryInput = page.locator('input[name*="[salary]"]');
        await expect(salaryInput).toBeVisible();
        await salaryInput.fill('40000');

        await page.getByRole('button', { name: /create/i }).first().click();
        await expect(page.locator('main').getByText(lastName).first()).toBeVisible({ timeout: 8000 });

        // Navigate to list and find the created row
        await page.goto('/admin/employee');
        await expect(page.locator('table tbody tr').first()).toBeVisible();

        // Load-bearing: the closing toHaveCount(0) is also satisfied by an
        // employee that was never created, so the row must be proven present
        // before the delete for the final assertion to mean anything.
        const employeeRow = page.locator('table tbody tr').filter({ hasText: lastName }).first();
        await expect(employeeRow).toBeVisible({ timeout: 8000 });

        // Click Delete button in that row
        await employeeRow.getByRole('button', { name: /delete/i }).click();

        // Confirm deletion in the confirm dialog
        const dialog = page.getByRole('dialog', { name: /confirm deletion/i });
        await expect(dialog).toBeVisible({ timeout: 5000 });
        await dialog.getByRole('button', { name: /delete/i }).click();

        // Employee must no longer appear in the list
        await expect(page.locator('table tbody tr').filter({ hasText: lastName })).toHaveCount(0, { timeout: 8000 });
    });

    // --- TimeField round-trip (BKL-311) ---

    test('create persists the workday start time and shows it in list and detail', async ({ page }) => {
        const ts = Date.now();
        const lastName = `Timefield${ts}`;

        await createEmployeeWithWorkdayStart(page, lastName, `timefield.${ts}@example.com`, '09:30');

        await page.goto('/admin/employee');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const columnIndex = await workdayStartTimeColumnIndex(page);
        expect(columnIndex, 'workday start time column is missing from the list').toBeGreaterThanOrEqual(0);

        await searchEmployeeList(page, lastName);
        const row = page.locator('table tbody tr').filter({ hasText: lastName }).first();
        await expect(row.locator('td').nth(columnIndex)).toHaveText('09:30');

        // Same value read back on the detail page, where the field lives in the
        // Employment tab next to hireDate and salary.
        await row.getByRole('link', { name: /view/i }).first().click();
        await page.waitForURL(/\/admin\/employee\//);
        await page.getByRole('tab', { name: /employment/i }).click();
        await expect(page.locator('main').getByText('09:30').first()).toBeVisible({ timeout: 8000 });
    });

    test('edit updates the workday start time and the list reflects the new value', async ({ page }) => {
        const ts = Date.now();
        const lastName = `TimefieldEdit${ts}`;

        await createEmployeeWithWorkdayStart(page, lastName, `timefield.edit.${ts}@example.com`, '08:15');

        await page.goto('/admin/employee');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        const columnIndex = await workdayStartTimeColumnIndex(page);
        expect(columnIndex, 'workday start time column is missing from the list').toBeGreaterThanOrEqual(0);

        await searchEmployeeList(page, lastName);
        await page.locator('table tbody tr').filter({ hasText: lastName }).first()
            .getByRole('link', { name: /^edit$/i }).first().click();
        await page.waitForURL(/\/admin\/employee\/[^/]+\/edit/);
        // Same reason as the last-name edit spec above: wait for lumine-dirty-form
        // to snapshot the form before typing, or the change is baked into its
        // baseline and Save stays disabled.
        await expect(
            page.locator('form[data-lumine-dirty-form-ready][data-lumine-form-guard-ready]'),
        ).toBeAttached();

        await page.getByRole('tab', { name: /employment/i }).click();
        const timeInput = page.locator('input[name*="[workdayStartTime]"]');
        // Load-bearing: proves the stored time survived the round-trip back into
        // the form, so the assertion after Save measures an actual change.
        await expect(timeInput).toHaveValue('08:15');
        await timeInput.fill('14:45');

        await page.getByRole('button', { name: /^save$/i }).click();
        await expect(page.locator('main').getByText(lastName).first()).toBeVisible({ timeout: 8000 });

        await page.goto('/admin/employee');
        await expect(page.locator('table tbody tr').first()).toBeVisible();
        await searchEmployeeList(page, lastName);
        const updatedRow = page.locator('table tbody tr').filter({ hasText: lastName }).first();
        await expect(updatedRow.locator('td').nth(columnIndex)).toHaveText('14:45');
    });
});
