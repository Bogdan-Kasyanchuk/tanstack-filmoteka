import { type Locator, type Page, expect, test } from '@playwright/test';

import { readFixture } from '../fixtures/tmdb/lookup.ts';

// Головна (page-home): specs/home-page, ui-kit «Card row», document-shell
// «Title template»; design.md D10.
//
// Автопрокрутка — через `page.clock`: годинник ставиться до переходу (сторінка
// вантажиться з живим часом), а після гідратації — на паузу. Далі час рухає
// лише `runFor`, тож «минуло 10 секунд» не залежить від швидкості машини.
// Видимість hero змінюється прокруткою сторінки, а не підміною API (Risks).

type Raw = { results: { id: number, media_type?: string, title?: string, name?: string, overview?: string }[] };

const popularEn = (readFixture('movie-popular.en.json') as Raw).results;
const popularUk = (readFixture('movie-popular.uk.json') as Raw).results;
const trendingToday = (readFixture('trending-all-day.en.json') as Raw).results;
const trendingPeople = (readFixture('trending-person-day.en.json') as Raw).results;

function hero(page: Page) {
    return page.getByRole('region', { name: /^(Popular movies|Популярні фільми)$/ });
}

function carousel(page: Page) {
    return page.getByRole('group', { name: /^(Popular movies carousel|Карусель популярних фільмів)$/ });
}

function row(page: Page, name: string) {
    return page.getByRole('region', { name });
}

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 768;

// Відкрити сторінку і зупинити час, щойно керування hero гідратоване.
async function openWithPausedClock(page: Page, url = '/') {
    await page.clock.install();
    await page.goto(url);
    await expect(carousel(page)).toBeVisible();

    const now = await page.evaluate(() => Date.now());

    await page.clock.pauseAt(now + 200);
}

async function expectCounter(page: Page, text: string) {
    await expect(carousel(page)).toContainText(text);
}

// Скільки карток ряду цілком у його видимій частині і яка з них перша.
async function visibleCards(list: Locator) {
    return list.evaluate(element => {
        const box = element.getBoundingClientRect();
        const items = [ ...element.children ].map(item => item.getBoundingClientRect());
        const visible = items.flatMap((item, index) => (item.left >= box.left - 1 && item.right <= box.right + 1 ? [ index ] : []));

        return { count: visible.length, first: visible[ 0 ] ?? -1 };
    });
}

test.describe('content', () => {
    test('hero, then three trending rows in order', async ({ page }) => {
        await page.goto('/');

        await expect(hero(page)).toBeVisible();
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(popularEn[ 0 ]!.title!, { ignoreCase: true });
        await expect(page.getByRole('main').getByRole('heading', { level: 2 }))
            .toHaveText([ 'Trending today', 'Trending people', 'Trending this week' ]);
        await expect(row(page, 'Trending today').getByRole('link', { name: 'Show all trending today' })).toHaveAttribute('href', '/trending');
        await expect(row(page, 'Trending people').getByRole('link', { name: 'Show all trending people' }))
            .toHaveAttribute('href', '/trending?type=person');
        await expect(row(page, 'Trending this week').getByRole('link', { name: 'Show all trending this week' }))
            .toHaveAttribute('href', '/trending?time=week');
    });

    test('document title is the site name, with the home description', async ({ page }) => {
        await page.goto('/');

        await expect(page).toHaveTitle('Filmoteka');
        await expect(page.locator('meta[name="description"]'))
            .toHaveAttribute('content', 'Trending movies, series, tv shows, actors and members of film crews.');
    });

    test('Ukrainian: site name, movie, English overview fallback and links', async ({ page }) => {
        await page.goto('/uk');

        await expect(page).toHaveTitle('Фільмотека');
        await expect(page.locator('meta[name="description"]'))
            .toHaveAttribute('content', 'Трендові фільми, серіали, телешоу, актори та члени знімальних груп.');
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(popularUk[ 0 ]!.title!, { ignoreCase: true });
        // У першого фільму uk-фікстури немає опису — показано англійський.
        expect(popularUk[ 0 ]!.overview).toBeFalsy();
        await expect(hero(page)).toContainText(popularEn.find(movie => movie.id === popularUk[ 0 ]!.id)!.overview!);
        await expect(hero(page).getByRole('link', { name: 'Усі популярні' })).toHaveAttribute('href', '/uk/movies?type=popular');

        const showAll = row(page, 'У тренді цього тижня').getByRole('link', { name: 'Показати все, що у тренді цього тижня' });

        await expect(showAll).toHaveAttribute('href', '/uk/trending?time=week');
        await page.waitForLoadState('networkidle');
        await showAll.click();
        await expect(page).toHaveURL(/\/uk\/trending\?time=week$/);
    });

    test('the people row has only people, the media rows have none', async ({ page }) => {
        await page.goto('/');

        await expect(row(page, 'Trending people').getByRole('listitem')).toHaveCount(trendingPeople.length);
        await expect(row(page, 'Trending people')).toContainText(trendingPeople[ 0 ]!.name!);
        await expect(row(page, 'Trending today').getByRole('listitem'))
            .toHaveCount(trendingToday.filter(item => item.media_type !== 'person').length);
    });
});

