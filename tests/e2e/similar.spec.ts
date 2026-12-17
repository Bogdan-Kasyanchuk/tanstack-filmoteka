import { type Page, expect, test } from '@playwright/test';

import { readFixture } from '../fixtures/tmdb/lookup.ts';

import { SIMILAR_NONE_ID } from './tmdb-mock/scenarios.ts';

// Сторінки схожих (page-similar, D10): specs/similar-page.
//
// Перед клієнтською навігацією й кліками, яким потрібен JS, — `networkidle`:
// клік до гідратації дав би звичайний перехід браузера чи нічого.
//
// Дані — мок TMDB на фікстурах (playwright.config.ts). Якщо Playwright узяв
// уже запущений `yarn dev`, той ходить у справжній TMDB — і числа не збіжуться.

type RawPage = { results: { title: string }[] };

// Перша назва другої сторінки схожих 550 — щоб відрізнити її від першої.
const secondPageFirst = (readFixture('movie-550-similar-p2.en.json') as RawPage).results[ 0 ]!.title;

function main(page: Page) {
    return page.getByRole('main');
}

function crumbs(page: Page, name = 'Breadcrumb') {
    return main(page).getByRole('navigation', { name });
}

function grid(page: Page) {
    return page.getByTestId('similar-list');
}

// Номери пагінації — два набори (mobile і desktop), видимий — один.
function pageLink(page: Page, name: string) {
    return main(page).getByRole('navigation', { name: 'Pagination' }).getByRole('link', { name, exact: true }).filter({ visible: true });
}

async function expectNotFound(page: Page) {
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('404');
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
}

// Виклики server fn після запуску: назва експорту й вхід. У dev id функції —
// base64 JSON `{ file, export }` (`getSimilar_…`, `getMediaDetails_…`), вхід —
// у `payload` (seroval).
function recordServerFns(page: Page) {
    const calls: { name: string, payload: string }[] = [];

    page.on('request', request => {
        const match = /\/_serverFn\/([^?/]+)/.exec(request.url());

        if (!match) {
            return;
        }

        let name = match[ 1 ]!;

        try {
            name = (JSON.parse(Buffer.from(name, 'base64url').toString('utf8')) as { export: string }).export;
        } catch {
            // id не base64 — лишаємо як є
        }

        calls.push({ name, payload: new URL(request.url()).searchParams.get('payload') ?? '' });
    });

    return calls;
}

// Чи просили деталі саме цього тайтлу: preload карток під курсором (за
// наміром) запитує деталі інших id — це не повторний запит.
const detailsOf = (id: number) => (call: { name: string, payload: string }) => {
    return call.name.startsWith('getMediaDetails') && call.payload.includes(`{"t":0,"s":${ id }}`);
};

test.describe('addresses and document', () => {
    test('similar movies page', async ({ page }) => {
        const response = await page.goto('/movies/550/similar');

        expect(response?.status()).toBe(200);
        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Similar movies');
        await expect(page).toHaveTitle('Similar movies: Fight Club | Filmoteka');
    });

    test('a page past the first has it in the title', async ({ page }) => {
        await page.goto('/movies/550/similar?page=2');

        await expect(page).toHaveTitle('Similar movies: Fight Club, page 2 | Filmoteka');
    });

    test('Ukrainian title', async ({ page }) => {
        await page.goto('/uk/movies/550/similar');

        await expect(page).toHaveTitle('Схожі фільми: Бійцівський клуб | Фільмотека');
    });

    // Явне `?page=1` — той самий вміст, що й без нього.
    test('?page=1 is the first page', async ({ page }) => {
        await page.goto('/movies/550/similar?page=1');

        await expect(page).toHaveTitle('Similar movies: Fight Club | Filmoteka');
        await expect(grid(page).getByRole('listitem')).toHaveCount(20);
    });

    test('the document is cached on the CDN for a day', async ({ request }) => {
        const response = await request.get('/movies/550/similar');

        expect(response.headers()[ 'netlify-cdn-cache-control' ]).toContain('s-maxage=86400');
    });

    for (const path of [
        '/movies/abc/similar',
        '/movies/0550/similar',
        '/movies/550/similar?page=abc',
        '/movies/550/similar?page=0',
        '/movies/550/similar?page=501',
        `/movies/${ SIMILAR_NONE_ID }/similar`,
        '/tv-shows/999999999/similar'
    ]) {
        test(`${ path } is not found`, async ({ page }) => {
            const response = await page.goto(path);

            expect(response?.status()).toBe(404);
            await expectNotFound(page);
        });
    }

    // spec «Similar page not found»: так само й при переході в браузері.
    test('client-side: "Movie without similar" shows not found', async ({ page }) => {
        await page.goto('/e2e-titled', { waitUntil: 'networkidle' });
        await page.getByRole('link', { name: 'Movie without similar' }).click();

        await expect(page).toHaveURL(new RegExp(`/movies/${ SIMILAR_NONE_ID }/similar$`));
        await expectNotFound(page);
    });
});

