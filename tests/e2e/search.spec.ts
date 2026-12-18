import { type Page, type Route, expect, test } from '@playwright/test';

import { SEARCH_FAIL_QUERY } from './tmdb-mock/scenarios.ts';

// Пошук (зміна search): spec `search`. Мок TMDB на будь-який запит віддає
// фікстури «the», крім особливих запитів (tmdb-mock/scenarios.ts), тож, який
// запит показано, видно із заголовка «Results for …».
//
// Перед взаємодією — `networkidle`: до гідратації поле — звичайна форма.

const SERVER_FN = /\/_serverFn\//;

function main(page: Page) {
    return page.getByRole('main');
}

function field(page: Page) {
    return main(page).getByRole('textbox', { name: 'Search movies, TV shows and people' });
}

function types(page: Page) {
    return main(page).getByRole('group', { name: 'Type' });
}

function results(page: Page, query: string) {
    return main(page).getByRole('heading', { level: 2, name: `Results for “${ query }”` });
}

function hint(page: Page) {
    return main(page).getByText('Type at least 3 characters', { exact: true });
}

async function open(page: Page, url: string) {
    await page.goto(url, { waitUntil: 'networkidle' });
}

async function expectNotFound(page: Page) {
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText([ '404' ]);
    await expect(main(page).getByRole('search')).toHaveCount(0);
    await expect(page.getByText('Nothing found')).toHaveCount(0);
}

// Запит server fn із текстом `query` у вхідних даних.
function asksFor(route: Route, query: string) {
    return decodeURIComponent(route.request().url()).includes(`"${ query }"`);
}

// Запити пошуку з браузера: їх не має бути там, де шукати ще нічого.
function countServerFns(page: Page) {
    const urls: string[] = [];

    page.on('request', request => {
        if (SERVER_FN.test(request.url())) {
            urls.push(request.url());
        }
    });

    return urls;
}

test.describe('address', () => {
    test('a full Ukrainian address', async ({ page }) => {
        const response = await page.goto('/uk/search?query=the&type=movie');

        expect(response?.status()).toBe(200);
        await expect(main(page).getByRole('textbox', { name: 'Пошук фільмів, телешоу та людей' })).toHaveValue('the');
        await expect(main(page).getByRole('group', { name: 'Тип' }).getByRole('link', { name: 'Фільми' })).toHaveAttribute('aria-current', 'page');
        await expect(main(page).getByRole('heading', { level: 2, name: 'Результати для «the»' })).toBeVisible();
        await expect(page).toHaveTitle('Результати для «the»: Фільми | Фільмотека');
    });

    test('results in English: heading, cards, pagination; no current section', async ({ page }) => {
        await page.goto('/search?query=the');

        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText([ 'Search' ]);
        await expect(results(page, 'the')).toBeVisible();
        await expect(page.getByTestId('search-results').getByRole('link').first()).toBeVisible();
        await expect(types(page).getByRole('link', { name: 'All' })).toHaveAttribute('aria-current', 'page');
        await expect(main(page).getByRole('navigation', { name: 'Pagination' })).toBeVisible();
        // Меню хедера й таб-бар: видиме лише одне з них.
        await expect(page.getByRole('navigation', { name: 'Main' }).locator('[aria-current="page"]')).toHaveCount(0);
    });

    test('a numeric query is a text', async ({ page }) => {
        const response = await page.goto('/search?query=1917');

        expect(response?.status()).toBe(200);
        await expect(field(page)).toHaveValue('1917');
        await expect(results(page, '1917')).toBeVisible();
    });

    test('pagination keeps the search', async ({ page }) => {
        await page.goto('/search?query=the&type=movie&adult=true');

        await expect(main(page).getByRole('navigation', { name: 'Pagination' }).getByRole('link', { name: 'Next page' }))
            .toHaveAttribute('href', '/search?query=the&type=movie&adult=true&page=2');
        await expect(main(page).getByRole('switch', { name: 'Adult' })).toBeChecked();
    });

    test('the language switch keeps the search', async ({ page }) => {
        // Після гідратації — чому, див. «language switcher» в i18n.spec.ts.
        await open(page, '/search?query=the&type=tv&page=2');
        await page.getByRole('banner').getByRole('link', { name: /^UK/ }).click();

        await expect(page).toHaveURL(/\/uk\/search\?query=the&type=tv&page=2$/);
        await expect(page).toHaveTitle('Результати для «the»: Телешоу, сторінка 2 | Фільмотека');
    });

    for (const search of [ 'query=the&type=collection', 'query=the&adult=foo', 'query=the&page=0', 'query=the&page=50' ]) {
        test(`/search?${ search } is not found`, async ({ page }) => {
            const response = await page.goto(`/search?${ search }`);

            expect(response?.status()).toBe(404);
            await expectNotFound(page);
        });
    }

    test('the document is not stored by the CDN', async ({ request }) => {
        const response = await request.get('/search?query=the');

        expect(response.status()).toBe(200);
        expect(response.headers()[ 'netlify-cdn-cache-control' ]).toContain('no-store');
    });

    test('a data failure is the whole page, with one h1', async ({ page }) => {
        const response = await page.goto(`/search?query=${ SEARCH_FAIL_QUERY }`);

        expect(response?.status()).toBe(500);
        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText([ 'Something went wrong' ]);
        await expect(main(page).getByRole('search')).toHaveCount(0);
    });
});

