import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const BASE = 'http://localhost:8081';
const OUT = '../docs/images/guide'; // run from the e2e/ directory: `node guide-shots.mjs`
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();

const shot = async (name, full = false) => { await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full }); console.log('OK  ', name); };
const go = async (path, wait = 900) => { await page.goto(BASE + path, { waitUntil: 'networkidle' }).catch(() => {}); await page.waitForTimeout(wait); };
const safe = async (label, fn) => { try { await fn(); } catch (e) { console.log('SKIP', label, String(e).slice(0, 90)); } };

// 1. Login page (pre-auth)
await go('/login');
await shot('01-login', true);

// Authenticate
await page.locator('input[name="_email"]').fill('admin@example.com');
await page.locator('input[name="_password"]').fill('admin');
await page.locator('button[type="submit"]').click();
await page.waitForURL(/admin/).catch(() => {});
await page.waitForTimeout(1000);

// 2-4. Dashboards
await go('/admin');                       await shot('02-dashboard-ecommerce', true);
await go('/admin/dashboard/weather');     await shot('03-dashboard-weather', true);
await go('/admin/dashboard/hr');          await shot('04-dashboard-hr', true);

// 5. Product list (search, stats, columns, pagination)
await go('/admin/product');               await shot('05-list-product');

// 6. Filters expanded (Product uses CollapsiblePanel)
await safe('filters', async () => {
  await page.locator('[data-controller~="lumine-collapsible"] button, [data-lumine-filter-bar] button').first().click({ timeout: 3000 });
  await page.waitForTimeout(600); await shot('06-list-filters');
});

// 7. Table tabs (Order list has status tabs)
await go('/admin/order');                 await shot('07-table-tabs');

// 8. Global search
await safe('globalsearch', async () => {
  await page.keyboard.press('Meta+k').catch(() => {});
  await page.waitForTimeout(300);
  await page.locator('[data-controller~="lumine-global-search"] input, input[type="search"]').first().fill('hub', { timeout: 3000 });
  await page.waitForTimeout(900); await shot('08-global-search');
});

// 9. Article edit (form tabs + rich text + tags + slug)
await go('/admin/article/1/edit');        await shot('09-form-article', true);

// 10. Order edit (wizard + repeater)
await go('/admin/order/1/edit');          await shot('10-form-wizard', true);

// 11. Article show (infolist)
await go('/admin/article/1');             await shot('11-show-infolist', true);

// 12. Bulk actions (select rows -> bulk bar)
await go('/admin/product');
await safe('bulk', async () => {
  const boxes = page.locator('tbody input[type="checkbox"]');
  await boxes.nth(0).check({ timeout: 3000 });
  await boxes.nth(1).check({ timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(500); await shot('12-bulk-actions');
});

// 13. Reorderable (Tag list, drag handles)
await go('/admin/tag');                   await shot('13-reorder-tag');

// 14. Settings form (Color / Range / KeyValue fields)
await safe('settings', async () => { await go('/admin/setting/1/edit'); await shot('14-settings-form', true); });

// 15. Notifications panel
await go('/admin/product');
await safe('notifications', async () => {
  await page.locator('[data-controller~="lumine-notifications"] button, button[aria-label*="otification"]').first().click({ timeout: 3000 });
  await page.waitForTimeout(600); await shot('15-notifications');
});

// 16. Weather forecasts list (custom non-Doctrine data provider)
await go('/admin/weatherforecast');       await shot('16-weather-list');

// 17. Dark mode (dashboard)
await go('/admin');
await page.evaluate(() => { document.documentElement.classList.add('dark'); try { localStorage.setItem('theme', 'dark'); } catch {} });
await page.waitForTimeout(500);           await shot('17-dark-mode', true);

await browser.close();
console.log('DONE');