test.describe('hero carousel', () => {
    test('next and previous change the movie, the address stays', async ({ page }) => {
        await openWithPausedClock(page);

        await carousel(page).getByRole('button', { name: 'Next movie' }).click();

        await expect(page.getByRole('heading', { level: 1 })).toHaveText(popularEn[ 1 ]!.title!, { ignoreCase: true });
        await expect(hero(page).getByText('#2 Popular movie')).toBeVisible();
        await expect(hero(page).getByRole('link', { name: 'More details' })).toHaveAttribute('href', `/movies/${ popularEn[ 1 ]!.id }`);
        await expectCounter(page, '2 / 20');

        await carousel(page).getByRole('button', { name: 'Previous movie' }).click();
        await carousel(page).getByRole('button', { name: 'Previous movie' }).click();

        await expect(page.getByRole('heading', { level: 1 })).toHaveText(popularEn[ 19 ]!.title!, { ignoreCase: true });
        await expectCounter(page, '20 / 20');
        await expect(page).toHaveURL(/\/$/);
    });

    test('advances after five seconds; a manual step restarts the countdown', async ({ page }) => {
        await openWithPausedClock(page);

        await page.clock.runFor(5000);
        await expectCounter(page, '2 / 20');

        await page.clock.runFor(4000);
        await carousel(page).getByRole('button', { name: 'Next movie' }).click();
        await expectCounter(page, '3 / 20');

        await page.clock.runFor(4000);
        await expectCounter(page, '3 / 20');

        await page.clock.runFor(1000);
        await expectCounter(page, '4 / 20');
    });

    test('a pause by the user holds the movie', async ({ page }) => {
        await openWithPausedClock(page);

        const pause = carousel(page).getByRole('button', { name: 'Pause autoplay' });

        await pause.click();
        await expect(pause).toHaveAttribute('aria-pressed', 'true');

        await page.clock.runFor(10_000);
        await expectCounter(page, '1 / 20');

        await pause.click();
        await expect(pause).toHaveAttribute('aria-pressed', 'false');

        await page.clock.runFor(5000);
        await expectCounter(page, '2 / 20');
    });

    test('keyboard focus inside the hero holds the movie', async ({ page, browserName }) => {
        // `:focus-visible` після Tab і програмного фокуса браузери рахують по-різному (Risks).
        test.skip(browserName !== 'chromium', 'focus-visible heuristics are checked in Chromium');

        await openWithPausedClock(page);

        const moreDetails = hero(page).getByRole('link', { name: 'More details' });

        for (let press = 0; press < 40; press++) {
            await page.keyboard.press('Tab');

            if (await moreDetails.evaluate(element => element === document.activeElement)) {
                break;
            }
        }

        await expect(moreDetails).toBeFocused();

        await page.clock.runFor(10_000);
        await expectCounter(page, '1 / 20');
        await expect(moreDetails).toHaveAttribute('href', `/movies/${ popularEn[ 0 ]!.id }`);

        // Фокус пішов з hero — автопрокрутка продовжується.
        // Без прокрутки: `focus()` прокрутив би сторінку до ряду, hero зник би
        // з екрана, і автопрокрутка стала б уже через це (spec «Hero autoplay»).
        await row(page, 'Trending today').getByRole('link', { name: 'Show all trending today' }).evaluate(element => {
            (element as HTMLElement).focus({ preventScroll: true });
        });
        await expect(hero(page)).toBeInViewport();
        await page.clock.runFor(5000);
        await expectCounter(page, '2 / 20');
    });

    test('out of view the hero holds the movie', async ({ page }) => {
        await openWithPausedClock(page);

        await row(page, 'Trending this week').scrollIntoViewIfNeeded();
        await expect(hero(page)).not.toBeInViewport();
        // IntersectionObserver доповідає в кадрі рендерингу, не таймером.
        await page.waitForTimeout(200);

        await page.clock.runFor(10_000);
        await expectCounter(page, '1 / 20');
    });

    // На mobile висота hero — за текстом фільму: крок під час прокрутки зсував
    // би все, що нижче. Тож автопрокрутка стає, щойно кільце почало ховатися
    // під хедер, хоч hero ще на екрані.
    test('scrolled a little — the ring under the header — holds the movie', async ({ page }) => {
        await openWithPausedClock(page);

        await page.evaluate(() => {
            window.scrollTo(0, 60);
        });
        await expect(hero(page)).toBeInViewport();
        await page.waitForTimeout(200);

        await page.clock.runFor(10_000);
        await expectCounter(page, '1 / 20');

        // Назад угору — автопрокрутка продовжується.
        await page.evaluate(() => {
            window.scrollTo(0, 0);
        });
        await page.waitForTimeout(200);
        await page.clock.runFor(5000);
        await expectCounter(page, '2 / 20');
    });

    test('reduced motion: no autoplay and no pause button, arrows work', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await openWithPausedClock(page);

        await page.clock.runFor(10_000);
        await expectCounter(page, '1 / 20');
        await expect(carousel(page).getByRole('button', { name: 'Pause autoplay' })).toHaveCount(0);

        await carousel(page).getByRole('button', { name: 'Next movie' }).click();
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(popularEn[ 1 ]!.title!, { ignoreCase: true });
    });
});

