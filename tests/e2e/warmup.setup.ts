import { expect, test as setup } from '@playwright/test';

// Прогрів dev-сервера (polish-a11y-perf, D10): Vite перетворює модулі роуту на
// першому запиті. На холодному сервері чотири сторінки одночасно гідратувалися
// понад 5 s — довше за межу `expect`, і падали перші тести прогону. Далі
// модулі в кеші, тож кожен роут досить відкрити раз.

const PAGES = [
    '/',
    '/movies',
    '/movies/550',
    '/movies/550/similar',
    '/tv-shows',
    '/tv-shows/1396',
    '/tv-shows/1396/similar',
    '/tv-shows/1396/season/1',
    '/people',
    '/people/17288',
    '/trending',
    '/search?query=dune',
    '/nope',
    '/e2e-ring',
    '/e2e-scene'
];

setup('warm up the dev server', async ({ page }) => {
    setup.setTimeout(180_000);

    // Картинки прогріву не потрібні, а справжній CDN тут лише сповільнив би.
    await page.route('https://image.tmdb.org/**', route => route.abort());

    for (const url of PAGES) {
        await page.goto(url);
        // React вішає свої поля на вузли, щойно їх гідратовано. `toPass` — бо на
        // холодному кеші Vite, знайшовши нову залежність, перезавантажує сторінку.
        await expect(async () => {
            const hydrated = await page.evaluate(() => Object.keys(document.querySelector('footer') ?? {}).some(key => key.startsWith('__reactProps')));

            expect(hydrated, `hydration of ${ url }`).toBe(true);
        }).toPass({ timeout: 60_000 });
    }
});