test.describe('without a query', () => {
    for (const search of [ '', '?query=%20%20%20' ]) {
        test(`/search${ search } invites to search and asks for nothing`, async ({ page }) => {
            const requests = countServerFns(page);

            await open(page, `/search${ search }`);

            await expect(field(page)).toHaveValue('');
            await expect(main(page).getByRole('heading', { level: 2 })).toHaveText([ 'Start your search' ]);
            await expect(main(page).getByRole('button', { name: 'Clear search' })).toHaveCount(0);
            await expect(hint(page)).toHaveCount(0);
            await expect(page).toHaveTitle('Search | Filmoteka');
            expect(requests).toEqual([]);
        });
    }

    test('a short query: the hint under the field', async ({ page }) => {
        await page.goto('/search?query=it');

        await expect(field(page)).toHaveValue('it');
        await expect(hint(page)).toBeVisible();
        await expect(main(page).getByRole('heading', { level: 2 })).toHaveText([ 'Start your search' ]);
    });
});

test('nothing found, then "Clear search" keeps the type', async ({ page }) => {
    await open(page, '/search?query=xyzq&type=movie');

    await expect(results(page, 'xyzq')).toBeVisible();
    await expect(main(page).getByRole('heading', { name: 'Nothing found' })).toBeVisible();
    await expect(main(page).getByRole('navigation', { name: 'Pagination' })).toHaveCount(0);

    await main(page).getByRole('link', { name: 'Clear search' }).click();

    await expect(page).toHaveURL(/\/search\?type=movie$/);
    await expect(field(page)).toHaveValue('');
    await expect(main(page).getByRole('heading', { name: 'Start your search' })).toBeVisible();
});

