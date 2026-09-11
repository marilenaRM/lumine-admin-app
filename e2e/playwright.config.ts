import { defineConfig, devices } from '@playwright/test';
import { adminAuthStateFile } from './paths';
import { resolveTarget } from './target';

const target = resolveTarget();

export default defineConfig({
    testDir: './tests',
    globalSetup: './global-setup.ts',
    fullyParallel: false,
    retries: 0,
    workers: 1,
    reporter: [['html', { outputFolder: 'playwright-report' }]],
    use: {
        baseURL: target.baseURL,
        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
    },
    projects: [
        { name: 'setup', testMatch: /auth\.setup\.ts/ },
        {
            name: 'chromium',
            use: {
                ...devices['Desktop Chrome'],
                storageState: adminAuthStateFile,
            },
            dependencies: ['setup'],
        },
    ],
});
