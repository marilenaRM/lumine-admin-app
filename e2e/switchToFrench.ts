import { expect, type Page } from '@playwright/test';

/**
 * Switches the session's admin locale to French through the layout's locale
 * switcher. The select's value flips before the form is even submitted, so
 * the wait on the EN option's own label ("Anglais" only renders once the
 * page itself is French) is what actually proves the switch landed
 * (pattern from e2e/tests/enumLabels.spec.ts).
 */
export async function switchToFrench(page: Page): Promise<void> {
    await page.goto('/admin');
    const switcher = page.locator('#lumine-locale-switcher');
    await switcher.selectOption('fr');
    await expect(switcher.locator('option[value="en"]')).toContainText('Anglais');
}
