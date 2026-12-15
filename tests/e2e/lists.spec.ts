import { type Page, expect, test } from '@playwright/test';

import { readFixture } from '../fixtures/tmdb/lookup.ts';

// Сторінки списків (page-lists): specs/list-pages і ui-kit «Filter tabs».
//
// Мок TMDB зіставляє лише шлях і мову: на будь-яку `page` він віддає ту
// саму фікстуру, тож «сторінка за межами» тут не трапляється — її покриває
// Vitest (design.md, D9).
//
// Перед клієнтською навігацією — `networkidle`: клік до гідратації дав би
// звичайний перехід браузера і SSR замість роутера.

type Raw = { results: { title?: string, name?: string }[] };

function titles(file: string) {
    return (readFixture(file) as Raw).results.map(item => item.title ?? item.name ?? '');
}

// Назва, що є в першому списку і якої немає в другому: розрізняє, який
// список показано (перші записи now_playing і popular часто збігаються).
function onlyIn(file: string, other: string) {
    const exclude = new Set(titles(other));
    const title = titles(file).find(item => item !== '' && !exclude.has(item));

    expect(title, `${ file } has a title missing from ${ other }`).toBeDefined();

    return title!;
}

const nowPlaying = onlyIn('movie-now-playing.en.json', 'movie-popular.en.json');
const popular = onlyIn('movie-popular.en.json', 'movie-now-playing.en.json');

function main(page: Page) {
    return page.getByRole('main');
}

function filters(page: Page, name: string) {
    return main(page).getByRole('group', { name });
}

async function expectNotFound(page: Page) {
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('404');
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
}

test.describe('Movies', () => {
    test('the default list: «Now playing», page 1', async ({ page }) => {
        await page.goto('/movies');

        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Movies');
        await expect(main(page).getByText('Movies that are currently in theatres')).toBeVisible();
        await expect(filters(page, 'Movie lists').getByRole('link', { name: 'Now playing' })).toHaveAttribute('aria-current', 'page');
        await expect(main(page)).toContainText(nowPlaying);
        await expect(page).toHaveTitle('Movies: Now playing | Filmoteka');
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', 'Movies that are currently in theatres');
    });

    test('a filter link to the default list has no parameter', async ({ page }) => {
        await page.goto('/uk/movies?type=popular');

        const group = filters(page, 'Списки фільмів');

        await expect(group.getByRole('link', { name: 'Зараз у прокаті' })).toHaveAttribute('href', '/uk/movies');
        await expect(group.getByRole('link', { name: 'Популярні' })).toHaveAttribute('aria-current', 'page');
        await expect(page).toHaveTitle('Фільми: Популярні | Фільмотека');
    });

    test('filters and pagination keep each other’s rules', async ({ page }) => {
        await page.goto('/movies?type=popular&page=3');

        await expect(filters(page, 'Movie lists').getByRole('link', { name: 'Top rated' })).toHaveAttribute('href', '/movies?type=top_rated');
        await expect(main(page).getByRole('navigation', { name: 'Pagination' }).getByRole('link', { name: 'Next page' }))
            .toHaveAttribute('href', '/movies?type=popular&page=4');
    });

    test('switching a filter, then Back', async ({ page }) => {
        await page.goto('/movies', { waitUntil: 'networkidle' });
        await filters(page, 'Movie lists').getByRole('link', { name: 'Popular' }).click();

        await expect(page).toHaveURL(/\/movies\?type=popular$/);
        await expect(page).toHaveTitle('Movies: Popular | Filmoteka');
        await expect(main(page).getByText('Popular movies', { exact: true })).toBeVisible();
        await expect(main(page)).toContainText(popular);

        await page.goBack();

        await expect(page).toHaveURL(/\/movies$/);
        await expect(filters(page, 'Movie lists').getByRole('link', { name: 'Now playing' })).toHaveAttribute('aria-current', 'page');
        await expect(main(page)).toContainText(nowPlaying);
        await expect(page).toHaveTitle('Movies: Now playing | Filmoteka');
    });

    for (const search of [ '?type=550', '?type=550/similar', '?page=abc', '?page=501' ]) {
        test(`/movies${ search } is not found`, async ({ page }) => {
            const response = await page.goto(`/movies${ search }`);

            expect(response?.status()).toBe(404);
            await expectNotFound(page);
        });
    }

    test('an invalid list during client navigation is not found, not an error', async ({ page }) => {
        await page.goto('/e2e-titled', { waitUntil: 'networkidle' });
        await page.getByRole('main').getByRole('link', { name: 'Invalid movie list' }).click();

        await expect(page).toHaveURL(/\/movies\?type=550$/);
        await expectNotFound(page);
    });

    // Сервер і браузер рендерять ту саму сторінку: мова, фільтр і номер
    // сторінки — з адреси, а не з середовища.
    test('a Ukrainian filtered page hydrates without mismatches', async ({ page }) => {
        const hydrationErrors: string[] = [];

        page.on('console', message => {
            if (/hydrat/i.test(message.text())) {
                hydrationErrors.push(message.text());
            }
        });

        await page.goto('/uk/movies?type=popular&page=3', { waitUntil: 'networkidle' });

        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Фільми');
        await expect(page).toHaveTitle('Фільми: Популярні, сторінка 3 | Фільмотека');
        expect(hydrationErrors).toEqual([]);
    });

    test('the list document is cached on the CDN for an hour', async ({ request }) => {
        const response = await request.get('/movies?type=popular');

        expect(response.status()).toBe(200);
        expect(response.headers()[ 'netlify-cdn-cache-control' ]).toContain('s-maxage=3600');
    });

    test('Back to a list already seen reads it from the cache', async ({ page }) => {
        await page.goto('/movies?type=popular', { waitUntil: 'networkidle' });
        await filters(page, 'Movie lists').getByRole('link', { name: 'Now playing' }).click();
        await expect(page).toHaveURL(/\/movies$/);
        await expect(main(page)).toContainText(nowPlaying);

        const serverFns: string[] = [];

        page.on('request', request => {
            if (request.url().includes('/_serverFn/')) {
                serverFns.push(request.url());
            }
        });

        await page.goBack();

        await expect(page).toHaveURL(/\/movies\?type=popular$/);
        await expect(main(page)).toContainText(popular);
        await page.waitForLoadState('networkidle');

        expect(serverFns).toEqual([]);
    });
});

