import { chromium } from '@playwright/test';

const BASE = 'http://localhost:8081';
const OUT = '../docs/images/guide'; // run from the e2e/ directory: `node guide-shots-extra.mjs`
const browser = await chromium.launch();

async function login(page, email, pass) {
  await page.goto(BASE + '/login');
  await page.locator('input[name="_email"]').fill(email);
  await page.locator('input[name="_password"]').fill(pass);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/admin/).catch(() => {});
  await page.waitForTimeout(900);
}
const shot = async (page, name, full = false) => { await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full }); console.log('OK ', name); };

// --- Admin (ROLE_SUPER_ADMIN, no ROLE_HR): salary field gated away ---
const c1 = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p1 = await c1.newPage();
await login(p1, 'admin@example.com', 'admin');
await p1.goto(BASE + '/admin/employee/1', { waitUntil: 'networkidle' }).catch(() => {});
await p1.waitForTimeout(700); await shot(p1, '18-perm-admin', true);
// Import CSV page (super admin)
await p1.goto(BASE + '/admin/user/import', { waitUntil: 'networkidle' }).catch(() => {});
await p1.waitForTimeout(700); await shot(p1, '20-import-csv');
await c1.close();

// --- HR (ROLE_HR): salary field visible ---
const c2 = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p2 = await c2.newPage();
await login(p2, 'hr@example.com', 'hr');
await p2.goto(BASE + '/admin/employee/1', { waitUntil: 'networkidle' }).catch(() => {});
await p2.waitForTimeout(700); await shot(p2, '19-perm-hr', true);
await c2.close();

await browser.close();
console.log('DONE');
