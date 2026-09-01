import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Root of the checkout this config file belongs to — deliberately derived from
 * the file's own location rather than process.cwd(), so the target stays tied to
 * the code under test even when the suite is invoked from elsewhere.
 */
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export interface Target {
    baseURL: string;
    source: string;
}

/**
 * Host port this checkout's own compose project published for nginx, or null
 * when docker is unavailable or the stack is down.
 */
function composeNginxPort(): string | null {
    let output: string;

    try {
        output = execFileSync('docker', ['compose', 'port', 'nginx', '80'], {
            cwd: projectRoot,
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
            // A wedged docker socket would otherwise hang config loading with no output
            timeout: 5000,
        });
    } catch {
        return null;
    }

    const port = output.trim().split(':').pop();

    return port && /^\d+$/.test(port) ? port : null;
}

/**
 * Resolve which application the suite must drive.
 *
 * compose.yaml publishes nginx on ${HTTP_PORT:-8081}, and every checkout or git
 * worktree starts its own compose project — so only the first one to come up
 * holds 8081. A hardcoded base URL therefore sends a secondary worktree's specs
 * against a foreign application, which reports plausible results that mean
 * nothing. Asking this checkout's own compose project removes that class of
 * error instead of detecting it after the fact.
 */
export function resolveTarget(): Target {
    const fromEnv = process.env.E2E_BASE_URL?.trim();

    if (fromEnv) {
        return { baseURL: fromEnv.replace(/\/+$/, ''), source: 'E2E_BASE_URL' };
    }

    const port = composeNginxPort();

    if (port) {
        return {
            baseURL: `http://localhost:${port}`,
            source: `docker compose project of ${projectRoot}`,
        };
    }

    throw new Error(
        [
            'Cannot identify the application under test.',
            '',
            `E2E_BASE_URL is not set, and "docker compose port nginx 80" returned nothing in ${projectRoot}.`,
            'The suite refuses to guess a port: another checkout may hold the default one, and the specs',
            'would then run against a foreign application and report results that look plausible but are',
            'entirely meaningless.',
            '',
            'Fix it with either:',
            '  make up                                              (start this checkout\'s own stack)',
            '  E2E_BASE_URL=http://localhost:<port> npm run test:e2e (target an already running one)',
        ].join('\n'),
    );
}
