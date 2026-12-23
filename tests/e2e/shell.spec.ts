import { type Page, expect, test } from '@playwright/test';

// Сценарії specs/app-shell (Shell on every page, Main navigation, Visible
// keyboard focus, Scroll to top, Navigation progress) і змін specs/i18n
// (перемикач у хедері, shell українською). Задачі 6.1, 6.3.

const ATTRIBUTION = 'This product uses the TMDB API but is not endorsed or certified by TMDB';
const ATTRIBUTION_UK = 'Цей продукт використовує TMDB API, але не схвалений і не сертифікований TMDB';

// Шлях і search адреси, на якій опинився браузер.
const pathOf = (page: Page) => {
    const url = new URL(page.url());

    return `${ url.pathname }${ url.search }`;
};

const isDesktop = (page: Page) => (page.viewportSize()?.width ?? 0) >= 768;

// Видима навігація розділів: меню хедера на desktop, таб-бар на mobile.
// Обидві звуться «Main», але одна з них завжди `display: none`.
const mainNav = (page: Page, name = 'Main') => page.getByRole('navigation', { name });

async function expectShell(page: Page) {
    const banner = page.getByRole('banner');

    await expect(banner.getByRole('link', { name: 'Filmoteka' })).toHaveAttribute('href', '/');
    await expect(banner.getByRole('link', { name: 'Search movies, TV shows and people' })).toBeVisible();
    await expect(banner.getByRole('link', { name: 'UK — Українська' })).toBeVisible();
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toContainText(ATTRIBUTION);
}

test.describe('shell on every page', () => {
    for (const path of [ '/', '/this-page-does-not-exist' ]) {
        test(`banner, main and footer on ${ path }`, async ({ page }) => {
            await page.goto(path);
            await expectShell(page);
        });
    }

    test.describe('without JavaScript', () => {
        test.use({ javaScriptEnabled: false });

        for (const path of [ '/', '/this-page-does-not-exist' ]) {
            test(`the shell is in the HTML of ${ path }`, async ({ page }) => {
                await page.goto(path);
                await expectShell(page);

                const hrefs = await mainNav(page).getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href')));

                expect(hrefs).toEqual(expect.arrayContaining([ '/movies', '/tv-shows', '/people' ]));
            });
        }
    });

    test('the header stays at the top while scrolling', async ({ page }) => {
        await page.goto('/');
        await page.mouse.wheel(0, 1500);

        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
        await expect.poll(() => page.getByRole('banner').evaluate(element => element.getBoundingClientRect().top)).toBe(0);
    });

    test('the logo keeps the language', async ({ page }) => {
        await page.goto('/uk/movies', { waitUntil: 'networkidle' });
        await page.getByRole('banner').getByRole('link', { name: 'Filmoteka' }).click();

        await expect(page).toHaveURL(/\/uk$/);
    });
});

test.describe('current section', () => {
    const cases = [
        [ '/movies?type=top_rated&page=3', 'Main', 'Movies' ],
        [ '/uk/movies?type=top_rated', 'Основна навігація', 'Фільми' ],
        [ '/uk/movies/550', 'Основна навігація', 'Фільми' ],
        [ '/people/17288', 'Main', 'People' ]
    ] as const;

    for (const [ path, navName, current ] of cases) {
        test(`${ path }: ${ current } is current`, async ({ page }) => {
            await page.goto(path);

            const nav = mainNav(page, navName);

            await expect(nav.getByRole('link', { name: current, exact: true })).toHaveAttribute('aria-current', 'page');
            await expect(nav.locator('[aria-current]')).toHaveCount(1);
        });
    }

    test('the current item resets filters', async ({ page }) => {
        await page.goto('/uk/movies?type=top_rated', { waitUntil: 'networkidle' });

        const item = mainNav(page, 'Основна навігація').getByRole('link', { name: 'Фільми', exact: true });

        await expect(item).toHaveAttribute('href', '/uk/movies');
        await item.click();

        await expect.poll(() => pathOf(page)).toBe('/uk/movies');
    });

    test('no current item on the not-found page', async ({ page }) => {
        await page.goto('/this-page-does-not-exist');

        await expect(page.locator('nav [aria-current]')).toHaveCount(0);
    });
});

