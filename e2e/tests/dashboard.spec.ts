import { test, expect } from '@playwright/test';

test.describe('Dashboard — AppDashboard (default)', () => {
    test('default dashboard loads at /admin', async ({ page }) => {
        await page.goto('/admin');
        await expect(page).not.toHaveURL(/login/);
        // Title comes from AppDashboard::getTitle() → 'dashboard_page.ecommerce.title'
        await expect(page.getByRole('heading', { name: 'E-commerce', level: 1 })).toBeVisible();
    });

    test('default dashboard shows stats cards grid', async ({ page }) => {
        await page.goto('/admin');
        // The widgets grid should contain stat cards
        const grid = page.locator('.grid').first();
        await expect(grid).toBeVisible();
        // At least one stat card should be present
        const statsCards = page.locator('.grid .rounded-xl, .grid .rounded-lg').first();
        await expect(statsCards).toBeVisible();
    });

    test('AppDashboard shows ecommerce stats widgets', async ({ page }) => {
        await page.goto('/admin');
        // StatsCard widgets for ecommerce: total orders, delivered orders, etc.
        await expect(page.getByText('Total orders')).toBeVisible();
        await expect(page.getByText('Delivered orders')).toBeVisible();
        await expect(page.getByText('Pending orders')).toBeVisible();
    });

    test('AppDashboard shows chart widgets', async ({ page }) => {
        await page.goto('/admin');
        await expect(page.getByText('Published articles by month')).toBeVisible();
    });

    test('AppDashboard shows recent orders widget', async ({ page }) => {
        await page.goto('/admin');
        await expect(page.getByText('Recent orders')).toBeVisible();
    });

    test('AppDashboard has filter form with date fields', async ({ page }) => {
        await page.goto('/admin');
        await expect(page.locator('input[name="df[start_date]"]')).toBeVisible();
        await expect(page.locator('input[name="df[end_date]"]')).toBeVisible();
        await expect(page.locator('select[name="df[order_status]"]')).toBeVisible();
    });
});

test.describe('Dashboard — sidebar Dashboards section', () => {
    test('sidebar shows Dashboards section when multiple dashboards exist', async ({ page }) => {
        await page.goto('/admin');
        // The sidebar should show a "Dashboards" section heading
        await expect(page.getByText('Dashboards', { exact: true })).toBeVisible();
    });

    test('sidebar Dashboards section lists E-commerce and Human Resources', async ({ page }) => {
        await page.goto('/admin');
        await expect(page.getByRole('link', { name: /e-commerce/i })).toBeVisible();
        await expect(page.getByRole('link', { name: /human resources/i })).toBeVisible();
    });

    test('E-commerce dashboard link navigates to ecommerce dashboard', async ({ page }) => {
        await page.goto('/admin/dashboard/hr');
        await page.getByRole('link', { name: /e-commerce/i }).click();
        await expect(page).toHaveURL(/\/admin(\/dashboard\/ecommerce)?$/);
        await expect(page.getByText('Total orders')).toBeVisible();
    });
});

test.describe('Dashboard — HrDashboard', () => {
    test('HR dashboard loads at /admin/dashboard/hr', async ({ page }) => {
        await page.goto('/admin/dashboard/hr');
        await expect(page).not.toHaveURL(/login|403/);
        // Title comes from HrDashboard::getTitle() → 'dashboard_page.hr.title'
        await expect(page.getByRole('heading', { name: 'Human Resources', level: 1 })).toBeVisible();
    });

    test('HR dashboard shows HR-specific stats widgets', async ({ page }) => {
        await page.goto('/admin/dashboard/hr');
        const main = page.locator('main');
        await expect(main.getByText('Departments').first()).toBeVisible();
        await expect(main.getByText('Employees').first()).toBeVisible();
        // The leave widgets are scoped: "Pending leave requests" / "Approved leave requests".
        // Both the stat card and the table widget carry the label, hence .first().
        await expect(main.getByText('Pending leave requests').first()).toBeVisible();
        await expect(main.getByText('Approved leave requests').first()).toBeVisible();
    });

    test('HR dashboard sidebar link navigates correctly', async ({ page }) => {
        await page.goto('/admin');
        await page.getByRole('link', { name: /human resources/i }).click();
        await expect(page).toHaveURL(/\/admin\/dashboard\/hr/);
        await expect(page.locator('main').getByText('Departments').first()).toBeVisible();
    });

    test('HR dashboard sidebar shows HR navigation group', async ({ page }) => {
        await page.goto('/admin/dashboard/hr');
        await expect(page.getByRole('link', { name: /employees/i }).first()).toBeVisible();
        await expect(page.getByRole('link', { name: /departments/i }).first()).toBeVisible();
    });

    test('active dashboard link is highlighted in sidebar', async ({ page }) => {
        await page.goto('/admin/dashboard/hr');
        const hrLink = page.getByRole('link', { name: /human resources/i });
        // Active link has bg-primary-600 class
        await expect(hrLink).toHaveClass(/bg-primary-600/);
    });

    test('admin (ROLE_SUPER_ADMIN) can access HR dashboard', async ({ page }) => {
        await page.goto('/admin/dashboard/hr');
        await expect(page).toHaveURL(/\/admin\/dashboard\/hr/);
        await expect(page).not.toHaveURL(/403/);
    });
});

test.describe('Dashboard — navigation does not break sidebar', () => {
    test('switching dashboards preserves sidebar navigation links', async ({ page }) => {
        await page.goto('/admin');
        // Navigate to HR dashboard
        await page.getByRole('link', { name: /human resources/i }).click();
        await expect(page).toHaveURL(/\/admin\/dashboard\/hr/);
        // Navigate back via E-commerce link
        await page.getByRole('link', { name: /e-commerce/i }).click();
        await expect(page).toHaveURL(/\/admin(\/dashboard\/ecommerce)?$/);
        await expect(page.getByText('Total orders')).toBeVisible();
    });

    test('default dashboard link in header navigates to /admin', async ({ page }) => {
        await page.goto('/admin/dashboard/hr');
        // The logo/title link in the sidebar header goes to /admin
        await page.locator('aside a[href$="/admin"]').first().click();
        await expect(page).toHaveURL(/\/admin$/);
    });
});
