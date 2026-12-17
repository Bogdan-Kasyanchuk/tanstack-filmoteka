import { type Page, expect, test } from '@playwright/test';

// Сторінка сезону й модалка епізоду (page-season-episode-modal, D14):
// specs/season-page.
//
// Перед клієнтською навігацією й кліками, яким потрібен JS, — `networkidle`:
// клік до гідратації дав би звичайний перехід браузера чи нічого. Так само
// перед другим `goto` поспіль: WebKit вважає `replaceState` роутера старої
// сторінки, що ще гідратується, перериванням нового переходу.
//
// Дані — мок TMDB на фікстурах (playwright.config.ts): Breaking Bad, сезон 1
// (7 епізодів), повні епізоди 1 і 2. Якщо Playwright узяв уже запущений
// `yarn dev`, той ходить у справжній TMDB — і числа не збіжуться.

const SEASON = '/tv-shows/1396/season/1';

function main(page: Page) {
    return page.getByRole('main');
}

function episodeDialog(page: Page, name: string) {
    return page.getByRole('dialog', { name });
}

async function expectNotFound(page: Page) {
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('404');
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
}

function isDesktop(page: Page) {
    return (page.viewportSize()?.width ?? 0) >= 768;
}

function episodes(page: Page) {
    return main(page).getByRole('region', { name: 'Episodes' }).getByRole('link');
}

function card(page: Page, name: string) {
    return episodes(page).filter({ hasText: name });
}

// Плеєр YouTube — зовнішній iframe: у тестах він нікуди не ходить.
async function blockYouTube(page: Page) {
    await page.route(/youtube(-nocookie)?\.com/, async route => {
        await route.fulfill({ status: 204, body: '' });
    });
}

// Адреси (4.1): h1, модалка з адреси, 404.
test.describe('addresses', () => {
    test('season page', async ({ page }) => {
        const response = await page.goto(SEASON);

        expect(response?.status()).toBe(200);
        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Breaking Bad: Season 1');
    });

    test('an episode in the address opens its modal', async ({ page }) => {
        const response = await page.goto(`${ SEASON }?episode=1`);

        expect(response?.status()).toBe(200);
        await expect(episodeDialog(page, 'Pilot')).toBeVisible();
    });

    test.describe('not found', () => {
        for (const path of [
            `${ SEASON }?episode=abc`,
            `${ SEASON }?episode=99`,
            '/tv-shows/1396/season/99'
        ]) {
            test(path, async ({ page }) => {
                const response = await page.goto(path);

                expect(response?.status()).toBe(404);
                await expectNotFound(page);
            });
        }
    });
});

// Історія модалки (5.1, 8.2; `useEpisodeNavigation`, D2).
test.describe('history', () => {
    async function openPilotFromCard(page: Page) {
        await page.goto('/tv-shows/1396', { waitUntil: 'networkidle' });
        await page.goto(SEASON);
        await page.waitForLoadState('networkidle');
        await card(page, 'Pilot').click();
        await expect(episodeDialog(page, 'Pilot')).toBeVisible();
        await expect(page).toHaveURL(`${ SEASON }?episode=1`);
    }

    test('Back after opening from a card closes the modal', async ({ page }) => {
        await openPilotFromCard(page);
        await page.goBack();

        await expect(page).toHaveURL(SEASON);
        await expect(page.getByRole('dialog')).toHaveCount(0);
    });

    test('Esc closes it, and Back then does not open it again', async ({ page }) => {
        await openPilotFromCard(page);
        await page.keyboard.press('Escape');

        await expect(page).toHaveURL(SEASON);
        await expect(page.getByRole('dialog')).toHaveCount(0);

        await page.goBack();

        await expect(page).toHaveURL('/tv-shows/1396');
        await expect(page.getByRole('dialog')).toHaveCount(0);
    });

    // Два кроки: Next і Previous — епізоду 3 у фікстурах немає (D13).
    test('two steps and Back close the modal', async ({ page }) => {
        await openPilotFromCard(page);

        const dialog = page.getByRole('dialog');

        await dialog.getByRole('link', { name: 'Next episode' }).click();
        await expect(page).toHaveURL(`${ SEASON }?episode=2`);
        await dialog.getByRole('link', { name: 'Previous episode' }).click();
        await expect(page).toHaveURL(`${ SEASON }?episode=1`);
        await page.goBack();

        await expect(page).toHaveURL(SEASON);
        await expect(page.getByRole('dialog')).toHaveCount(0);
    });

    test('Close on a direct address removes episode', async ({ page }) => {
        await page.goto(`${ SEASON }?episode=2`);
        await page.waitForLoadState('networkidle');
        await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();

        await expect(page).toHaveURL(SEASON);
        await expect(page.getByRole('dialog')).toHaveCount(0);
    });
});