test.describe('mobile tab bar', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('the header menu is hidden, the tab bar has Home, Movies, TV, People', async ({ page }) => {
        await page.goto('/movies');

        await expect(page.getByRole('banner').getByRole('navigation')).toHaveCount(0);

        const tabs = mainNav(page);

        await expect(tabs.getByRole('link')).toHaveText([ 'Home', 'Movies', 'TV', 'People' ]);
        await expect(tabs.getByRole('link', { name: 'Movies' })).toHaveAttribute('aria-current', 'page');
        await expect(tabs.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
    });

    test('Home is current only on the home page', async ({ page }) => {
        await page.goto('/');

        await expect(mainNav(page).getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
        await expect(mainNav(page).locator('[aria-current]')).toHaveCount(1);
    });

    // Таб-бар fixed знизу не перекриває сторінку: останній рядок футера над ним.
    test('the footer ends above the tab bar', async ({ page }) => {
        await page.goto('/movies');
        await page.evaluate(() => {
            window.scrollTo(0, document.documentElement.scrollHeight);
        });

        const attribution = page.getByRole('contentinfo').getByText(ATTRIBUTION);
        const textBottom = await attribution.evaluate(element => element.getBoundingClientRect().bottom);
        const barTop = await mainNav(page).evaluate(element => element.getBoundingClientRect().top);

        expect(textBottom).toBeLessThanOrEqual(barTop);
    });

    test('scroll to top lives in the footer', async ({ page }) => {
        await page.goto('/');

        await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Scroll to top' })).toBeVisible();
    });
});

test.describe('keyboard focus in the header', () => {
    test('Tab shows a focus ring on the skip link, logo, menu, search and language', async ({ page, browserName }) => {
        test.skip(!isDesktop(page), 'the header menu is desktop-only');

        await page.goto('/', { waitUntil: 'networkidle' });

        // WebKit за замовчуванням не ставить посилання в порядок Tab (як Safari) — Alt+Tab ставить.
        const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
        const expected = [ 'Skip to content', 'Filmoteka', 'Movies', 'TV Shows', 'People', 'Search movies, TV shows and people', 'UK — Українська' ];
        const focused: { name: string, outline: string }[] = [];

        for (let index = 0; index < expected.length; index++) {
            await page.keyboard.press(tab);
            focused.push(await page.evaluate(() => {
                const element = document.activeElement as HTMLElement;

                return {
                    name: element.getAttribute('aria-label') ?? element.textContent?.trim() ?? '',
                    outline: getComputedStyle(element).outlineStyle
                };
            }));
        }

        expect(focused.map(item => item.name)).toEqual(expected);

        for (const item of focused) {
            expect(item.outline, item.name).not.toBe('none');
        }
    });
});

test.describe('scroll to top on desktop', () => {
    test('hidden at the top, shown after the first screen, returns to the start', async ({ page }) => {
        test.skip(!isDesktop(page), 'the floating button is desktop-only');

        await page.goto('/', { waitUntil: 'networkidle' });

        const button = page.getByRole('link', { name: 'Scroll to top' });

        await expect(button).toBeHidden();

        await page.evaluate(() => {
            window.scrollTo(0, document.documentElement.scrollHeight);
        });
        await expect(button).toBeVisible();

        await button.click();

        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
        await expect(button).toBeHidden();
        expect(await page.evaluate(() => document.activeElement?.id)).toBe('top');
    });
});

test.describe('language switcher in the header', () => {
    // Після гідратації — чому, див. «language switcher» в i18n.spec.ts.
    test('on the not-found page it keeps the path', async ({ page }) => {
        await page.goto('/uk/this-page-does-not-exist', { waitUntil: 'networkidle' });
        await page.getByRole('banner').getByRole('link', { name: 'EN — English' }).click();

        await expect.poll(() => pathOf(page)).toBe('/this-page-does-not-exist');
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    });
});

test.describe('shell in Ukrainian (JS disabled)', () => {
    test.use({ javaScriptEnabled: false });

    test('menu, accessible names and attribution are Ukrainian', async ({ page }) => {
        await page.goto('/uk');

        const nav = mainNav(page, 'Основна навігація');
        const labels = isDesktop(page) ? [ 'Фільми', 'Телешоу', 'Персони' ] : [ 'Головна', 'Фільми', 'Телешоу', 'Персони' ];

        await expect(nav.getByRole('link')).toHaveText(labels);
        await expect(page.getByRole('banner').getByRole('link', { name: 'Пошук фільмів, телешоу та людей' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Прокрутити вгору' })).toBeVisible();
        await expect(page.getByRole('contentinfo')).toContainText(ATTRIBUTION_UK);
    });
});

// Задача 6.3: Requirement Navigation progress. Відповідь server fn затримано
// на 2 с — під хедером видно лінію, після відповіді її немає.
test.describe('navigation progress', () => {
    test('a line under the header during a slow navigation', async ({ page }) => {
        await page.goto('/e2e-titled', { waitUntil: 'networkidle' });
        await page.route('**/_serverFn/**', async route => {
            await new Promise(resolve => {
                setTimeout(resolve, 2000);
            });
            await route.continue();
        });

        const line = page.getByRole('banner').getByTestId('navigation-progress');

        await page.getByRole('main').getByRole('link', { name: 'Home' }).click();

        await expect(line).toBeVisible();
        await expect(line).toHaveAttribute('aria-hidden', 'true');
        await expect(page.getByTestId('home-hero')).toBeVisible({ timeout: 10_000 });
        await expect(line).toHaveCount(0);
    });
});