// Від планшета hero має сталу висоту 440 (рішення користувача 2026-12-15,
// 2026-12-16): контент під ним не стрибає. Назва — 56px на 768, плавно до 88px на 1320;
// опис бере, що лишилось, і обрізається по цілих рядках; обрізаний — з «…»
// (`useFitLines` пише число видимих рядків у `--fit-lines`).
test.describe('hero layout from tablet', () => {
    test.beforeEach(({ isMobile: mobileProject }, testInfo) => {
        test.skip(mobileProject || testInfo.project.name === 'mobile', 'tablet and desktop layout only');
    });

    for (const [ width, titleSize ] of [ [ 768, 56 ], [ 1024, 70.8 ], [ 1440, 88 ] ] as const) {
        test(`${ width }: the same height for every movie, nothing overflows`, async ({ page }) => {
            await page.setViewportSize({ width, height: 900 });
            // Без автопрокрутки: фільми перебираємо самі.
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await page.goto('/', { waitUntil: 'networkidle' });

            const next = carousel(page).getByRole('button', { name: 'Next movie' });

            expect(await page.getByRole('heading', { level: 1 }).evaluate(element => parseFloat(getComputedStyle(element).fontSize)))
                .toBeCloseTo(titleSize, 0);

            let clamped = 0;

            for (let movie = 0; movie < popularEn.length; movie++) {
                const { fitLines, ...layout } = await hero(page).evaluate(section => {
                    const box = section.getBoundingClientRect();
                    const badge = section.querySelector('[aria-live] span')!.getBoundingClientRect();
                    const overview = section.querySelector('[aria-live] h1 + div p');
                    const buttons = section.querySelector('a[href^="/movies/"]')!.getBoundingClientRect();
                    const fitLines = overview instanceof HTMLElement ? overview.style.getPropertyValue('--fit-lines') : '';
                    const lineHeight = overview ? parseFloat(getComputedStyle(overview).lineHeight) : 1;
                    // Опис — цілі рядки (інакше видно верх наступного), а його
                    // обгортка тримає місце, що лишилось (`useFitLines`: залишок
                    // під текстом, як без JS) — менше за рядок.
                    const room = overview ? overview.parentElement!.getBoundingClientRect().height : 0;
                    const height = overview ? overview.getBoundingClientRect().height : 0;
                    const lines = height / lineHeight;

                    return {
                        height: Math.round(box.height),
                        badgeInside: badge.top >= box.top,
                        overviewAboveButtons: overview ? overview.getBoundingClientRect().bottom <= buttons.top : true,
                        wholeLines: Math.abs(lines - Math.round(lines)) < 0.01,
                        keepsRoom: room - height >= 0 && room - height < lineHeight,
                        fitLines,
                        lines: Math.round(lines)
                    };
                });

                expect(layout, `movie ${ movie + 1 }`).toMatchObject({ height: 440, badgeInside: true, overviewAboveButtons: true, wholeLines: true, keepsRoom: true });

                // «…» стоїть рівно на останньому видимому рядку.
                if (fitLines) {
                    expect(Number(fitLines), `movie ${ movie + 1 }`).toBe(layout.lines);
                    clamped++;
                }

                await next.click();
            }

            // На ширших екранах назва вища — хоч один опис мусить обрізатися.
            if (width > 768) {
                expect(clamped).toBeGreaterThan(0);
            }
        });
    }

    // HTML з сервера — це розкладка без JS. Обрізка опису з «…» після
    // гідратації не має зсувати текст hero (залишок під описом лишається там).
    test('1440: the text stands where it stood without JS', async ({ page, browser }) => {
        const layout = (section: Element) => {
            const top = section.getBoundingClientRect().top;
            const badge = section.querySelector('[aria-live] span')!.getBoundingClientRect();
            const buttons = section.querySelector('a[href^="/movies/"]')!.getBoundingClientRect();

            return { badge: Math.round(badge.top - top), buttons: Math.round(buttons.top - top) };
        };
        const noScript = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
        const staticPage = await noScript.newPage();

        await staticPage.goto('/', { waitUntil: 'networkidle' });

        const expected = await hero(staticPage).evaluate(layout);

        await noScript.close();

        await page.setViewportSize({ width: 1440, height: 900 });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto('/', { waitUntil: 'networkidle' });

        await expect(hero(page).locator('[aria-live] h1 + div p')).toHaveCSS('--fit-lines', /\d/);
        expect(await hero(page).evaluate(layout)).toEqual(expected);
    });
});