test.describe('typing', () => {
    test('a pause shows the results; Back skips the typing', async ({ page }) => {
        await page.goto('/movies');
        await open(page, '/search');
        await field(page).pressSequentially('the', { delay: 30 });

        await expect(page).toHaveURL(/\/search\?query=the$/);
        await expect(results(page, 'the')).toBeVisible();
        await expect(page).toHaveTitle('Results for “the” | Filmoteka');
        await expect(field(page)).toBeFocused();

        await field(page).pressSequentially(' wire', { delay: 30 });
        await expect(results(page, 'the wire')).toBeVisible();
        await expect(page.getByRole('status')).toHaveText('Results for “the wire”');

        await page.goBack();
        await expect(page).toHaveURL(/\/movies$/);
    });

    test('a response slower than a second: the field keeps the focus and the text', async ({ page }) => {
        await page.route(SERVER_FN, async route => {
            if (asksFor(route, 'the')) {
                await new Promise(resolve => {
                    setTimeout(resolve, 2500);
                });
            }

            // Запит міг уже скасувати новіший.
            await route.continue().catch(() => undefined);
        });
        await open(page, '/search');
        await field(page).pressSequentially('the');

        // Сторінка завантаження — лише під полем.
        await expect(main(page).getByText('Loading…')).toBeVisible();
        await expect(field(page)).toBeFocused();

        await page.keyboard.type(' wire');
        await expect(field(page)).toHaveValue('the wire');
        await expect(results(page, 'the wire')).toBeVisible();
        await expect(field(page)).toBeFocused();
        await expect(field(page)).toHaveValue('the wire');

        // Стара відповідь уже прийшла б — і нічого не змінила.
        await page.waitForTimeout(2500);
        await expect(results(page, 'the wire')).toBeVisible();
        await expect(field(page)).toHaveValue('the wire');
    });

    test('too short to search: the results stay', async ({ page }) => {
        await open(page, '/search?query=the');

        const requests = countServerFns(page);

        await field(page).fill('th');

        await expect(hint(page)).toBeVisible();
        await page.waitForTimeout(500);
        await expect(results(page, 'the')).toBeVisible();
        await expect(page).toHaveURL(/\/search\?query=the$/);
        expect(requests).toEqual([]);
    });

    test('the clear button: at once, the focus stays, the type too', async ({ page }) => {
        await open(page, '/search?query=the&type=tv');
        await field(page).click();
        await main(page).getByRole('button', { name: 'Clear search' }).click();

        await expect(field(page)).toHaveValue('');
        await expect(field(page)).toBeFocused();
        await expect(page).toHaveURL(/\/search\?type=tv$/);
        await expect(main(page).getByRole('heading', { name: 'Start your search' })).toBeVisible();
    });

    // Повільний JS: текст, набраний до гідратації, не зникає і стає запитом.
    test('a text typed before hydration is searched', async ({ page }) => {
        let release = () => {};
        const hold = new Promise<void>(resolve => {
            release = resolve;
        });

        await page.route('**/*', async route => {
            if (route.request().resourceType() === 'script') {
                await hold;
            }

            await route.continue();
        });
        await page.goto('/search', { waitUntil: 'commit' });
        await field(page).fill('the');
        release();

        await expect(results(page, 'the')).toBeVisible();
        await expect(field(page)).toHaveValue('the');
    });
});

test.describe('the field follows the address', () => {
    test('Back and Forward between two searches', async ({ page }) => {
        await open(page, '/search?query=the');
        await open(page, '/search?query=wire');

        await page.goBack({ waitUntil: 'networkidle' });
        await expect(field(page)).toHaveValue('the');
        await expect(results(page, 'the')).toBeVisible();

        await page.goForward({ waitUntil: 'networkidle' });
        await expect(field(page)).toHaveValue('wire');
        await expect(results(page, 'wire')).toBeVisible();
    });

    test('return from a card', async ({ page }) => {
        await open(page, '/search?query=the&type=movie&page=2');
        await page.getByTestId('search-results').getByRole('link').first().click();
        await expect(page).toHaveURL(/\/movies\/\d+$/);

        await page.goBack();

        await expect(page).toHaveURL(/\/search\?query=the&type=movie&page=2$/);
        await expect(field(page)).toHaveValue('the');
        await expect(types(page).getByRole('link', { name: 'Movies' })).toHaveAttribute('aria-current', 'page');
        await expect(results(page, 'the')).toBeVisible();
    });
});

