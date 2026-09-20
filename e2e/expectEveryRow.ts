import { expect, type Locator } from '@playwright/test';

/**
 * Asserts that every row in `rows` satisfies `check`, retrying the whole
 * read — count included — against a LiveComponent re-render still in
 * flight, so a stale count is never paired with a fresh row or vice versa.
 *
 * Requires at least one row: a scope that emptied the table would otherwise
 * satisfy an empty loop and turn a broken filter into a false green.
 *
 * Shared by leaveRequest.spec.ts (tab and status-filter scopes), auditLog.spec.ts
 * (search scope) and product.spec.ts (price filter, a numeric check) (BKL-330).
 */
export async function expectEveryRowToMatch(
    rows: Locator,
    check: (row: Locator, index: number) => Promise<void> | void,
): Promise<void> {
    await expect(async () => {
        const count = await rows.count();
        expect(count).toBeGreaterThan(0);
        for (let i = 0; i < count; i++) {
            await check(rows.nth(i), i);
        }
    }).toPass({ timeout: 8000 });
}