// Mobile — висота за вмістом. Хедер на дошці лежить поверх сторінки, тож її
// 76 / 310 / 370 від верху екрана — це 16 / 250 / 310 від верху hero.
test('hero on mobile 390: controls at 250, text at 310 from the hero top', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(carousel(page)).toBeVisible();

    const offsets = await hero(page).evaluate(section => {
        const top = section.getBoundingClientRect().top;

        return [ '[role=group]', '[aria-live]' ].map(selector => Math.round(section.querySelector(selector)!.getBoundingClientRect().top - top));
    });

    expect(offsets).toEqual([ 250, 310 ]);
});

// На mobile опис — не більше п'яти рядків (`fit-lines-max-5`); висота hero
// там — за вмістом. Від 768 межі немає — рядків, скільки влазить.
test('hero on mobile 390: the overview is at most five whole lines', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'networkidle' });

    const next = carousel(page).getByRole('button', { name: 'Next movie' });
    let clamped = 0;

    for (let movie = 0; movie < popularEn.length; movie++) {
        const overview = await hero(page).evaluate(section => {
            const text = section.querySelector('[aria-live] h1 + div p');

            if (!text) {
                return null;
            }

            const lineHeight = parseFloat(getComputedStyle(text).lineHeight);

            return {
                lines: text.getBoundingClientRect().height / lineHeight,
                total: Math.round(text.scrollHeight / lineHeight)
            };
        });

        if (overview) {
            expect(overview.lines, `movie ${ movie + 1 }`).toBeLessThanOrEqual(5.01);
            expect(Math.abs(overview.lines - Math.round(overview.lines)), `movie ${ movie + 1 }`).toBeLessThan(0.01);

            if (overview.total > 5) {
                clamped++;
            }
        }

        await next.click();
    }

    expect(clamped).toBeGreaterThan(0);
});

