import { defineConfig, devices } from '@playwright/test';

const PORT = 3000;

export default defineConfig({
    testDir: './tests/e2e',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    reporter: process.env.CI ? 'github' : 'list',
    use: {
        baseURL: `http://localhost:${ PORT }`,
        trace: 'on-first-retry'
    },
    projects: [
        {
            name: 'chromium',
            use: { ...devices[ 'Desktop Chrome' ] }
        },
        {
            name: 'webkit',
            use: { ...devices[ 'Desktop Safari' ] }
        },
        {
            name: 'mobile',
            use: {
                ...devices[ 'Desktop Chrome' ],
                viewport: { width: 390, height: 844 },
                isMobile: true,
                hasTouch: true
            }
        }
    ],
    // `yarn dev` — найпростіше, що піднімає SSR (design.md, D9).
    webServer: {
        command: 'yarn dev',
        url: `http://localhost:${ PORT }`,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
        // Тестові значення: e2e не залежить від локального .env.
        env: {
            APP_URL: `http://localhost:${ PORT }`,
            TMDB_API_KEY: 'e2e-dummy-key'
        }
    }
});