test.describe('filters', () => {
    test('a type picked before the pause ends', async ({ page }) => {
        await open(page, '/search');
        await field(page).fill('the');
        await types(page).getByRole('link', { name: 'Movies' }).click();

        await expect(page).toHaveURL(/\/search\?query=the&type=movie$/);
        await expect(results(page, 'the')).toBeVisible();
        await expect(page).toHaveTitle('Results for “the”: Movies | Filmoteka');

        // Пауза набору минула — вибраний тип на місці.
        await page.waitForTimeout(500);
        await expect(page).toHaveURL(/\/search\?query=the&type=movie$/);
    });

    test('Adult from the keyboard: the first page, the query and the type stay', async ({ page }) => {
        await open(page, '/search?query=the&type=movie&page=3');

        const adult = main(page).getByRole('switch', { name: 'Adult' });

        await expect(adult).not.toBeChecked();
        await adult.focus();
        await page.keyboard.press('Space');

        await expect(page).toHaveURL(/\/search\?query=the&type=movie&adult=true$/);
        await expect(adult).toBeChecked();

        await page.goBack();
        await expect(page).toHaveURL(/\/search\?query=the&type=movie&page=3$/);
        await expect(adult).not.toBeChecked();
    });

    test('Back undoes a type', async ({ page }) => {
        await open(page, '/search?query=the');
        await types(page).getByRole('link', { name: 'People' }).click();
        await expect(page).toHaveURL(/type=person$/);

        await page.goBack();

        await expect(page).toHaveURL(/\/search\?query=the$/);
        await expect(types(page).getByRole('link', { name: 'All' })).toHaveAttribute('aria-current', 'page');
    });
});

test('the page hydrates without mismatches', async ({ page }) => {
    const errors: string[] = [];

    page.on('console', message => {
        if (/hydrat|did not match/i.test(message.text())) {
            errors.push(message.text());
        }
    });

    for (const url of [ '/search', '/uk/search?query=the&type=movie&adult=true', '/search?query=xyzq' ]) {
        await open(page, url);
    }

    expect(errors).toEqual([]);
});

// Попап пошуку в хедері (D9, D10).

function trigger(page: Page) {
    return page.getByRole('banner').getByRole('link', { name: 'Search movies, TV shows and people' });
}

function popup(page: Page) {
    return page.getByRole('dialog', { name: 'Search' });
}

function popupField(page: Page) {
    return popup(page).getByRole('textbox');
}

async function openPopup(page: Page, url = '/movies') {
    await open(page, url);
    await trigger(page).click();
    await expect(popupField(page)).toBeFocused();
}

// Позначка на вікні: перезавантаження документа її зітре.
async function markDocument(page: Page) {
    await page.evaluate(() => {
        Object.assign(window, { sameDocument: true });
    });
}

async function expectSameDocument(page: Page) {
    expect(await page.evaluate(() => 'sameDocument' in window)).toBe(true);
}

