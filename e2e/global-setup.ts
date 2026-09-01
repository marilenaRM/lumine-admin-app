import { resolveTarget } from './target';

/**
 * Print the resolved target and prove it answers before a single spec runs, so
 * the application actually exercised is visible in the run output instead of
 * having to be inferred afterwards from container names and timestamps.
 */
export default async function globalSetup(): Promise<void> {
    const { baseURL, source } = resolveTarget();

    console.log(`[e2e] target ${baseURL} (resolved from ${source})`);

    let response: Response;

    try {
        response = await fetch(`${baseURL}/login`, { redirect: 'manual' });
    } catch (error) {
        throw new Error(
            `[e2e] ${baseURL} is unreachable (resolved from ${source}). ` +
                'Start this checkout\'s stack with "make up", or point E2E_BASE_URL at a running one.\n' +
                `${(error as Error).message}`,
        );
    }

    if (response.status >= 500) {
        throw new Error(
            `[e2e] ${baseURL}/login answered HTTP ${response.status} (resolved from ${source}). ` +
                'The application is up but broken — fix it before running the suite.',
        );
    }
}
