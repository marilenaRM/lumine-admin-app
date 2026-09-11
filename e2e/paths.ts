import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const authDir = resolve(dirname(fileURLToPath(import.meta.url)), '.auth');

/**
 * Storage states written by auth.setup.ts and replayed by the specs — derived
 * from this file's own location rather than process.cwd(), for the same reason
 * as the target in target.ts, and shared so the writers and the readers can
 * never drift apart.
 *
 * A CWD-relative path does not fail when the suite is invoked from outside the
 * repository root: setup re-authenticates into a stray directory, the specs read
 * back the state setup just wrote there, and the run passes while leaving a
 * session cookie outside the /e2e/.auth/ ignore rule.
 */
export const adminAuthStateFile = resolve(authDir, 'user.json');
export const hrAuthStateFile = resolve(authDir, 'hr.json');
