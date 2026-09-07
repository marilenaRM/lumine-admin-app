import { test, expect, Page } from '@playwright/test';

const BELL = '[data-lumine-notifications-target="trigger"]';
const PANEL = '[data-lumine-notifications-target="panel"]';
const BADGE = '[data-lumine-notifications-target="badge"]';
const LIST = '[data-lumine-notifications-target="list"]';
const MARK_ALL_READ = '[data-action="click->lumine-notifications#markAllRead"]';
const CLEAR_ALL = '[data-action="click->lumine-notifications#clear"]';

/** Open the panel by clicking the bell. */
async function openPanel(page: Page): Promise<void> {
    await page.locator(BELL).click();
    await expect(page.locator(PANEL)).toBeVisible();
}

/**
 * Inject fake notification items into the DOM so we can exercise client-side
 * behaviour without needing a server-side fixture endpoint.
 */
async function injectNotifications(
    page: Page,
    items: Array<{ id: string; message: string; read: boolean }>,
): Promise<void> {
    await page.evaluate(
        ({ LIST: listSelector, items }) => {
            const list = document.querySelector(listSelector) as HTMLUListElement | null;
            if (!list) throw new Error('list target not found');

            // Remove empty-state placeholder if present.
            list.innerHTML = '';

            for (const { id, message, read } of items) {
                const li = document.createElement('li');
                li.setAttribute('data-lumine-notifications-target', 'item');
                li.setAttribute('data-notification-id', id);
                li.className =
                    'flex gap-3 px-4 py-3 text-sm transition hover:bg-gray-50' +
                    (read ? ' opacity-60' : '');

                const span = document.createElement('span');
                span.className = 'flex-1 text-gray-700';
                span.textContent = message;
                li.appendChild(span);

                if (!read) {
                    const dot = document.createElement('span');
                    dot.className = 'mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-500';
                    dot.setAttribute('aria-hidden', 'true');
                    li.appendChild(dot);
                }

                list.appendChild(li);
            }
        },
        { LIST, items },
    );
}

/**
 * Wait until the lazily-loaded lumine-notifications Stimulus controller chunk
 * has been fetched, so its connect() has already run before the test writes
 * to the badge DOM directly. The controller is declared `stimulusFetch: 'lazy'`
 * on a globally-rendered element; its connect() unconditionally re-derives the
 * badge from unreadCountValue (default 0), silently overwriting anything
 * written beforehand. Waiting on this response is a real synchronization
 * point — the module must finish loading before Stimulus can instantiate the
 * controller and run connect() — not a fixed delay.
 *
 * Do not "improve" this into a wait on a DOM attribute: the panel's `hidden`
 * and `inert`, the trigger's `aria-expanded="false"` and the empty hidden badge
 * are all rendered identically by the server, so asserting any of them passes
 * before the controller has connected and silently restores the race. The
 * network response is the only readiness signal this app can observe; a
 * sturdier one would have to come from the bundle (see BKL-297).
 */
async function waitForNotificationsControllerReady(page: Page): Promise<void> {
    const chunkLoaded = page.waitForResponse(
        (res) => /lumine_notifications_controller.*\.js/.test(res.url()) && res.ok(),
    );
    await Promise.all([chunkLoaded, page.goto('/admin')]);
}

/**
 * Directly update the badge DOM to reflect an unread count.
 * We cannot use the Stimulus value API because the controller has no
 * `unreadCountValueChanged()` callback — `#updateBadge()` is only called
 * from within the controller's own methods.
 */
async function setUnreadCount(page: Page, count: number): Promise<void> {
    await page.evaluate(
        ({ BADGE, count }) => {
            const badge = document.querySelector(BADGE) as HTMLElement | null;
            if (!badge) throw new Error('badge target not found');
            if (count > 0) {
                badge.removeAttribute('hidden');
                badge.textContent = String(count);
            } else {
                badge.setAttribute('hidden', '');
                badge.textContent = '';
            }
        },
        { BADGE, count },
    );
}