test.describe('card rows on desktop 1440', () => {
    test.use({ viewport: { width: 1440, height: 900 } });

    test.beforeEach(({ isMobile: mobileProject }, testInfo) => {
        test.skip(mobileProject || testInfo.project.name === 'mobile', 'desktop layout only');
    });

    // Preflight Tailwind v4 знімає руку з кнопок — її повертає правило в app.css.
    test('buttons show a pointer, a disabled one does not', async ({ page }) => {
        await page.goto('/', { waitUntil: 'networkidle' });

        const section = row(page, 'Trending today');
        const cursor = (locator: Locator) => locator.evaluate(element => getComputedStyle(element).cursor);

        await expect(section.getByRole('button', { name: 'Previous', exact: true })).toBeDisabled();
        expect(await cursor(section.getByRole('button', { name: 'Previous', exact: true }))).toBe('not-allowed');
        expect(await cursor(section.getByRole('button', { name: 'Next', exact: true }))).toBe('pointer');
        expect(await cursor(carousel(page).getByRole('button', { name: 'Next movie' }))).toBe('pointer');
        expect(await cursor(carousel(page).getByRole('button', { name: 'Pause autoplay' }))).toBe('pointer');
    });

    test('five media cards, "Next" moves one card', async ({ page }) => {
        await page.goto('/', { waitUntil: 'networkidle' });

        const section = row(page, 'Trending today');
        const list = section.getByRole('list');
        const previous = section.getByRole('button', { name: 'Previous', exact: true });
        const next = section.getByRole('button', { name: 'Next', exact: true });

        expect(await visibleCards(list)).toEqual({ count: 5, first: 0 });
        await expect(previous).toBeDisabled();
        await expect(next).toBeEnabled();

        await next.click();

        await expect.poll(() => visibleCards(list)).toEqual({ count: 5, first: 1 });
        await expect(previous).toBeEnabled();

        await previous.click();

        await expect.poll(() => visibleCards(list)).toEqual({ count: 5, first: 0 });
        await expect(previous).toBeDisabled();
    });

    test('the end of the row disables "Next"', async ({ page }) => {
        await page.goto('/', { waitUntil: 'networkidle' });

        const section = row(page, 'Trending today');
        const next = section.getByRole('button', { name: 'Next', exact: true });

        // 20 карток, 5 видно, крок — одна: кінець — після 15-го кліку. Більше
        // ніж 20 — зациклилось.
        for (let press = 0; press < 20 && await next.isEnabled(); press++) {
            await next.click();
            await page.waitForTimeout(600);
        }

        await expect(next).toBeDisabled();
    });

    test('six people', async ({ page }) => {
        await page.goto('/', { waitUntil: 'networkidle' });

        expect(await visibleCards(row(page, 'Trending people').getByRole('list'))).toEqual({ count: 6, first: 0 });
    });
});

test.describe('card rows on mobile 390', () => {
    test.beforeEach(({ page }) => {
        test.skip(!isMobile(page), 'mobile layout only');
    });

    test('no arrows, 128px cards, the row scrolls', async ({ page }) => {
        await page.goto('/', { waitUntil: 'networkidle' });

        const section = row(page, 'Trending today');
        const list = section.getByRole('list');

        await expect(section.getByRole('button', { name: 'Next', exact: true })).toBeHidden();
        await expect(section.getByRole('button', { name: 'Previous', exact: true })).toBeHidden();
        expect((await list.getByRole('listitem').first().boundingBox())?.width).toBeCloseTo(128, 0);
        expect(await list.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
    });
});

test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('first movie, all three rows and their links; no carousel controls', async ({ page }) => {
        await page.goto('/uk');

        await expect(page.getByRole('heading', { level: 1 })).toHaveText(popularUk[ 0 ]!.title!, { ignoreCase: true });
        await expect(hero(page).getByRole('link', { name: 'Детальніше' })).toBeVisible();
        await expect(carousel(page)).toHaveCount(0);

        for (const name of [ 'У тренді сьогодні', 'Люди в тренді', 'У тренді цього тижня' ]) {
            await expect(row(page, name).getByRole('listitem').first()).toBeVisible();
            await expect(row(page, name).getByRole('button')).toHaveCount(0);
        }

        await expect(page.getByRole('link', { name: 'Показати все, що у тренді сьогодні' })).toBeVisible();
    });
});

test.describe('data', () => {
    // O6: ряд і `/trending` — той самий запис кешу Query.
    test('"Show all trending today" opens /trending without a new request', async ({ page }) => {
        await page.goto('/', { waitUntil: 'networkidle' });

        const serverFns: string[] = [];

        page.on('request', request => {
            if (request.url().includes('/_serverFn/')) {
                serverFns.push(request.url());
            }
        });

        await row(page, 'Trending today').getByRole('link', { name: 'Show all trending today' }).click();

        await expect(page).toHaveURL(/\/trending$/);
        await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveText('Trending');
        await expect(page.getByRole('main')).toContainText(trendingToday[ 0 ]!.title ?? trendingToday[ 0 ]!.name!);
        await page.waitForLoadState('networkidle');

        expect(serverFns).toEqual([]);
    });

    test('the home document is cached on the CDN for the list class', async ({ request }) => {
        const response = await request.get('/');

        expect(response.headers()[ 'netlify-cdn-cache-control' ]).toContain('s-maxage=3600');
    });
});
