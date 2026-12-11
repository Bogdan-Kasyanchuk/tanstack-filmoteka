import { expect, test } from '@playwright/test';

import { readFixture } from '../fixtures/tmdb/lookup.ts';

// Наскрізна перевірка шару даних на заглушці `/` (design.md, D12):
// loader → server fn → TMDB (мок на фікстурах) → дегідратація → гідратація.
// Вимоги: specs/tmdb-data — «Server-only access», «View model instead of raw
// TMDB», «Freshness and CDN caching».
//
// Якщо Playwright узяв уже запущений `yarn dev` (reuseExistingServer), той
// ходить у справжній TMDB — назви не збіжуться з фікстурою.

const popular = readFixture('movie-popular.en.json') as { results: { title: string }[] };
const firstTitles = popular.results.slice(0, 5).map(movie => movie.title);

test('home lists the first popular movies from TMDB', async ({ page }) => {
    await page.goto('/');

    const list = page.getByTestId('popular-movies');

    for (const title of firstTitles) {
        await expect(list).toContainText(title);
    }
});

test('no raw TMDB fields in the HTML, hydration data included', async ({ request }) => {
    const html = await (await request.get('/')).text();

    expect(html).toContain(firstTitles[ 0 ]);

    for (const field of [ 'genre_ids', 'original_title', 'popularity' ]) {
        expect(html).not.toContain(field);
    }
});

test('the browser never talks to TMDB directly', async ({ page }) => {
    const tmdbRequests: string[] = [];

    page.on('request', request => {
        if (new URL(request.url()).hostname === 'api.themoviedb.org') {
            tmdbRequests.push(request.url());
        }
    });

    await page.goto('/');
    await expect(page.getByTestId('popular-movies')).toBeVisible();
    await page.waitForLoadState('networkidle');

    expect(tmdbRequests).toEqual([]);
});

test('the home document is cached on the CDN for the list class', async ({ request }) => {
    const response = await request.get('/');

    expect(response.headers()[ 'netlify-cdn-cache-control' ]).toContain('s-maxage=3600');
});