test.describe('TV Shows', () => {
    test('in Ukrainian: «Airing today» by default', async ({ page }) => {
        await page.goto('/uk/tv-shows');

        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Телешоу');
        await expect(main(page).getByText('Телешоу в ефірі сьогодні', { exact: true })).toBeVisible();
        await expect(filters(page, 'Списки телешоу').getByRole('link', { name: 'В ефірі сьогодні' })).toHaveAttribute('aria-current', 'page');
        await expect(page).toHaveTitle('Телешоу: В ефірі сьогодні | Фільмотека');
    });

    test.describe('without JavaScript', () => {
        test.use({ javaScriptEnabled: false });

        test('a filter is a plain link to its list', async ({ page }) => {
            const popularShow = onlyIn('tv-popular.en.json', 'tv-airing-today.en.json');

            await page.goto('/tv-shows');
            await filters(page, 'TV show lists').getByRole('link', { name: 'Popular' }).click();

            await expect(page).toHaveURL(/\/tv-shows\?type=popular$/);
            await expect(main(page)).toContainText(popularShow);
            await expect(filters(page, 'TV show lists').getByRole('link', { name: 'Popular' })).toHaveAttribute('aria-current', 'page');
        });
    });

    test('/tv-shows?type=now_playing is not found: a movie list', async ({ page }) => {
        const response = await page.goto('/tv-shows?type=now_playing');

        expect(response?.status()).toBe(404);
        await expectNotFound(page);
    });
});

