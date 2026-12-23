import { defineConfig, devices } from '@playwright/test';

const PORT = 3000;
const TMDB_MOCK_PORT = 3101;
// Тести продакшн-збірки: самі запускають `vite build`, браузер їм не потрібен.
const BUILD_TESTS = [ 'secrets.spec.ts', 'budget.spec.ts' ];
const WARMUP = 'warmup.setup.ts';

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
            // Перед рештою: перші тести на холодному dev-сервері чекали б
            // гідратації довше за межу `expect` (polish-a11y-perf, D10).
            name: 'warmup',
            testMatch: WARMUP,
            use: { ...devices[ 'Desktop Chrome' ] }
        },
        {
            name: 'chromium',
            testIgnore: BUILD_TESTS,
            dependencies: [ 'warmup' ],
            use: { ...devices[ 'Desktop Chrome' ] }
        },
        {
            name: 'webkit',
            testIgnore: BUILD_TESTS,
            dependencies: [ 'warmup' ],
            use: { ...devices[ 'Desktop Safari' ] }
        },
        {
            name: 'mobile',
            testIgnore: BUILD_TESTS,
            dependencies: [ 'warmup' ],
            use: {
                ...devices[ 'Desktop Chrome' ],
                viewport: { width: 390, height: 844 },
                isMobile: true,
                hasTouch: true
            }
        },
        {
            // Після решти: `vite build` перекомпільовує src/paraglide, і dev-сервер
            // перезавантажує відкриті сторінки — паралельні тести падали б.
            name: 'build',
            testMatch: BUILD_TESTS,
            // Кожен файл сам переписує `dist/client`.
            workers: 1,
            fullyParallel: false,
            dependencies: [ 'chromium', 'webkit', 'mobile' ]
        }
    ],
    // Два процеси: мок TMDB на фікстурах і застосунок, що ходить у нього
    // (design.md, D11). Мок перший — dev-сервер звертається до TMDB вже на
    // першому запиті.
    //
    // УВАГА: reuseExistingServer бере вже запущений `yarn dev` з ЙОГО env —
    // тоді e2e піде в справжній TMDB, а тести даних побачать інші фільми.
    // Для e2e з даними зупини свій dev-сервер.
    webServer: [
        {
            command: 'node tests/e2e/tmdb-mock/server.ts',
            port: TMDB_MOCK_PORT,
            reuseExistingServer: !process.env.CI,
            env: {
                TMDB_MOCK_PORT: String(TMDB_MOCK_PORT)
            }
        },
        {
            // `yarn dev` — найпростіше, що піднімає SSR (design.md, D9 bootstrap-project).
            command: 'yarn dev',
            url: `http://localhost:${ PORT }`,
            reuseExistingServer: !process.env.CI,
            timeout: 60_000,
            // Тестові значення: e2e не залежить від локального .env
            // (окрім випадку з CLAUDE.md: load-env перекриває їх значеннями з .env).
            env: {
                APP_URL: `http://localhost:${ PORT }`,
                TMDB_API_KEY: 'e2e-dummy-key',
                TMDB_API_URL: `http://localhost:${ TMDB_MOCK_PORT }/3`
            }
        }
    ]
});
