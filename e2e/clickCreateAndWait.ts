import type { Page } from '@playwright/test';

/**
 * Clicks the form's Create button and waits for the navigation away from `/new`.
 *
 * Create redirects to the list (`_redirect=list`) once the record is persisted:
 * navigating away before that response lands — a `page.goto` fired right after
 * the click — can cancel the in-flight request and leave the record uncreated
 * (BKL-327).
 */
export async function clickCreateAndWait(page: Page): Promise<void> {
    await Promise.all([
        page.waitForURL((url) => !url.pathname.endsWith('/new')),
        page.getByRole('button', { name: 'Create', exact: true }).click(),
    ]);
}
