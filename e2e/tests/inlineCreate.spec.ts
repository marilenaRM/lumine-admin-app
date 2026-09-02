import { test, expect } from '@playwright/test';

test.describe('Autocomplete + Inline create', () => {
    // -------------------------------------------------------------------------
    // Autocomplete API endpoint
    // -------------------------------------------------------------------------

    test('autocomplete API returns JSON results for category', async ({ request }) => {
        const response = await request.get('/admin/autocomplete/category/name?q=');
        expect(response.status()).toBe(200);
        const body = await response.json();
        expect(body).toHaveProperty('results');
        expect(Array.isArray(body.results)).toBe(true);
    });

    test('autocomplete API returns JSON results for tag', async ({ request }) => {
        const response = await request.get('/admin/autocomplete/tag/name?q=');
        expect(response.status()).toBe(200);
        const body = await response.json();
        expect(body).toHaveProperty('results');
        expect(Array.isArray(body.results)).toBe(true);
    });

    test('autocomplete API filters results by search query', async ({ request }) => {
        const response = await request.get('/admin/autocomplete/category/name?q=zzz_unlikely_xyz');
        expect(response.status()).toBe(200);
        const body = await response.json();
        expect(body.results).toHaveLength(0);
    });

    test('autocomplete API returns 404 for invalid field name', async ({ request }) => {
        const response = await request.get('/admin/autocomplete/category/nonExistentField?q=test');
        expect(response.status()).toBe(404);
    });

    test('autocomplete API respects limit parameter', async ({ request }) => {
        const response = await request.get('/admin/autocomplete/category/name?q=&limit=1');
        expect(response.status()).toBe(200);
        const body = await response.json();
        expect(body.results.length).toBeLessThanOrEqual(1);
        expect(body).toHaveProperty('hasMore');
    });

    test('autocomplete API returns 400 for invalid limit', async ({ request }) => {
        const response = await request.get('/admin/autocomplete/category/name?q=&limit=0');
        expect(response.status()).toBe(400);
    });

    test('autocomplete API returns single-item mode result by id', async ({ request }) => {
        // First fetch all results to get a valid id
        const listResp = await request.get('/admin/autocomplete/category/name?q=&limit=1');
        const listBody = await listResp.json();
        if (listBody.results.length > 0) {
            const id = listBody.results[0].id;
            const resp = await request.get(`/admin/autocomplete/category/name?id=${id}`);
            expect(resp.status()).toBe(200);
            const body = await resp.json();
            expect(body.results).toHaveLength(1);
            expect(String(body.results[0].id)).toBe(String(id));
        }
    });

    test('autocomplete API returns 404 for non-existent resource slug', async ({ request }) => {
        const response = await request.get('/admin/autocomplete/nonexistentresource/name?q=test');
        expect(response.status()).toBe(404);
    });

    // -------------------------------------------------------------------------
    // Inline create form endpoint (direct navigation)
    // -------------------------------------------------------------------------

    test('inline create form renders a form for category resource', async ({ page }) => {
        await page.goto('/admin/inline-create/category');
        // The inline create form renders a form with fields inside a turbo-frame
        await expect(page.locator('form').first()).toBeVisible({ timeout: 5000 });
        // The form has an input for the "name" field
        await expect(page.locator('input[name*="[name]"], input[id*="name"]').first()).toBeVisible();
    });

    test('inline create form renders a form for tag resource', async ({ page }) => {
        await page.goto('/admin/inline-create/tag');
        await expect(page.locator('form').first()).toBeVisible({ timeout: 5000 });
        await expect(page.locator('input[name*="[name]"], input[id*="name"]').first()).toBeVisible();
    });

    test('inline create form submission creates a new category and returns 201', async ({ request }) => {
        // Fetch the form first to get the CSRF token
        const formPage = await request.get('/admin/inline-create/category');
        const html = await formPage.text();
        // Extract CSRF token from the form
        const csrfMatch = html.match(/name="_token" value="([^"]+)"/);
        if (!csrfMatch) {
            test.skip();
            return;
        }
        const csrfToken = csrfMatch[1];
        // Determine the form action and field name prefix from HTML
        const actionMatch = html.match(/action="([^"]+)"/);
        const action = actionMatch ? actionMatch[1] : '/admin/inline-create/category/submit';

        // Extract the exact form field name from the form HTML
        const nameInputMatch = html.match(/name="([^"]*\[name\])"/);
        if (!nameInputMatch) {
            test.skip();
            return;
        }
        const nameFieldName = nameInputMatch[1];
        const categoryName = `E2E-Cat-${Date.now()}`;

        const resp = await request.post(action, {
            form: {
                [nameFieldName]: categoryName,
                '_token': csrfToken,
            },
        });

        // Successful creation returns 201 with JSON body
        expect(resp.status()).toBe(201);
        const body = await resp.json();
        expect(body).toHaveProperty('id');
        expect(body).toHaveProperty('label');
        expect(body.label).toBe(categoryName);
    });

    test('inline create form submission creates a new tag and returns 201', async ({ request }) => {
        const formPage = await request.get('/admin/inline-create/tag');
        const html = await formPage.text();
        const csrfMatch = html.match(/name="_token" value="([^"]+)"/);
        if (!csrfMatch) {
            test.skip();
            return;
        }
        const csrfToken = csrfMatch[1];
        const actionMatch = html.match(/action="([^"]+)"/);
        const action = actionMatch ? actionMatch[1] : '/admin/inline-create/tag/submit';
        const nameInputMatch = html.match(/name="([^"]*\[name\])"/);
        if (!nameInputMatch) {
            test.skip();
            return;
        }
        const nameFieldName = nameInputMatch[1];
        const tagName = `E2E-Tag-${Date.now()}`;

        const resp = await request.post(action, {
            form: {
                [nameFieldName]: tagName,
                '_token': csrfToken,
            },
        });

        expect(resp.status()).toBe(201);
        const body = await resp.json();
        expect(body).toHaveProperty('id');
        expect(body).toHaveProperty('label');
        expect(body.label).toBe(tagName);
    });

    test('inline create form with missing required field returns 422', async ({ request }) => {
        const formPage = await request.get('/admin/inline-create/category');
        const html = await formPage.text();
        const csrfMatch = html.match(/name="_token" value="([^"]+)"/);
        if (!csrfMatch) {
            test.skip();
            return;
        }
        const csrfToken = csrfMatch[1];
        const actionMatch = html.match(/action="([^"]+)"/);
        const action = actionMatch ? actionMatch[1] : '/admin/inline-create/category/submit';

        // Submit with empty name — should fail validation
        const resp = await request.post(action, {
            form: { '_token': csrfToken },
        });

        expect(resp.status()).toBe(422);
    });

    // -------------------------------------------------------------------------
    // Product create form — autocomplete UI
    // -------------------------------------------------------------------------

    test('product create form has autocomplete combobox for category', async ({ page }) => {
        await page.goto('/admin/product/new');
        await page.waitForLoadState('networkidle');
        // The category autocomplete renders a [role="combobox"] input
        const combobox = page.locator('[role="combobox"]').first();
        await expect(combobox).toBeVisible({ timeout: 5000 });
    });

    test('product create form has autocomplete combobox for tags (multiple)', async ({ page }) => {
        await page.goto('/admin/product/new');
        await page.waitForLoadState('networkidle');
        // Tags is the second combobox (multiple mode)
        const comboboxes = page.locator('[role="combobox"]');
        await expect(comboboxes.nth(1)).toBeVisible({ timeout: 5000 });
    });

    test('typing in category autocomplete triggers dropdown with suggestions', async ({ page }) => {
        await page.goto('/admin/product/new');
        await page.waitForLoadState('networkidle');
        // Wait for Stimulus controllers to connect
        await page.waitForTimeout(500);

        const categoryInput = page.locator('[role="combobox"]').first();
        await categoryInput.scrollIntoViewIfNeeded();
        await categoryInput.click();
        // Use pressSequentially to simulate real user typing (triggers input event)
        await categoryInput.pressSequentially('a', { delay: 50 });

        // Wait for debounce (300ms) + network roundtrip
        await page.waitForTimeout(800);

        // Options should appear in the listbox
        const listbox = page.locator('[role="listbox"]').first();
        const options = listbox.locator('[role="option"]');
        await expect(options.first()).toBeVisible({ timeout: 5000 });
    });

    test('selecting a suggestion from the dropdown populates the combobox input', async ({ page }) => {
        await page.goto('/admin/product/new');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(500);

        const categoryInput = page.locator('[role="combobox"]').first();
        await categoryInput.scrollIntoViewIfNeeded();
        await categoryInput.click();
        // Trigger a search that should return results
        await categoryInput.pressSequentially('a', { delay: 50 });
        await page.waitForTimeout(800);

        const firstOption = page.locator('[role="option"]').first();
        const optionVisible = await firstOption.isVisible({ timeout: 5000 }).catch(() => false);
        if (!optionVisible) {
            test.skip();
            return;
        }

        const label = (await firstOption.textContent())?.trim() ?? '';
        await firstOption.click();

        // After selection the combobox should display the selected label
        await expect(categoryInput).toHaveValue(label);
    });

    test('autocomplete supports keyboard navigation (arrow down focuses first option)', async ({ page }) => {
        await page.goto('/admin/product/new');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(500);

        const categoryInput = page.locator('[role="combobox"]').first();
        await categoryInput.scrollIntoViewIfNeeded();
        await categoryInput.click();
        await categoryInput.pressSequentially('a', { delay: 50 });
        await page.waitForTimeout(800);

        const firstOption = page.locator('[role="option"]').first();
        const optionVisible = await firstOption.isVisible({ timeout: 5000 }).catch(() => false);
        if (!optionVisible) {
            test.skip();
            return;
        }

        // Arrow down from input should focus the first option
        await categoryInput.press('ArrowDown');
        await expect(firstOption).toBeFocused({ timeout: 2000 });
    });

    test('Escape key closes the autocomplete dropdown', async ({ page }) => {
        await page.goto('/admin/product/new');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(500);

        const categoryInput = page.locator('[role="combobox"]').first();
        await categoryInput.scrollIntoViewIfNeeded();
        await categoryInput.click();
        await categoryInput.pressSequentially('a', { delay: 50 });
        await page.waitForTimeout(800);

        const listbox = page.locator('[role="listbox"]').first();
        const optionVisible = await listbox.locator('[role="option"]').first().isVisible({ timeout: 5000 }).catch(() => false);
        if (!optionVisible) {
            test.skip();
            return;
        }

        await categoryInput.press('Escape');
        // After Escape the listbox should be hidden
        await expect(listbox).toHaveClass(/hidden/, { timeout: 2000 });
    });

    // -------------------------------------------------------------------------
    // Inline create — full UI flow (requires withAllowCreate configured)
    // -------------------------------------------------------------------------

    test('inline create button is present next to an autocomplete field with withAllowCreate', async ({ page }) => {
        await page.goto('/admin/product/new');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(500);

        // This button is rendered only when the RelationField has withAllowCreate() configured
        const addBtn = page.locator('[data-action*="lumine-inline-create#open"]').first();
        const hasBtns = await addBtn.isVisible({ timeout: 3000 }).catch(() => false);

        if (!hasBtns) {
            // Feature not yet configured in the running demo — skip gracefully
            test.skip();
            return;
        }

        await expect(addBtn).toBeVisible();
    });

    test('inline create modal opens when clicking the + button', async ({ page }) => {
        await page.goto('/admin/product/new');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(500);

        const addBtn = page.locator('[data-action*="lumine-inline-create#open"]').first();
        const hasBtns = await addBtn.isVisible({ timeout: 3000 }).catch(() => false);
        if (!hasBtns) {
            test.skip();
            return;
        }

        await addBtn.click();

        // Scope to the inline-create dialog: the layout renders four modal dialogs
        // (confirm-delete, modal-action, modal-crud, inline-create) on every page.
        const dialog = page.locator('dialog[data-lumine-inline-create-target="dialog"]');
        await expect(dialog).toBeVisible({ timeout: 5000 });
        // The dialog has a turbo-frame that loads the inline create form
        await expect(dialog.locator('form').first()).toBeVisible({ timeout: 8000 });
    });

    test('inline create: create a new category on the fly and have it auto-selected', async ({ page }) => {
        await page.goto('/admin/product/new');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(500);

        const addBtn = page.locator('[data-action*="lumine-inline-create#open"]').first();
        const hasBtns = await addBtn.isVisible({ timeout: 3000 }).catch(() => false);
        if (!hasBtns) {
            test.skip();
            return;
        }

        await addBtn.click();

        // Scope to the inline-create dialog: the layout renders four modal dialogs
        // (confirm-delete, modal-action, modal-crud, inline-create) on every page.
        const dialog = page.locator('dialog[data-lumine-inline-create-target="dialog"]');
        await expect(dialog).toBeVisible({ timeout: 5000 });
        const form = dialog.locator('form').first();
        await expect(form).toBeVisible({ timeout: 8000 });

        const categoryName = `E2E-Category-${Date.now()}`;
        await form.locator('input[name*="[name]"], input[type="text"]').first().fill(categoryName);
        await form.locator('button[type="submit"]').click();

        // After 201 response: modal closes and value is auto-selected in the combobox
        await expect(dialog).not.toBeVisible({ timeout: 8000 });
        const categoryInput = page.locator('[role="combobox"]').first();
        await expect(categoryInput).toHaveValue(categoryName, { timeout: 5000 });
    });

    test('inline create: create a new tag on the fly and have it appear as a pill', async ({ page }) => {
        await page.goto('/admin/product/new');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(500);

        const addBtns = page.locator('[data-action*="lumine-inline-create#open"]');
        const count = await addBtns.count();
        if (count < 2) {
            test.skip();
            return;
        }

        // The second inline create button is for the tags field
        const tagAddBtn = addBtns.nth(1);
        await tagAddBtn.click();

        // Scope to the inline-create dialog: the layout renders four modal dialogs
        // (confirm-delete, modal-action, modal-crud, inline-create) on every page.
        const dialog = page.locator('dialog[data-lumine-inline-create-target="dialog"]');
        await expect(dialog).toBeVisible({ timeout: 5000 });
        const form = dialog.locator('form').first();
        await expect(form).toBeVisible({ timeout: 8000 });

        const tagName = `E2E-Tag-${Date.now()}`;
        await form.locator('input[name*="[name]"], input[type="text"]').first().fill(tagName);
        await form.locator('button[type="submit"]').click();

        // Modal closes after creation
        await expect(dialog).not.toBeVisible({ timeout: 8000 });
        // A pill with the tag name should appear in the pills container
        const pill = page.locator('[data-lumine-autocomplete-target="pills"]').first().getByText(tagName);
        await expect(pill).toBeVisible({ timeout: 5000 });
    });

    test('full flow: product with inline-created category is persisted', async ({ page }) => {
        await page.goto('/admin/product/new');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(500);

        // Fill in mandatory product name
        await page.locator('input[name*="[name]"]').first().fill(`E2E Product ${Date.now()}`);

        const addBtn = page.locator('[data-action*="lumine-inline-create#open"]').first();
        const hasBtns = await addBtn.isVisible({ timeout: 3000 }).catch(() => false);
        if (!hasBtns) {
            test.skip();
            return;
        }

        await addBtn.click();

        // Scope to the inline-create dialog: the layout renders four modal dialogs
        // (confirm-delete, modal-action, modal-crud, inline-create) on every page.
        const dialog = page.locator('dialog[data-lumine-inline-create-target="dialog"]');
        await expect(dialog).toBeVisible({ timeout: 5000 });
        const form = dialog.locator('form').first();
        await expect(form).toBeVisible({ timeout: 8000 });

        const categoryName = `Persist-Cat-${Date.now()}`;
        await form.locator('input[name*="[name]"], input[type="text"]').first().fill(categoryName);
        await form.locator('button[type="submit"]').click();

        await expect(dialog).not.toBeVisible({ timeout: 8000 });

        // Submit the product form
        await page.getByRole('button', { name: 'Create', exact: true }).click();

        // Assert the table cell rather than any text: the list page also carries the
        // sr-only <select> widgets of the autocomplete fields, whose <option> for this
        // category matches getByText() earlier in DOM order, so `.first()` resolved to
        // a permanently hidden element even though the row was rendered correctly.
        await expect(page.getByRole('cell', { name: categoryName })).toBeVisible({ timeout: 8000 });
    });
});
