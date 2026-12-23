import { AxeBuilder } from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';

import { serveImages } from './images';

// spec accessibility «Pages meet WCAG 2.2 AA» (polish-a11y-perf, D11).
//
// 1440 — у проєкті `chromium`, 390 — у `mobile`; у WebKit правила axe дали б те
// саме. Текст поверх картинок axe позначає «не визначено» — це не падіння: його
// міряє `contrast.spec.ts`.

const TAGS = [ 'wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa' ];

const PAGES = [
    '/',
    '/movies',
    '/tv-shows',
    '/trending',
    '/people',
    '/movies/550',
    '/movies/550/similar',
    '/tv-shows/1396',
    '/tv-shows/1396/similar',
    '/tv-shows/1396/season/1',
    '/people/17288',
    '/search?query=the',
    '/search?query=xyzq&type=movie',
    '/search',
    '/nope'
];

test.skip(({ browserName }) => browserName === 'webkit', 'axe rules do not depend on the engine');

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page, isMobile }) => {
    if (!isMobile) {
        await page.setViewportSize({ width: 1440, height: 900 });
    }

    await serveImages(page);
});

async function expectNoViolations(page: Page) {
    const { violations } = await new AxeBuilder({ page })
        .options({
            runOnly: { type: 'tag', values: TAGS },
            // Експериментальне правило, тож тегом не вмикається.
            rules: { 'label-content-name-mismatch': { enabled: true } }
        })
        .analyze();

    expect(violations.flatMap(({ id, nodes }) => nodes.map(node => `${ id }: ${ node.target.join(' ') } — ${ node.failureSummary }`))).toEqual([]);
}

for (const path of PAGES) {
    for (const url of [ path, `/uk${ path === '/' ? '' : path }` ]) {
        test(`${ url } has no violations`, async ({ page }) => {
            await page.goto(url, { waitUntil: 'networkidle' });

            await expectNoViolations(page);
        });
    }
}

for (const url of [ '/tv-shows/1396/season/1?episode=1', '/uk/tv-shows/1396/season/1?episode=1' ]) {
    test(`${ url } with the episode dialog has no violations`, async ({ page }) => {
        await page.goto(url, { waitUntil: 'networkidle' });
        await expect(page.getByRole('dialog')).toBeVisible();

        await expectNoViolations(page);
    });
}

test('the search popup with results has no violations', async ({ page }) => {
    await page.goto('/movies', { waitUntil: 'networkidle' });
    await page.getByRole('banner').getByRole('link', { name: 'Search movies, TV shows and people' }).click();

    const popup = page.getByRole('dialog', { name: 'Search' });

    await popup.getByRole('textbox').fill('the');
    // Кількість біля натиснутого «All» — отже, результати вже є.
    await expect(popup.getByRole('button', { pressed: true })).toHaveText(/\d/);

    await expectNoViolations(page);
});