test.describe('People', () => {
    const firstPerson = titles('person-popular.en.json')[ 0 ]!;

    test('person cards, no filters', async ({ page }) => {
        await page.goto('/people');

        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('People');
        await expect(main(page).getByText('Actors, film crew members of films and tv shows.')).toBeVisible();
        await expect(main(page).getByRole('link', { name: new RegExp(`^${ escapeRegExp(firstPerson) }.*Person · `) }).first()).toBeVisible();
        await expect(main(page).getByRole('group')).toHaveCount(0);
        await expect(main(page).getByRole('navigation', { name: 'Pagination' })).toBeVisible();
        await expect(page).toHaveTitle('People | Filmoteka');
    });

    test('a page past the first is named', async ({ page }) => {
        await page.goto('/people?page=3');

        await expect(page).toHaveTitle('People, page 3 | Filmoteka');
    });

    test('/people?page=abc is not found', async ({ page }) => {
        const response = await page.goto('/people?page=abc');

        expect(response?.status()).toBe(404);
        await expectNotFound(page);
    });

    test('an unknown parameter is ignored', async ({ page }) => {
        const response = await page.goto('/people?type=popular');

        expect(response?.status()).toBe(200);
        await expect(main(page)).toContainText(firstPerson);
        await expect(page).toHaveTitle('People | Filmoteka');
    });
});

test.describe('Trending', () => {
    test('defaults: today, all; not a navigation section', async ({ page }) => {
        await page.goto('/trending');

        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Trending');
        await expect(filters(page, 'Period').getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page');
        await expect(filters(page, 'Type').getByRole('link', { name: 'All' })).toHaveAttribute('aria-current', 'page');
        await expect(main(page)).toContainText(titles('trending-all-day.en.json')[ 0 ]!);
        await expect(page).toHaveTitle('Trending: Today, All | Filmoteka');
        await expect(page.locator('meta[name="description"]'))
            .toHaveAttribute('content', 'Trending today movies, tv shows, actors and film crew members of films and tv shows.');

        // Пункту Trending у меню й таб-барі немає, і жоден інший не поточний.
        await expect(page.getByRole('navigation', { name: 'Main' }).locator('[aria-current]')).toHaveCount(0);
    });

    test('people trending today', async ({ page }) => {
        const firstPerson = titles('trending-person-day.en.json')[ 0 ]!;

        await page.goto('/trending?type=person');

        await expect(main(page).getByRole('link', { name: new RegExp(`^${ escapeRegExp(firstPerson) }.*Person · `) }).first()).toBeVisible();
        await expect(filters(page, 'Type').getByRole('link', { name: 'People' })).toHaveAttribute('aria-current', 'page');
        await expect(page).toHaveTitle('Trending: Today, People | Filmoteka');
    });

    test('this week', async ({ page }) => {
        await page.goto('/trending?time=week');

        await expect(main(page)).toContainText(onlyIn('trending-all-week.en.json', 'trending-all-day.en.json'));
        await expect(main(page).getByText(/^Trending this week movies/)).toBeVisible();
        await expect(filters(page, 'Period').getByRole('link', { name: 'This week' })).toHaveAttribute('aria-current', 'page');
        await expect(page).toHaveTitle('Trending: This week, All | Filmoteka');
    });

    test('a type filter keeps the period and drops the page', async ({ page }) => {
        await page.goto('/trending?time=week&page=2');

        await expect(filters(page, 'Type').getByRole('link', { name: 'People' })).toHaveAttribute('href', '/trending?time=week&type=person');
        await expect(filters(page, 'Period').getByRole('link', { name: 'Today' })).toHaveAttribute('href', '/trending');
    });

    test('/uk/trending?time=month is not found, in Ukrainian', async ({ page }) => {
        const response = await page.goto('/uk/trending?time=month');

        expect(response?.status()).toBe(404);
        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('404');
        await expect(main(page).getByText('На жаль, ми не змогли знайти цю сторінку.')).toBeVisible();
    });

    test('on mobile every filter group is one scrolling row of chips', async ({ page }) => {
        test.skip((page.viewportSize()?.width ?? 0) >= 768, 'mobile layout only');

        await page.goto('/trending');

        for (const name of [ 'Period', 'Type' ]) {
            const group = filters(page, name);
            const row = await group.evaluate(element => ({
                height: element.clientHeight,
                chip: element.querySelector('a')?.offsetHeight ?? 0,
                overflowX: getComputedStyle(element).overflowX
            }));

            expect(row.height, `${ name }: one row`).toBe(row.chip);
            expect(row.overflowX, `${ name }: scrolls`).toBe('auto');
        }

        await page.goto('/movies');

        const movieLists = await filters(page, 'Movie lists').evaluate(element => element.scrollWidth > element.clientWidth);

        expect(movieLists, 'movie lists overflow 390 and scroll').toBe(true);
    });
});

function escapeRegExp(text: string) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
