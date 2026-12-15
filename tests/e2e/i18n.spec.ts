import { type Page, expect, test } from '@playwright/test';

import { readFixture } from '../fixtures/tmdb/lookup.ts';

// Сценарії specs/i18n і змін specs/document-shell (`lang`, `og:url`, `og:locale`).
// Перемикач мови — наприкінці файлу (задача 6.1).
//
// Як і data.spec.ts, назви фільмів звіряються з фікстурами мока TMDB: якщо
// Playwright узяв уже запущений `yarn dev`, назви не збіжуться.

type Raw = { results: { title?: string, name?: string }[] };

const titlesOf = (file: string) => (readFixture(file) as Raw).results.slice(0, 5).map(item => item.title ?? item.name ?? '');

// Перший популярний фільм — h1 hero головної.
const enMovie = titlesOf('movie-popular.en.json')[ 0 ]!;
const ukMovie = titlesOf('movie-popular.uk.json')[ 0 ]!;
// Ряд «Trending today» не змінюється сам (на відміну від hero з
// автопрокруткою), тож мову після переходу перевіряємо по ньому.
const enTrending = titlesOf('trending-all-day.en.json');
const ukTrending = titlesOf('trending-all-day.uk.json');

const trendingToday = (page: Page) => page.getByRole('region', { name: /^(Trending today|У тренді сьогодні)$/ });

const meta = (page: Page, selector: string) => page.locator(`head meta[${ selector }]`);

// Шлях і search адреси, на якій опинився браузер.
const pathOf = (page: Page) => {
    const url = new URL(page.url());

    return `${ url.pathname }${ url.search }`;
};

test.describe('language is part of the URL (JS disabled)', () => {
    test.use({ javaScriptEnabled: false });

    test('/ is English', async ({ page }) => {
        const response = await page.goto('/');

        expect(response?.status()).toBe(200);
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(enMovie);
        await expect(trendingToday(page)).toContainText(enTrending[ 0 ]!);
    });

    test('/uk is the same page in Ukrainian', async ({ page }) => {
        const response = await page.goto('/uk');

        expect(response?.status()).toBe(200);
        await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(ukMovie);
        await expect(page.getByRole('region', { name: 'Популярні фільми' })).toBeVisible();
    });

    test('/uk lists trends with Ukrainian titles from TMDB', async ({ page }) => {
        await page.goto('/uk');

        for (const title of ukTrending) {
            await expect(trendingToday(page)).toContainText(title);
        }
    });

    test('not-found document keeps the page language', async ({ page }) => {
        const response = await page.goto('/uk/this-page-does-not-exist');

        expect(response?.status()).toBe(404);
        await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
    });

    test('an unknown prefix is an English path, not a language', async ({ page }) => {
        const response = await page.goto('/de');

        expect(response?.status()).toBe(404);
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    });
});

test.describe('language comes only from the URL', () => {
    test('Accept-Language does not pick the language', async ({ request }) => {
        const response = await request.get('/', {
            maxRedirects: 0,
            headers: {
                'Accept-Language': 'uk-UA,uk;q=0.9',
                // Як у браузерної навігації: без цього middleware не перенаправляє взагалі.
                'Sec-Fetch-Dest': 'document'
            }
        });

        expect(response.status()).toBe(200);
        expect(await response.text()).toContain('<html lang="en"');
        expect(response.headers()[ 'set-cookie' ]).toBeUndefined();
        expect(response.headers().vary ?? '').not.toMatch(/accept-language|cookie/i);
    });

    test('a previous visit in Ukrainian does not stick', async ({ page }) => {
        // Після гідратації: див. коментар до «language switcher» нижче.
        await page.goto('/uk', { waitUntil: 'networkidle' });
        await page.goto('/');

        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        expect(await page.context().cookies()).toEqual([]);
    });
});

test.describe('canonical localized addresses', () => {
    const redirects = [
        [ '/en?page=2', '/?page=2', 'en' ],
        [ '/UK', '/uk', 'uk' ],
        [ '/uk/', '/uk', 'uk' ]
    ] as const;

    for (const [ from, to, lang ] of redirects) {
        test(`${ from } → ${ to }`, async ({ page }) => {
            await page.goto(from);

            expect(pathOf(page)).toBe(to);
            await expect(page.locator('html')).toHaveAttribute('lang', lang);
        });
    }
});