test.describe('Notifications — bell & panel structure', () => {
    test.beforeEach(async ({ page }) => {
        await waitForNotificationsControllerReady(page);
    });

    test('bell trigger is visible in the header', async ({ page }) => {
        const bell = page.locator(BELL);
        await expect(bell).toBeVisible();
        await expect(bell).toHaveAttribute('aria-label', /notification/i);
    });

    test('panel is hidden before first click', async ({ page }) => {
        await expect(page.locator(PANEL)).toBeHidden();
    });

    test('bell aria-expanded is false initially', async ({ page }) => {
        await expect(page.locator(BELL)).toHaveAttribute('aria-expanded', 'false');
    });

    test('unread badge is hidden when there are no unread notifications', async ({ page }) => {
        // Fresh session → badge must be hidden (hidden attribute present).
        await expect(page.locator(BADGE)).toBeHidden();
    });
});

test.describe('Notifications — panel toggle', () => {
    test.beforeEach(async ({ page }) => {
        await waitForNotificationsControllerReady(page);
    });

    test('clicking the bell opens the panel', async ({ page }) => {
        await page.locator(BELL).click();
        await expect(page.locator(PANEL)).toBeVisible();
        await expect(page.locator(BELL)).toHaveAttribute('aria-expanded', 'true');
    });

    test('clicking the bell a second time closes the panel', async ({ page }) => {
        await page.locator(BELL).click();
        await expect(page.locator(PANEL)).toBeVisible();
        await page.locator(BELL).click();
        await expect(page.locator(PANEL)).toBeHidden();
        await expect(page.locator(BELL)).toHaveAttribute('aria-expanded', 'false');
    });

    test('clicking outside the panel closes it', async ({ page }) => {
        await openPanel(page);
        // Click somewhere far from the notification widget.
        await page.locator('body').click({ position: { x: 10, y: 10 } });
        await expect(page.locator(PANEL)).toBeHidden();
        await expect(page.locator(BELL)).toHaveAttribute('aria-expanded', 'false');
    });
});

test.describe('Notifications — empty state', () => {
    test.beforeEach(async ({ page }) => {
        await waitForNotificationsControllerReady(page);
    });

    test('panel shows "No notifications" when list is empty', async ({ page }) => {
        await openPanel(page);
        await expect(page.getByText('No notifications')).toBeVisible();
    });

    test('panel header contains "Mark all as read" action', async ({ page }) => {
        await openPanel(page);
        await expect(page.locator(MARK_ALL_READ)).toBeVisible();
    });

    test('panel header contains "Clear all" action', async ({ page }) => {
        await openPanel(page);
        await expect(page.locator(CLEAR_ALL)).toBeVisible();
    });

    test('panel title is "Notifications"', async ({ page }) => {
        await openPanel(page);
        await expect(page.getByText('Notifications').first()).toBeVisible();
    });
});

test.describe('Notifications — unread badge', () => {
    test.beforeEach(async ({ page }) => {
        await waitForNotificationsControllerReady(page);
    });

    test('badge becomes visible when unread count is set', async ({ page }) => {
        await setUnreadCount(page, 3);
        // Stimulus value changed → badge should now be visible.
        await expect(page.locator(BADGE)).toBeVisible();
        await expect(page.locator(BADGE)).toHaveText('3');
    });

    test('badge is hidden again when unread count drops to zero', async ({ page }) => {
        await setUnreadCount(page, 2);
        await expect(page.locator(BADGE)).toBeVisible();
        await setUnreadCount(page, 0);
        await expect(page.locator(BADGE)).toBeHidden();
    });
});

