import { test, expect, type Page } from '@playwright/test';
import { signIn } from '../signIn';

/**
 * Isolated from the shared admin session on purpose: switch_user rewrites the
 * token stored in the server-side session, and every other chromium spec
 * replays the same admin storage state (e2e/tests/auth.setup.ts), i.e. the
 * same session. This file signs in through its own browser contexts instead.
 */

async function switchAndExit(
    page: Page,
    { impersonator, target }: { impersonator: { email: string; password: string }; target: string },
): Promise<void> {
    // Login also proves isolation: a context that wrongly inherited another
    // persona's cookie would be redirected away from /login and this fill
    // would fail.
    await signIn(page, impersonator.email, impersonator.password);
    const sidebar = page.locator('#lumine-sidebar');

    const switchInput = sidebar.getByRole('textbox', { name: 'Switch user' });
    const switchButton = sidebar.getByRole('button', { name: 'Switch', exact: true });
    const banner = sidebar.getByText('Impersonating', { exact: true });
    const exitLink = sidebar.getByRole('link', { name: 'Exit impersonation' });
    const impersonatorIdentity = sidebar.getByText(impersonator.email, { exact: true });
    const targetIdentity = sidebar.getByText(target, { exact: true });

    // BEFORE — no impersonation active
    await expect(switchInput).toBeVisible();
    await expect(banner).toHaveCount(0);
    await expect(exitLink).toHaveCount(0);
    await expect(impersonatorIdentity).toBeVisible();
    await expect(targetIdentity).toHaveCount(0);

    await switchInput.fill(target);
    await switchButton.click();

    // SWITCHED
    await expect(exitLink).toBeVisible();
    await expect(banner).toBeVisible();
    await expect(switchInput).toHaveCount(0);
    await expect(targetIdentity).toBeVisible();
    await expect(impersonatorIdentity).toHaveCount(0);

    await exitLink.click();

    // RESTORED
    await expect(impersonatorIdentity).toBeVisible();
    await expect(targetIdentity).toHaveCount(0);
    await expect(exitLink).toHaveCount(0);
    await expect(banner).toHaveCount(0);
    await expect(switchInput).toBeVisible();
}

test.describe('Impersonation (switch_user)', () => {
    test('admin switches to the HR persona, sees the active-impersonation banner and exits through its link', async ({ browser }) => {
        const ctx = await browser.newContext({ storageState: undefined });
        try {
            const page = await ctx.newPage();
            await switchAndExit(page, {
                impersonator: { email: 'admin@example.com', password: 'admin' },
                target: 'hr@example.com',
            });
        } finally {
            await ctx.close();
        }
    });

    test('an admin without ROLE_SUPER_ADMIN can impersonate a super-admin (demo arbitration)', async ({ browser }) => {
        const ctx = await browser.newContext({ storageState: undefined });
        try {
            const page = await ctx.newPage();
            await switchAndExit(page, {
                impersonator: { email: 'hr@example.com', password: 'hr' },
                target: 'admin@example.com',
            });
        } finally {
            await ctx.close();
        }
    });

    test('a user without ROLE_ADMIN is refused the switch', async ({ browser }) => {
        const ctx = await browser.newContext({ storageState: undefined });
        try {
            const page = await ctx.newPage();
            await signIn(page, 'alice@example.com', 'password');

            // False-before: an authenticated user on the public /login is
            // redirected by SecurityController, not refused — proves the 403
            // below is not access_control ambient behaviour on this URL.
            const before = await ctx.request.get('/login', { maxRedirects: 0 });
            expect(before.status()).toBe(302);

            // On this PUBLIC_ACCESS URL, the only thing that can answer 403 is
            // SwitchUserListener refusing ROLE_ALLOWED_TO_SWITCH.
            const attempt = await ctx.request.get('/login?_switch_user=' + encodeURIComponent('hr@example.com'), { maxRedirects: 0 });
            expect(attempt.status()).toBe(403);
        } finally {
            await ctx.close();
        }
    });
});