test.describe('links stay in the current language', () => {
    test('internal link on an English page has no prefix', async ({ page }) => {
        await page.goto('/e2e-titled');

        await expect(page.getByRole('main').getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    });

    test('internal link on a Ukrainian page keeps /uk, navigation is client-side', async ({ page }) => {
        // Після гідратації: до неї клік — звичайний перехід браузера.
        await page.goto('/uk/e2e-titled', { waitUntil: 'networkidle' });

        const link = page.getByRole('main').getByRole('link', { name: 'Home' });

        await expect(link).toHaveAttribute('href', '/uk');

        // Мітка в window переживає лише клієнтську навігацію, не перезавантаження.
        await page.evaluate(() => {
            (window as { e2eMarker?: boolean }).e2eMarker = true;
        });
        await link.click();

        await expect(page).toHaveURL(/\/uk$/);
        await expect(trendingToday(page)).toContainText(ukTrending[ 0 ]!);
        expect(await page.evaluate(() => (window as { e2eMarker?: boolean }).e2eMarker)).toBe(true);
        await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
    });
});

test.describe('link preview: og:url and og:locale', () => {
    test('English page', async ({ page, baseURL }) => {
        await page.goto('/');

        await expect(meta(page, 'property="og:url"')).toHaveCount(1);
        await expect(meta(page, 'property="og:url"')).toHaveAttribute('content', `${ baseURL }/`);
        await expect(meta(page, 'property="og:locale"')).toHaveAttribute('content', 'en_US');
    });

    test('Ukrainian page with search params', async ({ page, baseURL }) => {
        await page.goto('/uk?page=2');

        await expect(meta(page, 'property="og:url"')).toHaveCount(1);
        await expect(meta(page, 'property="og:url"')).toHaveAttribute('content', `${ baseURL }/uk?page=2`);
        await expect(meta(page, 'property="og:locale"')).toHaveAttribute('content', 'uk_UA');
    });

    test('og:url follows client navigation', async ({ page, baseURL }) => {
        await page.goto('/uk/e2e-titled', { waitUntil: 'networkidle' });

        await expect(meta(page, 'property="og:url"')).toHaveAttribute('content', `${ baseURL }/uk/e2e-titled`);

        await page.getByRole('main').getByRole('link', { name: 'Home' }).click();
        await expect(page).toHaveURL(/\/uk$/);

        await expect(meta(page, 'property="og:url"')).toHaveCount(1);
        await expect(meta(page, 'property="og:url"')).toHaveAttribute('content', `${ baseURL }/uk`);
    });
});

test.describe('no hydration mismatch', () => {
    // `#cast` — фрагмент, якого сервер не бачить: перемикач не має його брати.
    for (const path of [ '/', '/uk', '/?page=2#cast' ]) {
        test(`console is clean on ${ path }`, async ({ page }) => {
            const errors: string[] = [];

            page.on('console', message => {
                if (message.type() === 'error') {
                    errors.push(message.text());
                }
            });
            page.on('pageerror', error => {
                errors.push(error.message);
            });

            await page.goto(path, { waitUntil: 'networkidle' });

            expect(errors.filter(text => /hydrat|did not match|server rendered/i.test(text))).toEqual([]);
        });
    }
});

// Задача 6.1: перемикач мови (Requirement Language switcher). Посилання на
// документ цільовою мовою — повне завантаження.
//
// Клікати все одно після гідратації (app-shell-design-system): якщо в ту мить
// ще вантажиться чанк роуту, WebKit на старті навігації перериває `import()`,
// а `lazyRouteComponent` TanStack Router сприймає «Importing a module script
// failed» як зниклий після деплою чанк і робить `location.reload()` — він
// перебиває перехід за посиланням. У dev модулів десятки, тож вікно широке.
test.describe('language switcher', () => {
    test('switching to Ukrainian keeps search params', async ({ page }) => {
        await page.goto('/?page=2', { waitUntil: 'networkidle' });
        await page.getByRole('link', { name: 'UK — Українська' }).click();

        await expect(page).toHaveURL(/\/uk\?page=2$/);
        await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
        await expect(trendingToday(page)).toContainText(ukTrending[ 0 ]!);
    });

    test('switching back to English', async ({ page }) => {
        await page.goto('/uk?page=2', { waitUntil: 'networkidle' });
        await page.getByRole('link', { name: 'EN — English' }).click();

        await expect(page).toHaveURL(/\/\?page=2$/);
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await expect(trendingToday(page)).toContainText(enTrending[ 0 ]!);
    });

    test('the switcher shows and announces the target language', async ({ page }) => {
        await page.goto('/');

        const link = page.getByRole('link', { name: 'UK — Українська' });

        await expect(link).toHaveText('UK');
        await expect(link).toHaveAttribute('hreflang', 'uk');
        await expect(link).toHaveAttribute('lang', 'uk');
    });

    // Вигляд за журналом канвасу (design.md, D4): квадрат 40×40, текст по
    // центру. jsdom розмірів не рахує, тож перевірка — лише тут.
    test('the switcher is a 40×40 square with the code centred', async ({ page }) => {
        await page.goto('/');

        const geometry = await page.getByRole('link', { name: 'UK — Українська' }).evaluate(element => {
            const box = element.getBoundingClientRect();
            const range = document.createRange();

            range.selectNodeContents(element);

            const text = range.getBoundingClientRect();

            return {
                width: box.width,
                height: box.height,
                // Зсув центру тексту від центру квадрата.
                dx: text.left + text.width / 2 - (box.left + box.width / 2),
                dy: text.top + text.height / 2 - (box.top + box.height / 2)
            };
        });

        expect(geometry.width).toBe(40);
        expect(geometry.height).toBe(40);
        expect(Math.abs(geometry.dx)).toBeLessThanOrEqual(1);
        expect(Math.abs(geometry.dy)).toBeLessThanOrEqual(2);
    });

    test.describe('without JavaScript', () => {
        test.use({ javaScriptEnabled: false });

        test('the switcher works', async ({ page }) => {
            await page.goto('/?page=2');
            await page.getByRole('link', { name: 'UK — Українська' }).click();

            await expect(page).toHaveURL(/\/uk\?page=2$/);
            await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
            await expect(page.getByRole('heading', { level: 1 })).toHaveText(ukMovie);
        });
    });
});
