import { expect, type Page } from '@playwright/test';

/**
 * Clicks a table tab and waits for the new scope to land.
 *
 * switchTab() is a LiveAction, so the rows only change after a server
 * round-trip. aria-selected is rewritten by that same re-render (no tab is
 * selected on first load), which makes it an arrival signal rather than a
 * delay — without it the next assertion can read the previous tab's table and
 * pass or fail on stale rows.
 *
 * Shared by employee.spec.ts and leaveRequest.spec.ts (BKL-327): the two
 * files carried identical copies except that employee.spec.ts's skipped the
 * `toBeVisible` check before clicking — kept here since the tab must exist
 * before it can be clicked.
 */
export async function switchTableTab(page: Page, name: string): Promise<void> {
    const tab = page.locator(`#tab-${name}`);
    await expect(tab).toBeVisible();
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true');
}