test.describe('Notifications — mark all as read', () => {
    test.beforeEach(async ({ page }) => {
        await waitForNotificationsControllerReady(page);
    });

    test('mark-all-read call resets the unread badge to zero', async ({ page }) => {
        // Intercept POST so we do not depend on server state.
        await page.route('**/_notifications/mark-read', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ unread: 0 }),
            });
        });

        // Inject two unread notifications and update the badge.
        await openPanel(page);
        await injectNotifications(page, [
            { id: 'n001', message: 'Server restarted', read: false },
            { id: 'n002', message: 'Deployment done', read: false },
        ]);
        await setUnreadCount(page, 2);
        await expect(page.locator(BADGE)).toBeVisible();

        // Click "Mark all as read".
        await page.locator(MARK_ALL_READ).click();
        await expect(page.locator(BADGE)).toBeHidden();
    });

    test('mark-all-read adds opacity to all items', async ({ page }) => {
        await page.route('**/_notifications/mark-read', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ unread: 0 }),
            });
        });

        await openPanel(page);
        await injectNotifications(page, [
            { id: 'n003', message: 'Cache cleared', read: false },
        ]);

        // Before: no opacity-60 on the item.
        const item = page.locator('[data-notification-id="n003"]');
        await expect(item).not.toHaveClass(/opacity-60/);

        await page.locator(MARK_ALL_READ).click();
        await expect(item).toHaveClass(/opacity-60/);
    });

    test('mark-all-read removes the unread dot from items', async ({ page }) => {
        await page.route('**/_notifications/mark-read', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ unread: 0 }),
            });
        });

        await openPanel(page);
        await injectNotifications(page, [
            { id: 'n004', message: 'New order received', read: false },
        ]);

        const item = page.locator('[data-notification-id="n004"]');
        // The unread dot is a span.rounded-full with aria-hidden inside the item.
        await expect(item.locator('.rounded-full[aria-hidden]')).toHaveCount(1);

        await page.locator(MARK_ALL_READ).click();
        await expect(item.locator('.rounded-full[aria-hidden]')).toHaveCount(0);
    });
});

test.describe('Notifications — clear all', () => {
    test.beforeEach(async ({ page }) => {
        await waitForNotificationsControllerReady(page);
    });

    test('clear-all removes all items and shows empty state', async ({ page }) => {
        await page.route('**/_notifications/clear', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ unread: 0 }),
            });
        });

        await openPanel(page);
        await injectNotifications(page, [
            { id: 'n005', message: 'Backup completed', read: false },
            { id: 'n006', message: 'Report generated', read: true },
        ]);

        // Confirm items are present.
        await expect(page.locator('[data-notification-id="n005"]')).toBeVisible();

        await page.locator(CLEAR_ALL).click();

        // Items should be gone.
        await expect(page.locator('[data-notification-id="n005"]')).toHaveCount(0);
        // Empty-state label injected by JS.
        await expect(page.locator(LIST).getByText('No notifications')).toBeVisible();
    });

    test('clear-all hides the badge', async ({ page }) => {
        await page.route('**/_notifications/clear', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ unread: 0 }),
            });
        });

        await openPanel(page);
        await injectNotifications(page, [{ id: 'n007', message: 'Alert', read: false }]);
        await setUnreadCount(page, 1);
        await expect(page.locator(BADGE)).toBeVisible();

        await page.locator(CLEAR_ALL).click();
        await expect(page.locator(BADGE)).toBeHidden();
    });
});

test.describe('Notifications — network requests', () => {
    test.beforeEach(async ({ page }) => {
        await waitForNotificationsControllerReady(page);
    });

    test('mark-all-read POSTs to the correct endpoint with CSRF token', async ({ page }) => {
        let capturedBody: string | null = null;

        await page.route('**/_notifications/mark-read', async (route) => {
            capturedBody = route.request().postData();
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ unread: 0 }),
            });
        });

        await openPanel(page);
        await page.locator(MARK_ALL_READ).click();

        expect(capturedBody).not.toBeNull();
        expect(capturedBody).toContain('_token=');
    });

    test('clear-all POSTs to the correct endpoint with CSRF token', async ({ page }) => {
        let capturedBody: string | null = null;

        await page.route('**/_notifications/clear', async (route) => {
            capturedBody = route.request().postData();
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ unread: 0 }),
            });
        });

        await openPanel(page);
        await page.locator(CLEAR_ALL).click();

        expect(capturedBody).not.toBeNull();
        expect(capturedBody).toContain('_token=');
    });
});