// 8.1 — вміст (spec «Season hero», «Episodes grid», «Episode modal content»).
test.describe('content', () => {
    test('desktop: crumbs, badges, h1, seven cards in four columns', async ({ page }) => {
        test.skip(!isDesktop(page), 'desktop layout only');
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(SEASON);

        const crumbs = main(page).getByRole('navigation', { name: 'Breadcrumb' });

        await expect(crumbs.getByRole('link', { name: 'TV Shows' })).toHaveAttribute('href', '/tv-shows');
        await expect(crumbs.getByRole('link', { name: 'Breaking Bad' })).toHaveAttribute('href', '/tv-shows/1396');
        await expect(crumbs).toContainText('Season 1');
        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Breaking Bad: Season 1');
        await expect(main(page).getByText('7 episodes')).toBeVisible();

        const cards = episodes(page);

        await expect(cards).toHaveCount(7);
        await expect(cards.first()).toHaveAccessibleName(/^Pilot January 20, 2008 · Standard E01 /);
        await expect(cards.last()).toContainText('Finale');

        const tops = await cards.evaluateAll(elements => elements.map(element => Math.round(element.getBoundingClientRect().top)));

        expect(new Set(tops.slice(0, 4)).size).toBe(1);
        expect(tops[ 4 ]).toBeGreaterThan(tops[ 0 ]!);
    });

    test('mobile: the description below the hero, two columns, TV Shows in the tab bar, the modal is a bottom sheet', async ({ page }) => {
        test.skip(isDesktop(page), 'mobile layout only');
        await page.goto(SEASON, { waitUntil: 'networkidle' });

        const poster = await main(page).locator('.animate-tilt').first().boundingBox();
        const description = await main(page).locator('[data-expandable]').first().boundingBox();

        expect(description!.y).toBeGreaterThan(poster!.y + poster!.height);

        const tops = await episodes(page).evaluateAll(elements => elements.map(element => Math.round(element.getBoundingClientRect().top)));

        expect(tops[ 0 ]).toBe(tops[ 1 ]);
        expect(tops[ 2 ]).toBeGreaterThan(tops[ 0 ]!);
        await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'TV', exact: true }))
            .toHaveAttribute('aria-current', 'page');

        await card(page, 'Pilot').click();

        const dialog = await page.getByRole('dialog').boundingBox();

        expect(Math.round(dialog!.y + dialog!.height)).toBe(page.viewportSize()!.height);
    });

    test('Ukrainian: the modal texts and tabs', async ({ page }) => {
        await page.goto(`/uk${ SEASON }?episode=1`);

        const dialog = episodeDialog(page, 'Пілотна серія');

        await expect(dialog).toBeVisible();
        await expect(dialog).toContainText('Пуститися берега · Сезон 1');
        await expect(dialog.getByRole('tab', { name: 'Огляд' })).toHaveAttribute('aria-selected', 'true');
        await expect(dialog.getByRole('tab', { name: /^Актори й знімальна група/ })).toBeVisible();
        await expect(dialog.getByRole('tab', { name: /^Медіа/ })).toBeVisible();
    });

    test('tabs: guests in Cast & crew, stills and videos in Media', async ({ page }) => {
        await page.goto(`${ SEASON }?episode=1`, { waitUntil: 'networkidle' });

        const dialog = episodeDialog(page, 'Pilot');

        await dialog.getByRole('tab', { name: /^Cast & crew/ }).click();

        const people = dialog.getByRole('tabpanel');

        await expect(people.getByRole('heading', { name: 'Cast' })).toBeVisible();
        await expect(people.getByRole('heading', { name: 'Crew' })).toBeVisible();
        await expect(people.getByText(/· Guest$/).first()).toBeVisible();

        await dialog.getByRole('tab', { name: /^Media/ }).click();

        const media = dialog.getByRole('tabpanel');

        await expect(media.getByRole('heading', { name: 'Stills' })).toBeVisible();
        await expect(media.getByRole('heading', { name: 'Videos' })).toBeVisible();
        await expect(media.getByRole('link', { name: /^Play / })).toHaveCount(14);
    });

    test('a video plays in place of its preview; Next episode stops it', async ({ page, context }) => {
        const youtube: string[] = [];

        await blockYouTube(page);
        page.on('request', request => {
            if (request.url().includes('youtube-nocookie.com')) {
                youtube.push(request.url());
            }
        });
        await page.goto(`${ SEASON }?episode=1`, { waitUntil: 'networkidle' });

        const dialog = episodeDialog(page, 'Pilot');

        await dialog.getByRole('tab', { name: /^Media/ }).click();
        await expect(page.locator('iframe')).toHaveCount(0);
        expect(youtube).toEqual([]);

        const preview = dialog.getByRole('link', { name: /^Play / }).first();
        const box = await preview.boundingBox();

        await preview.click();

        const player = dialog.locator('iframe');

        await expect(player).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/.+autoplay=1/);

        const playerBox = await player.boundingBox();

        expect(Math.round(playerBox!.x)).toBe(Math.round(box!.x));
        expect(Math.round(playerBox!.width)).toBe(Math.round(box!.width));
        expect(context.pages()).toHaveLength(1);

        await dialog.getByRole('link', { name: 'Next episode' }).click();
        await expect(page).toHaveURL(`${ SEASON }?episode=2`);
        await expect(page.locator('iframe')).toHaveCount(0);
    });
});

