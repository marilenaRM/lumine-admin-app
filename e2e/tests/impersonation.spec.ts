import { test, expect } from '@playwright/test';
import { signIn } from '../signIn';

/**
 * Isolated from the shared admin session on purpose: switch_user rewrites the
 * token stored in the server-side session, and every other chromium spec
 * replays the same admin storage state (e2e/tests/auth.setup.ts), i.e. the
 * same session. This file signs in through its own browser contexts instead.
 */

test.describe('Impersonation (switch_user)', () => {
    test('admin switches to the HR persona, sees the active-impersonation banner and exits through its link', async ({ browser }) => {
        const ctx = await browser.newContext({ storageState: undefined });
        try {
            const page = await ctx.newPage();
            // Login also proves isolation: a context that wrongly inherited the
            // admin cookie would be redirected away from /login and this fill
            // would fail.
            await signIn(page, 'admin@example.com', 'admin');
            const sidebar = page.locator('#lumine-sidebar');

            const switchInput = sidebar.getByRole('textbox', { name: 'Switch user' });
            const switchButton = sidebar.getByRole('button', { name: 'Switch', exact: true });
            const banner = sidebar.getByText('Impersonating', { exact: true });
            const exitLink = sidebar.getByRole('link', { name: 'Exit impersonation' });
            const adminIdentity = sidebar.getByText('admin@example.com', { exact: true });
            const hrIdentity = sidebar.getByText('hr@example.com', { exact: true });

            // BEFORE — no impersonation active
            await expect(switchInput).toBeVisible();
            await expect(banner).toHaveCount(0);
            await expect(exitLink).toHaveCount(0);
            await expect(adminIdentity).toBeVisible();
            await expect(hrIdentity).toHaveCount(0);

            await switchInput.fill('hr@example.com');
            await switchButton.click();

            // SWITCHED
            await expect(exitLink).toBeVisible();
            await expect(banner).toBeVisible();
            await expect(switchInput).toHaveCount(0);
            await expect(hrIdentity).toBeVisible();
            await expect(adminIdentity).toHaveCount(0);

            await exitLink.click();

            // RESTORED
            await expect(adminIdentity).toBeVisible();
            await expect(hrIdentity).toHaveCount(0);
            await expect(exitLink).toHaveCount(0);
            await expect(banner).toHaveCount(0);
            await expect(switchInput).toBeVisible();
        } finally {
            await ctx.close();
        }
    });

    test('an admin without ROLE_SUPER_ADMIN can impersonate a super-admin (demo arbitration)', async ({ browser }) => {
        const ctx = await browser.newContext({ storageState: undefined });
        try {
            const page = await ctx.newPage();
            await signIn(page, 'hr@example.com', 'hr');
            const sidebar = page.locator('#lumine-sidebar');

            const switchInput = sidebar.getByRole('textbox', { name: 'Switch user' });
            const switchButton = sidebar.getByRole('button', { name: 'Switch', exact: true });
            const banner = sidebar.getByText('Impersonating', { exact: true });
            const exitLink = sidebar.getByRole('link', { name: 'Exit impersonation' });
            const hrIdentity = sidebar.getByText('hr@example.com', { exact: true });
            const adminIdentity = sidebar.getByText('admin@example.com', { exact: true });

            // BEFORE — no impersonation active
            await expect(switchInput).toBeVisible();
            await expect(banner).toHaveCount(0);
            await expect(exitLink).toHaveCount(0);
            await expect(hrIdentity).toBeVisible();
            await expect(adminIdentity).toHaveCount(0);

            await switchInput.fill('admin@example.com');
            await switchButton.click();

            // SWITCHED
            await expect(exitLink).toBeVisible();
            await expect(banner).toBeVisible();
            await expect(switchInput).toHaveCount(0);
            await expect(adminIdentity).toBeVisible();
            await expect(hrIdentity).toHaveCount(0);

            await exitLink.click();

            // RESTORED
            await expect(hrIdentity).toBeVisible();
            await expect(adminIdentity).toHaveCount(0);
            await expect(exitLink).toHaveCount(0);
            await expect(banner).toHaveCount(0);
            await expect(switchInput).toBeVisible();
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
