import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Storage state written by auth.setup.ts and replayed by every spec — derived
 * from this file's own location rather than process.cwd(), for the same reason
 * as the target in target.ts, and shared so the writer and the reader can never
 * drift apart.
 *
 * A CWD-relative path does not fail when the suite is invoked from outside the
 * repository root: setup re-authenticates into a stray directory, the specs read
 * back the state setup just wrote there, and the run passes while leaving a
 * session cookie outside the /e2e/.auth/ ignore rule.
 */
export const authStateFile = resolve(dirname(fileURLToPath(import.meta.url)), '.auth/user.json');