// 8.2 — модалка й сторінка під нею (spec «Episode modal address», «Episode modal navigation»).
test.describe('modal and the page', () => {
    test('a card opens the modal without scrolling; Next steps; Esc gives focus back to the card', async ({ page }) => {
        await page.goto(SEASON, { waitUntil: 'networkidle' });

        const pilot = card(page, 'Pilot');

        await pilot.scrollIntoViewIfNeeded();
        // Роутер запам'ятовує прокрутку запису за подіями `scroll`, а WebKit
        // шле їх на наступному кадрі: без паузи Back після закриття не мав би
        // позиції сторінки й прокрутив би її нагору.
        await page.evaluate(() => new Promise(resolve => {
            requestAnimationFrame(() => requestAnimationFrame(resolve));
        }));

        const before = await page.evaluate(() => window.scrollY);

        // З клавіатури: Safari не фокусує посилання на клік мишею.
        await pilot.focus();
        await page.keyboard.press('Enter');

        const dialog = page.getByRole('dialog');

        await expect(page).toHaveURL(`${ SEASON }?episode=1`);
        await expect(dialog).toHaveAccessibleName('Pilot');
        expect(await page.evaluate(() => window.scrollY)).toBe(before);

        await dialog.getByRole('link', { name: 'Next episode' }).click();
        await expect(page).toHaveURL(`${ SEASON }?episode=2`);
        await expect(dialog).toContainText('2 / 7');
        await expect(dialog.getByRole('heading', { level: 2 })).toHaveText('Cat\'s in the Bag...');
        expect(await page.evaluate(() => window.scrollY)).toBe(before);

        await page.keyboard.press('Escape');
        await expect(dialog).toHaveCount(0);
        await expect(pilot).toBeFocused();
        expect(await page.evaluate(() => window.scrollY)).toBe(before);
    });

    test('the page under the modal does not scroll', async ({ page }) => {
        await page.goto(`${ SEASON }?episode=1`, { waitUntil: 'networkidle' });
        await expect(page.getByRole('dialog')).toBeVisible();

        const before = await page.evaluate(() => window.scrollY);

        await page.mouse.move(5, 5);
        await page.mouse.wheel(0, 800);
        await page.waitForTimeout(200);

        expect(await page.evaluate(() => window.scrollY)).toBe(before);
    });
});

