import { test as setup } from '@playwright/test';
import { adminAuthStateFile, hrAuthStateFile } from '../paths';
import { signIn } from '../signIn';

setup('authenticate', async ({ page }) => {
    await signIn(page, 'admin@example.com', 'admin');
    await page.context().storageState({ path: adminAuthStateFile });
});

/**
 * BKL-291 — second persona, the one that can fill in an Employee's salary.
 *
 * EmployeeResource gates `salary` behind ROLE_HR. admin@example.com holds
 * ROLE_ADMIN/ROLE_SUPER_ADMIN but not ROLE_HR and security.yaml declares no
 * role_hierarchy granting it, so that persona is served an Employee form with
 * no salary input. Since BKL-317 the salary constraints only apply to a user
 * granted the field, so admin still creates an Employee, stored with the
 * '0.00' default. The specs that fill in or validate a salary authenticate as
 * hr@example.com, the persona the field permission was written for (BKL-259).
 */
setup('authenticate hr', async ({ page }) => {
    await signIn(page, 'hr@example.com', 'hr');
    await page.context().storageState({ path: hrAuthStateFile });
});