test.describe('popup', () => {
    test('Enter opens it, Escape closes it at once and returns the focus', async ({ page }) => {
        await open(page, '/movies');
        await trigger(page).focus();
        await page.keyboard.press('Enter');

        await expect(popupField(page)).toBeFocused();
        await expect(popupField(page)).toHaveValue('');
        await expect(page).toHaveURL(/\/movies$/);

        await page.keyboard.type('the');
        await page.keyboard.press('Escape');

        await expect(popup(page)).toHaveCount(0);
        await expect(trigger(page)).toBeFocused();
        await expect(page).toHaveURL(/\/movies$/);
    });

    test('"Close" and a click outside close it', async ({ page, isMobile }) => {
        await openPopup(page);
        await popup(page).getByRole('button', { name: 'Close' }).click();
        await expect(popup(page)).toHaveCount(0);

        // На mobile попап — весь екран, поза ним нічого немає.
        if (!isMobile) {
            await trigger(page).click();
            await expect(popup(page)).toBeVisible();
            await page.mouse.click(20, 400);
            await expect(popup(page)).toHaveCount(0);
        }
    });

    test('Tab stays inside', async ({ page, browserName }) => {
        // Safari за замовчуванням не зупиняє Tab на посиланнях.
        test.skip(browserName === 'webkit');

        await openPopup(page);
        await expect(popup(page).getByRole('listitem')).toHaveCount(4);

        for (let press = 0; press < 15; press++) {
            await page.keyboard.press('Tab');

            // `body` — фокус у рядку адреси браузера, а не на сторінці під попапом.
            expect(await page.evaluate(() => document.activeElement === document.body || document.activeElement?.closest('dialog') !== null)).toBe(true);
        }
    });

    test('trends before typing, by type', async ({ page }) => {
        await openPopup(page);

        await expect(popup(page).getByRole('heading', { name: 'Trending now' })).toBeVisible();
        await expect(popup(page).getByRole('listitem')).toHaveCount(4);
        await expect(popup(page).getByRole('link', { name: 'See all' })).toHaveAttribute('href', '/trending');

        await popup(page).getByRole('button', { name: 'People' }).click();

        await expect(popup(page).getByRole('link', { name: 'See all' })).toHaveAttribute('href', '/trending?type=person');
        await expect(popup(page).getByRole('listitem').first().getByRole('link')).toHaveAttribute('href', /^\/people\/\d+$/);
    });

    test('the preview: counts, groups, one type without a request, then erasing', async ({ page }) => {
        await openPopup(page);
        await popupField(page).pressSequentially('the', { delay: 30 });

        await expect(popup(page).getByRole('button', { name: 'Movies 10,000+' })).toBeVisible();
        await expect(popup(page).getByRole('region')).toHaveCount(3);
        await expect(popup(page).getByRole('region', { name: 'Movies' }).getByRole('listitem')).toHaveCount(3);
        await expect(popup(page).locator('mark').first()).toHaveText(/^the$/i);

        const requests = countServerFns(page);

        await popup(page).getByRole('button', { name: /^Movies/ }).click();
        await expect(popup(page).getByRole('region')).toHaveCount(1);
        await expect(popup(page).getByRole('listitem')).toHaveCount(5);
        expect(requests).toEqual([]);

        await popup(page).getByRole('button', { name: 'Clear search' }).click();
        await expect(popup(page).getByRole('heading', { name: 'Trending now' })).toBeVisible();
        await expect(popupField(page)).toBeFocused();
    });

    test('nothing found', async ({ page }) => {
        await openPopup(page);
        await popupField(page).fill('zorro');

        await expect(popup(page).getByRole('heading', { name: 'No results for “zorro”' })).toBeVisible();
        await expect(popup(page).getByRole('status')).toHaveText('No results for “zorro”');
        await expect(popup(page).getByRole('button', { name: 'Movies 0' })).toBeDisabled();
        await expect(popup(page).getByRole('link', { name: /See all results/ })).toHaveCount(0);

        const instead = popup(page).getByRole('region', { name: 'Trending instead' }).getByRole('link');

        await expect(instead).toHaveCount(4);
        await instead.first().click();
        await expect(page).toHaveURL(/\/(movies|tv-shows|people)\/\d+$/);
        await expect(popup(page)).toHaveCount(0);
    });

    test('a failed preview and "Try again"; the page below is the same', async ({ page }) => {
        let failing = true;

        await page.route(SERVER_FN, route => failing && asksFor(route, 'the') ? route.abort() : route.continue());
        await openPopup(page);
        await popupField(page).fill('the');

        await expect(popup(page).getByRole('alert')).toBeVisible();
        await expect(page).toHaveURL(/\/movies$/);

        failing = false;
        await popup(page).getByRole('button', { name: 'Try again' }).click();

        await expect(popup(page).getByRole('region', { name: 'Movies' })).toBeVisible();
        await expect(popup(page).getByRole('alert')).toHaveCount(0);
    });

    test('Enter opens the search page without a reload', async ({ page }) => {
        await openPopup(page);
        await markDocument(page);
        await popup(page).getByRole('button', { name: 'TV Shows' }).click();
        await popupField(page).fill('the');
        await popupField(page).press('Enter');

        await expect(page).toHaveURL(/\/search\?query=the&type=tv$/);
        await expect(popup(page)).toHaveCount(0);
        await expect(field(page)).toHaveValue('the');
        await expect(results(page, 'the')).toBeVisible();
        await expectSameDocument(page);
    });

    test('"See all results" does the same', async ({ page }) => {
        await openPopup(page);
        await popupField(page).fill('the');
        await popup(page).getByRole('link', { name: 'See all results for “the”' }).click();

        await expect(page).toHaveURL(/\/search\?query=the$/);
        await expect(popup(page)).toHaveCount(0);
    });

    test('Back after opening a result: the popup is closed', async ({ page }) => {
        await openPopup(page);
        await markDocument(page);
        await popupField(page).fill('the');
        await popup(page).getByRole('region', { name: 'Movies' }).getByRole('link').first().click();

        await expect(page).toHaveURL(/\/movies\/\d+$/);
        await expect(popup(page)).toHaveCount(0);

        await page.goBack();

        await expect(page).toHaveURL(/\/movies$/);
        await expect(popup(page)).toHaveCount(0);
        await expectSameDocument(page);
    });

    test('on the search page itself the field takes the new query', async ({ page }) => {
        await openPopup(page, '/search?query=the');
        await popupField(page).fill('wire');
        await popupField(page).press('Enter');

        await expect(page).toHaveURL(/\/search\?query=wire$/);
        await expect(field(page)).toHaveValue('wire');
        await expect(results(page, 'wire')).toBeVisible();
    });

    test('a window at the top from md, the whole screen on mobile', async ({ page, isMobile }) => {
        await openPopup(page);
        await expect(popup(page).getByRole('listitem')).toHaveCount(4);

        const box = await popup(page).boundingBox();

        if (isMobile) {
            expect(box).toEqual({ x: 0, y: 0, width: 390, height: 844 });
        } else {
            expect(box).toMatchObject({ y: 96, width: 680 });
        }
    });

    test('long content scrolls inside, the field and the tabs stay', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 500 });
        await openPopup(page);
        await popupField(page).fill('the');

        const last = popup(page).getByRole('link', { name: 'See all results for “the”' });

        await last.scrollIntoViewIfNeeded();
        await expect(last).toBeInViewport();
        await expect(popupField(page)).toBeInViewport();
        await expect(popup(page).getByRole('group', { name: 'Type' })).toBeInViewport();
    });
});

test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('the header button leads to the search page', async ({ page }) => {
        await page.goto('/movies');
        await trigger(page).click();

        await expect(page).toHaveURL(/\/search$/);
        await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Search');
    });

    test('Enter submits the form with the type and Adult', async ({ page }) => {
        await page.goto('/uk/search?type=movie');
        await page.getByRole('switch', { name: 'Для дорослих' }).check();
        await main(page).getByRole('textbox').fill('the');
        await main(page).getByRole('textbox').press('Enter');

        await expect(page).toHaveURL(/\/uk\/search\?/);

        expect(Object.fromEntries(new URL(page.url()).searchParams)).toEqual({ query: 'the', type: 'movie', adult: 'true' });
        await expect(main(page).getByRole('heading', { level: 2, name: 'Результати для «the»' })).toBeVisible();
    });

    test('in English, with the default type', async ({ page }) => {
        await page.goto('/search');
        await field(page).fill('1917');
        await field(page).press('Enter');

        await expect(results(page, '1917')).toBeVisible();
        await expect(field(page)).toHaveValue('1917');
        await expect(types(page).getByRole('link', { name: 'Movies' })).toHaveAttribute('href', /type=movie/);
    });
});
