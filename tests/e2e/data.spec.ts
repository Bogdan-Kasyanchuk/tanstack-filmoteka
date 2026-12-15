import { expect, test } from '@playwright/test';

import { readFixture } from '../fixtures/tmdb/lookup.ts';

// Наскрізна перевірка шару даних на головній (tmdb-data-layer, D12; page-home):
// loader → server fn → TMDB (мок на фікстурах) → дегідратація → гідратація.
// CDN-заголовок головної — у home.spec.ts.
// Вимоги: specs/tmdb-data — «Server-only access», «View model instead of raw
// TMDB», «Freshness and CDN caching».
//
// Якщо Playwright узяв уже запущений `yarn dev` (reuseExistingServer), той
// ходить у справжній TMDB — назви не збіжуться з фікстурою.

type Raw = { results: { title?: string, name?: string }[] };

const popular = (readFixture('movie-popular.en.json') as Raw).results;
const trendingToday = (readFixture('trending-all-day.en.json') as Raw).results
    .slice(0, 5)
    .map(item => item.title ?? item.name ?? '');

test('home shows the first popular movie and today’s trends from TMDB', async ({ page }) => {
    // Без автопрокрутки: h1 лишається першим фільмом, хоч би скільки вантажилась сторінка.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(popular[ 0 ]!.title!);

    const row = page.getByRole('region', { name: 'Trending today' });

    for (const title of trendingToday) {
        await expect(row).toContainText(title);
    }
});

test('no raw TMDB fields in the HTML, hydration data included', async ({ request }) => {
    const html = await (await request.get('/')).text();

    expect(html).toContain(popular[ 0 ]!.title!);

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
    await expect(page.getByTestId('home-hero')).toBeVisible();
    await page.waitForLoadState('networkidle');

    expect(tmdbRequests).toEqual([]);
});