test.describe('content', () => {
    test('en movie: crumbs, title card, h1, 20 cards, pagination', async ({ page }) => {
        await page.goto('/movies/550/similar');

        await expect(crumbs(page).getByRole('listitem')).toHaveText([ 'Home', '/Movies', '/Fight Club', '/Similar' ]);

        const card = main(page).getByRole('link', { name: /Back to movie/ });

        await expect(card).toHaveAttribute('href', '/movies/550');
        await expect(card).toContainText('Fight Club');
        await expect(card).toContainText('Movie');
        await expect(card).toContainText('1999');
        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Similar movies');
        await expect(grid(page).getByRole('listitem')).toHaveCount(20);
        await expect(pageLink(page, '2')).toHaveAttribute('href', '/movies/550/similar?page=2');
    });

    test('uk TV: texts in Ukrainian, the card leads to /uk/tv-shows/1396', async ({ page }) => {
        await page.goto('/uk/tv-shows/1396/similar', { waitUntil: 'networkidle' });

        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Схожі телешоу');
        await expect(crumbs(page, 'Навігаційний ланцюжок').getByRole('link', { name: 'Телешоу' })).toHaveAttribute('href', '/uk/tv-shows');

        const card = main(page).getByRole('link', { name: /До телешоу/ });

        await expect(card).toContainText('Пуститися берега');
        await card.click();
        await expect(page).toHaveURL(/\/uk\/tv-shows\/1396$/);
    });

    test('the section is current in the menu', async ({ page }) => {
        await page.goto('/tv-shows/1396/similar');

        await expect(page.getByRole('navigation', { name: 'Main' }).locator('[aria-current="page"]')).toHaveText(/TV/);
    });

    test('pagination: page 2 → ?page=2 with a new title, page 1 → no page in the address', async ({ page }) => {
        await page.goto('/movies/550/similar', { waitUntil: 'networkidle' });

        await pageLink(page, '2').click();
        await expect(page).toHaveURL(/\/movies\/550\/similar\?page=2$/);
        await expect(page).toHaveTitle('Similar movies: Fight Club, page 2 | Filmoteka');
        await expect(grid(page).getByRole('listitem').first()).toContainText(secondPageFirst);

        await pageLink(page, '1').click();
        await expect(page).toHaveURL(/\/movies\/550\/similar$/);
        await expect(page).toHaveTitle('Similar movies: Fight Club | Filmoteka');
    });
});

test.describe('mobile 390', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('the tab bar marks Movies; "Back to movie" is in the card', async ({ page }) => {
        await page.goto('/movies/550/similar');

        await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Movies' })).toHaveAttribute('aria-current', 'page');

        const card = main(page).getByRole('link', { name: /Back to movie/ });

        await expect(card).toBeVisible();
        await expect(card.getByText('Back to movie')).toBeVisible();
        await expect(grid(page).getByRole('listitem')).toHaveCount(20);
    });
});

// spec «Similar shares title data with details»: той самий запис кешу деталей.
test.describe('data', () => {
    test('"Similar movies" on the details asks only for similar; the card back asks for nothing', async ({ page }) => {
        await page.goto('/movies/550', { waitUntil: 'networkidle' });

        const serverFns = recordServerFns(page);

        await page.getByRole('link', { name: 'Similar movies' }).click();
        await expect(page).toHaveURL(/\/movies\/550\/similar$/);
        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Similar movies');
        await page.waitForLoadState('networkidle');

        expect(serverFns.map(call => call.name)).toContain('getSimilar_createServerFn_handler');
        expect(serverFns.filter(detailsOf(550))).toEqual([]);

        serverFns.length = 0;

        await main(page).getByRole('link', { name: /Back to movie/ }).click();
        await expect(page).toHaveURL(/\/movies\/550$/);
        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Fight Club');
        await page.waitForLoadState('networkidle');

        expect(serverFns.filter(detailsOf(550))).toEqual([]);
    });
});

test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('the server sends the card, 20 cards and pagination; page 2 opens by a link', async ({ page }) => {
        await page.goto('/movies/550/similar');

        await expect(main(page).getByRole('link', { name: /Back to movie/ })).toHaveAttribute('href', '/movies/550');
        await expect(grid(page).getByRole('listitem')).toHaveCount(20);
        await expect(main(page).locator('[data-slot="skeleton"], .animate-shimmer')).toHaveCount(0);

        await pageLink(page, '2').click();
        await expect(page).toHaveURL(/\/movies\/550\/similar\?page=2$/);
        await expect(grid(page).getByRole('listitem').first()).toContainText(secondPageFirst);
    });
});
