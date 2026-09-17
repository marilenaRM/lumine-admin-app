import { test as setup } from '@playwright/test';
import { adminAuthStateFile, hrAuthStateFile } from '../paths';
import { signIn } from '../signIn';

setup('authenticate', async ({ page }) => {
    await signIn(page, 'admin@example.com', 'admin');
    await page.context().storageState({ path: adminAuthStateFile });
});

/**
 * BKL-291 — second persona, required to create an Employee.
 *
 * EmployeeResource gates `salary` behind ROLE_HR while Employee requires it
 * (NotBlank + GreaterThan(0) over a '0.00' default). admin@example.com holds
 * ROLE_ADMIN/ROLE_SUPER_ADMIN but not ROLE_HR and security.yaml declares no
 * role_hierarchy granting it, so that persona is served a form with no salary
 * input and can never satisfy the constraint. hr@example.com is the persona
 * the field permission was written for (BKL-259), so Employee write operations
 * authenticate as it.
 */
setup('authenticate hr', async ({ page }) => {
    await signIn(page, 'hr@example.com', 'hr');
    await page.context().storageState({ path: hrAuthStateFile });
});