// 8.3 — документ, кеш і 404 (spec «Season document», «Season page not found»).
test.describe('document', () => {
    test('titles follow the modal', async ({ page }) => {
        await page.goto(SEASON, { waitUntil: 'networkidle' });
        await expect(page).toHaveTitle('Breaking Bad: Season 1 | Filmoteka');

        await page.goto(`${ SEASON }?episode=1`, { waitUntil: 'networkidle' });
        await expect(page).toHaveTitle('Pilot — Breaking Bad: Season 1 | Filmoteka');

        await page.getByRole('dialog').getByRole('link', { name: 'Next episode' }).click();
        await expect(page).toHaveTitle('Cat\'s in the Bag... — Breaking Bad: Season 1 | Filmoteka');

        await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
        await expect(page).toHaveTitle('Breaking Bad: Season 1 | Filmoteka');
    });

    test('Ukrainian titles', async ({ page }) => {
        await page.goto(`/uk${ SEASON }`, { waitUntil: 'networkidle' });
        await expect(page).toHaveTitle('Пуститися берега: Сезон 1 | Фільмотека');

        await page.goto(`/uk${ SEASON }?episode=1`);
        await expect(page).toHaveTitle('Пілотна серія — Пуститися берега: Сезон 1 | Фільмотека');
    });

    test('the document with an episode is cached on the CDN for a day', async ({ request }) => {
        const response = await request.get(`${ SEASON }?episode=1`);

        expect(response.status()).toBe(200);
        expect(response.headers()[ 'netlify-cdn-cache-control' ]).toContain('s-maxage=86400');
    });

    for (const path of [
        '/tv-shows/abc/season/1',
        '/tv-shows/1396/season/01',
        '/tv-shows/1396/season/99',
        `${ SEASON }?episode=abc`,
        `${ SEASON }?episode=0`,
        `${ SEASON }?episode=99`
    ]) {
        test(`${ path } is not found`, async ({ page }) => {
            const response = await page.goto(path);

            expect(response?.status()).toBe(404);
            await expectNotFound(page);
        });
    }

    for (const link of [ 'Missing season', 'Invalid episode' ]) {
        test(`client-side: "${ link }" shows not found`, async ({ page }) => {
            await page.goto('/e2e-titled', { waitUntil: 'networkidle' });
            await page.getByRole('link', { name: link }).click();

            await expectNotFound(page);
        });
    }
});

// 8.4 — без JS (spec «Season renders on the server and without JavaScript»).
test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('a card opens the modal; all panels in a row; Next and Close work', async ({ page }) => {
        await page.goto(SEASON);
        await card(page, 'Pilot').click();

        await expect(page).toHaveURL(`${ SEASON }?episode=1`);

        const dialog = episodeDialog(page, 'Pilot');

        await expect(dialog).toBeVisible();
        await expect(dialog.getByRole('tablist')).toHaveCount(0);

        for (const name of [ 'Cast', 'Crew', 'Stills', 'Videos' ]) {
            await expect(dialog.getByRole('heading', { name, exact: true })).toBeVisible();
        }

        await expect(dialog.getByText('Directed by')).toBeVisible();

        await dialog.getByRole('link', { name: 'Next episode' }).click();
        await expect(page).toHaveURL(`${ SEASON }?episode=2`);
        await expect(episodeDialog(page, 'Cat\'s in the Bag...')).toBeVisible();

        await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
        await expect(page.getByRole('dialog')).toHaveCount(0);
    });
});
