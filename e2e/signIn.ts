import { expect, type Page } from '@playwright/test';

export async function signIn(page: Page, email: string, password: string): Promise<void> {
    await page.goto('/login');
    await page.locator('input[name="_email"]').fill(email);
    await page.locator('input[name="_password"]').fill(password);
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/admin/);
}
